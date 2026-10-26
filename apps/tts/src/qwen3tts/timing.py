"""Часові мітки на кожне слово фінального аудіо + експорт у TOON.

Розпізнавання тут не потрібне: текст кожного чанка відомий точно. Потрібен лише другий
етап WhisperX — **forced alignment**: CTC-модель wav2vec2 дивиться, де саме в аудіо
лежить кожна літера відомого тексту. WhisperX для англійської бере рівно цю модель
(`WAV2VEC2_ASR_BASE_960H`) і рівно цей алгоритм, тому результат той самий, але без
установки whisperx — вона перезакріплює torch/ctranslate2 і ламає оточення TTS.

Точність вища, ніж у WhisperX «з коробки»: там слова спершу вгадує Whisper і помилки
розпізнавання їдуть у вирівнювання, а тут текст — це оригінальний сценарій.

Вирівнювання йде ПО ЧАНКАХ, кожен зі своїм аудіо, а потім зсувається на своє місце в
таймлайні (та сама `mix.gap_after`, що й у склейці). Тому мітки збігаються з фінальним
файлом до семпла — склейка більше нічого не обробляє й не зсуває.
"""
from __future__ import annotations

import re
from pathlib import Path

import librosa
import numpy as np
import torch
import torchaudio
import torchaudio.functional as AF

from . import store, toon
from .audio import SR, dur, hhmmss, load_wav
from .mix import gap_after
from .text import split_sentences

ALIGN_SR = 16000
FRAME = 320                  # семплів на кадр wav2vec2 → 20 мс
FRAME_SEC = FRAME / ALIGN_SR
_KEEP = re.compile(r"[^A-Z']")     # словник моделі: великі літери + апостроф

_MODELS: dict = {}


# ── модель ─────────────────────────────────────────────────────────────────────
def _device(pref=None) -> torch.device:
    """CUDA, тільки якщо там реально є вільна пам'ять: поруч може висіти модель TTS."""
    if pref:
        return torch.device(pref)
    if torch.cuda.is_available() and torch.cuda.mem_get_info()[0] > 1.5 * 1024**3:
        return torch.device("cuda")
    return torch.device("cpu")


def _load(name: str, device: torch.device) -> tuple:
    key = (name, str(device))
    if key not in _MODELS:
        bundle = getattr(torchaudio.pipelines, name, None)
        if bundle is None:
            raise ValueError(f"Немає torchaudio.pipelines.{name}")
        _MODELS[key] = (bundle.get_model().to(device).eval(), bundle.get_labels())
    return _MODELS[key]


def _emission(model, x16: np.ndarray, device, window_sec: float, overlap_sec: float):
    """log-softmax по всьому аудіо, порахований вікнами з перекриттям.

    Увага в трансформері квадратична: 2.5-хвилинний чанк одним шматком не влазить ні у
    VRAM, ні в RAM. Кадр wav2vec2 залежить лише від локального контексту, тому вікна
    можна рахувати окремо й зшивати, викидаючи по пів перекриття з кожного стику —
    саме там контекст неповний.
    """
    n = len(x16)
    win = max(int(window_sec * ALIGN_SR) // FRAME * FRAME, FRAME * 50)
    ov = max(int(overlap_sec * ALIGN_SR) // FRAME * FRAME, FRAME)
    hop = max(win - ov, FRAME)
    half = (ov // FRAME) // 2
    out = None
    with torch.inference_mode():
        for s0 in range(0, max(n - ov, 1), hop):
            seg = np.ascontiguousarray(x16[s0:s0 + win], dtype=np.float32)
            if len(seg) < FRAME * 4:
                break
            e, _ = model(torch.from_numpy(seg)[None].to(device))
            e = torch.log_softmax(e[0].float(), dim=-1).cpu()
            if out is None:
                out = torch.full((n // FRAME + 1, e.shape[1]), -30.0)
            g0 = s0 // FRAME
            lo = 0 if s0 == 0 else half
            hi = e.shape[0] if s0 + win >= n else e.shape[0] - half
            hi = min(hi, out.shape[0] - g0)
            if hi > lo:
                out[g0 + lo: g0 + hi] = e[lo:hi]
    if out is None:
        raise RuntimeError("Аудіо закоротке для вирівнювання.")
    return out


# ── вирівнювання ───────────────────────────────────────────────────────────────
def _clean(word: str) -> str:
    """Слово під словник моделі. Цифри й пунктуація випадають (див. align)."""
    return _KEEP.sub("", word.upper())


def align(x: np.ndarray, text: str, *, model: str = "WAV2VEC2_ASR_BASE_960H",
          device=None, window_sec: float = 20.0, overlap_sec: float = 2.0,
          offset: float = 0.0) -> list:
    """Аудіо + його точний текст → [{word, start, end, score}, …].

    Слово, від якого після чистки нічого не лишилось (число, «---», емодзі), не
    викидається: його час інтерполюється між сусідами, а score=0 — видно, що це оцінка.
    """
    dev = _device(device)
    net, labels = _load(model, dev)
    x16 = librosa.resample(np.asarray(x, dtype=np.float32), orig_sr=SR, target_sr=ALIGN_SR)
    emission = _emission(net, x16, dev, window_sec, overlap_sec)

    vocab = {c: i for i, c in enumerate(labels)}
    words = text.split()
    tokens = [[vocab[c] for c in _clean(w) if c in vocab] for w in words]
    known = [i for i, t in enumerate(tokens) if t]
    if not known:
        return []

    targets = torch.tensor([[t for i in known for t in tokens[i]]], dtype=torch.int32)
    ali, scores = AF.forced_align(emission[None], targets, blank=0)
    spans = AF.merge_tokens(ali[0], scores[0].exp())

    out = [dict(word=w, start=None, end=None, score=0.0) for w in words]
    pos = 0
    for i in known:
        part = spans[pos:pos + len(tokens[i])]
        pos += len(tokens[i])
        if not part:
            continue
        out[i].update(start=offset + part[0].start * FRAME_SEC,
                      end=offset + part[-1].end * FRAME_SEC,
                      score=round(float(np.mean([s.score for s in part])), 3))

    # слова без власного вирівнювання — між сусідами
    total = offset + len(x16) / ALIGN_SR
    for i, w in enumerate(out):
        if w["start"] is not None:
            continue
        prev = next((out[j]["end"] for j in range(i - 1, -1, -1)
                     if out[j]["start"] is not None), offset)
        nxt = next((out[j]["start"] for j in range(i + 1, len(out))
                    if out[j]["start"] is not None), total)
        w.update(start=prev, end=max(prev, nxt))
    return out


# ── проєкт → TOON ──────────────────────────────────────────────────────────────
def _sentences(text: str, words: list) -> list:
    """Речення чанка з часом: беремо ті самі слова, порізані по межах речень."""
    out, pos = [], 0
    for s in split_sentences(text):
        n = len(s.split())
        part = words[pos:pos + n]
        pos += n
        if part:
            out.append(dict(start=part[0]["start"], end=part[-1]["end"], text=s))
    return out if pos == len(words) else []      # розбіжність — краще без таблиці


def sentence_seams(text: str, words: list) -> list:
    """Межі речень чанка за вирівняними словами: де закінчилось одне й почалось наступне.

    Поділ на речення — той самий, що в `.toon`. `score` — менша з упевненостей двох
    слів на межі: слово з інтерпольованим часом (score 0) межу не підтверджує.
    Розбіжність кількості слів — порожньо: краще нічого не чіпати, ніж різати навмання.
    """
    out, pos = [], 0
    sents = split_sentences(text)
    for i, s in enumerate(sents):
        pos += len(s.split())
        if i + 1 < len(sents) and 0 < pos < len(words):
            a, b = words[pos - 1], words[pos]
            out.append(dict(end=a["end"], start=b["start"], score=min(a["score"], b["score"]),
                            before=s, after=sents[i + 1]))
    return out if pos == len(words) else []


def word_times(cfg, chunks: list, *, name: str = None, save: bool = True,
               sentences: bool = True, device=None, verbose: bool = True) -> dict:
    """Мітки на кожне слово фінального аудіо → `final/<name>.toon` (+ повертає dict).

    Таймлайн рахується так само, як у `mix.assemble`, тому мітки прикладаються саме до
    `final/<name>.wav`.
    """
    name = name or cfg.project_name
    metas = store.read_all(cfg, chunks)
    dev = _device(device)
    if verbose:
        print(f"Вирівнювання: {cfg.align_model} на {dev} "
              f"({sum(1 for m in metas if m)} чанків)")

    words, sents, cursor = [], [], 0.0
    for i, (c, m) in enumerate(zip(chunks, metas)):
        if m is None:
            continue
        x = load_wav(cfg.chunk_paths(c.id)[0])
        w = align(x, c.text, model=cfg.align_model, device=dev,
                  window_sec=cfg.align_window_sec, overlap_sec=cfg.align_overlap_sec,
                  offset=cursor)
        words.extend(w)
        if sentences:
            sents.extend(_sentences(c.text, w))
        if verbose:
            weak = sum(1 for q in w if q["score"] < 0.5)
            print(f"  #{c.id:04d} {len(w):4d} слів | {hhmmss(cursor)} → "
                  f"{hhmmss(cursor + dur(x))}" + (f" | слабких {weak}" if weak else ""))
        cursor += dur(x)
        if i < len(chunks) - 1:
            cursor += gap_after(cfg, c, metas[i + 1])
    if not words:
        raise RuntimeError("Немає жодного готового чанка.")

    doc = {"audio": f"{name}.wav", "duration": round(cursor, 2), "unit": "seconds"}
    if sents:
        doc["sentences"] = [dict(start=s["start"], end=s["end"], text=s["text"])
                            for s in sents]
    doc["words"] = [dict(start=w["start"], end=w["end"], word=w["word"]) for w in words]

    text = toon.dumps(doc, decimals=cfg.toon_decimals)
    if save:
        path = cfg.final_dir / f"{name}.toon"
        path.write_text(text + "\n", encoding="utf-8")
        if verbose:
            weak = sum(1 for w in words if w["score"] < 0.5)
            print(f"\n{len(words)} слів"
                  + (f", {len(sents)} речень" if sents else "")
                  + f" | впевненість < 0.5 у {weak} ({weak / len(words) * 100:.1f}%)")
            print(f"toon: {path} ({len(text) / 1024:.1f} КБ)")
    return doc
