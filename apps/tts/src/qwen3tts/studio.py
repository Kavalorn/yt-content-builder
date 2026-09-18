"""Генерація: модель, voice-clone prompt, rolling context, QC, черга.

Один прохід — один чанк, послідовно, з першого разу. Ніякого батчингу: чанк N бере
прозодію з готового N-1, тому порядок і послідовність принципові.
"""
from __future__ import annotations

import random
import time
from dataclasses import asdict
from datetime import datetime

import librosa
import numpy as np
import torch

from qwen_tts import Qwen3TTSModel

from . import store
from .anchor import create_anchor, load_anchor
from .audio import (CODEC_HZ, SR, clip_ratio, dur, fade_edges, load_wav,
                    longest_inner_silence, lufs, median_f0, mmss, rms_dbfs,
                    save_wav, semitones, shape_edges, tail_audio, to_mono_f32,
                    trim_edges, true_peak_dbtp, undo_edge_gain)
from .text import build_chunks, tail_pause, tail_sentences


def set_seed(seed: int) -> None:
    """Фіксує всі генератори випадкових чисел перед викликом моделі."""
    seed = int(seed) % (2**31 - 1)
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def plan(cfg, script: str, save: bool = True) -> list:
    """Сценарій → список чанків. Текст зберігається поруч із фрагментами."""
    cfg.ensure_dirs()
    chunks = build_chunks(script,
                          target_chars=cfg.target_chunk_chars,
                          max_chars=cfg.max_chunk_chars,
                          min_chars=cfg.min_chunk_chars,
                          hard_chars=cfg.hard_split_chars,
                          marker=cfg.split_marker,
                          seed=cfg.seed,
                          pronunciation=cfg.pronunciation or None)
    if save:
        cfg.script_txt.write_text(script.strip(), encoding="utf-8")
    return chunks


def estimate(cfg, chunks: list) -> dict:
    """Скільки вийде аудіо і скільки це генеруватиметься."""
    chars = sum(c.chars for c in chunks)
    pauses = sum(tail_pause(c.text, c.para_break, sentence=cfg.pause_sentence,
                            clause=cfg.pause_clause, paragraph=cfg.pause_paragraph)
                 for c in chunks[:-1]) if chunks else 0.0
    speech = chars / cfg.chars_per_sec
    return dict(chunks=len(chunks), chars=chars, speech=speech, pauses=pauses,
                total=speech + pauses, gen_sec=chars * cfg.gen_sec_per_char)


def load_model(cfg, verbose: bool = True) -> Qwen3TTSModel:
    """Ваги Qwen3-TTS — один раз на процес, незалежно від проєкту й голосу."""
    t0 = time.perf_counter()
    tts = Qwen3TTSModel.from_pretrained(
        cfg.model, device_map=cfg.device, dtype=cfg.dtype,
        attn_implementation=cfg.attn_impl)
    if verbose:
        print(f"Модель {cfg.model} завантажена за {time.perf_counter() - t0:.1f} c")
    return tts


class Studio:
    """Модель + anchor + генерація чанків цього проєкту."""

    def __init__(self, cfg, verbose: bool = True, tts=None):
        """`tts` — уже піднята модель (див. `load_model`). Сервіс тримає її між
        проєктами, а Studio — лише стан одного прогону: anchor, темп, QC."""
        self.cfg = cfg.ensure_dirs()
        self.verbose = verbose
        self.anchor = None
        self.prompt = None          # voice-clone prompt на чистому anchor
        self._anchor_lufs = None
        self._rate = None           # с/символ: спершу з anchor, далі — з готових чанків
        self._ok = [0, 0.0, 0]      # [символи, секунди, кількість] чанків без проблем
        self._calibrated = False    # чи _rate уже заміряний на власних чанках
        self.tts = tts if tts is not None else load_model(cfg, verbose=verbose)
        if verbose:
            self.vram()
        if cfg.anchor_json.exists():
            self._use_anchor(load_anchor(cfg))

    # ── anchor ────────────────────────────────────────────────────────────────
    def ensure_anchor(self, source_wav=None, ref_text: str = None, force: bool = False):
        """Anchor з диска, або створити його з власного запису (raw + transcript.txt)."""
        if self.anchor is not None and not force:
            return self.anchor
        if source_wav is None:
            return self._use_anchor(load_anchor(self.cfg))
        return self._use_anchor(create_anchor(self.cfg, source_wav, ref_text,
                                              verbose=self.verbose))

    def _use_anchor(self, anchor):
        """Будує voice-clone prompt — це і є механізм фіксації голосу."""
        self.anchor = anchor
        self.prompt = self.tts.create_voice_clone_prompt(
            ref_audio=(anchor.wav, SR), ref_text=anchor.ref_text,
            x_vector_only_mode=False,      # False = ICL: тембр + манера + темп
        )
        self._anchor_emb = self._embedding(anchor.wav)
        self._anchor_spk = self.prompt[0].ref_spk_embedding   # тензор для rolling prompt
        self._anchor_lufs = lufs(anchor.wav)
        self._anchor_f0 = median_f0(anchor.wav)
        self._rate = anchor.sec_per_char
        if self.verbose:
            print(f"Голос: {self.cfg.voice_name} | anchor {anchor.duration:.1f} c "
                  f"({anchor.chars_per_sec:.1f} симв/с, {self._anchor_f0:.0f} Гц) "
                  f"| ICL: {self.prompt[0].icl_mode}")
            print("  самоперевірка similarity(anchor, anchor) =",
                  round(self.similarity(anchor.wav), 4))
        return anchor

    def _embedding(self, x: np.ndarray) -> np.ndarray:
        e = self.tts.model.extract_speaker_embedding(
            np.ascontiguousarray(x, dtype=np.float32), SR)
        return to_mono_f32(e).reshape(-1)

    def similarity(self, x: np.ndarray) -> float:
        """Cosine-similarity speaker embedding фрагмента з anchor. 1.0 = той самий голос."""
        if x.size < SR // 2:
            return 0.0
        e = self._embedding(x)
        n = float(np.linalg.norm(e) * np.linalg.norm(self._anchor_emb))
        return float(np.dot(e, self._anchor_emb) / n) if n > 0 else 0.0

    def vram(self, tag: str = "") -> None:
        if torch.cuda.is_available():
            print(f"VRAM{(' ' + tag) if tag else ''}: "
                  f"allocated {torch.cuda.memory_allocated() / 1024**3:.2f} GB | "
                  f"reserved {torch.cuda.memory_reserved() / 1024**3:.2f} GB")

    # ── виклик моделі ─────────────────────────────────────────────────────────
    def synth(self, text: str, seed: int, expected_sec: float, prompt=None) -> tuple:
        """Один виклик моделі. Фіксований prompt + фіксований seed = той самий голос."""
        cfg = self.cfg
        set_seed(seed)
        t0 = time.perf_counter()
        wavs, sr = self.tts.generate_voice_clone(
            text=text,
            language=cfg.language,
            voice_clone_prompt=self.prompt if prompt is None else prompt,
            non_streaming_mode=cfg.non_streaming_mode,
            do_sample=True,
            temperature=cfg.temperature, top_k=cfg.top_k, top_p=cfg.top_p,
            repetition_penalty=cfg.repetition_penalty,
            subtalker_temperature=cfg.subtalker_temperature,
            subtalker_top_k=cfg.subtalker_top_k,
            subtalker_top_p=cfg.subtalker_top_p,
            # обмежуємо генерацію — і час економимо, і «зациклення» ріжемо
            max_new_tokens=int(expected_sec * CODEC_HZ * 2.2) + 128,
        )
        gen_sec = time.perf_counter() - t0
        x = to_mono_f32(wavs[0])
        if sr != SR:
            x = librosa.resample(x, orig_sr=sr, target_sr=SR)
        return x, gen_sec

    def _context_prompt(self, tail_wav: np.ndarray, tail_text: str, prev_lufs: float):
        """Гібридний ICL-prompt: характер голосу з anchor, безперервність — з хвоста.

        Поля VoiceClonePromptItem незалежні, тому джерела можна розділити:
          ref_code + ref_text → anchor + хвіст попереднього чанка
          ref_spk_embedding   → завжди anchor (щоб тембр не поїхав по ланцюгу чанків)
        """
        cfg = self.cfg
        ref_audio = np.ascontiguousarray(tail_wav, dtype=np.float32)
        ref_text = tail_text
        if cfg.context_with_anchor:
            if prev_lufs is not None:      # рівень хвоста під anchor: референс однорідний
                ref_audio = (ref_audio * 10.0 ** ((self._anchor_lufs - prev_lufs) / 20.0)
                             ).astype(np.float32)
            gap = np.zeros(int(cfg.context_join_sec * SR), dtype=np.float32)
            ref_audio = np.ascontiguousarray(np.concatenate([self.anchor.wav, gap, ref_audio]))
            ref_text = self.anchor.ref_text + " " + tail_text
        item = self.tts.create_voice_clone_prompt(
            ref_audio=(ref_audio, SR), ref_text=ref_text, x_vector_only_mode=False)[0]
        item.ref_spk_embedding = self._anchor_spk
        return [item]

    def _context_for(self, prev_meta: dict) -> tuple:
        """(prompt, info) для наступного чанка. Не вийшло — штатний відкат на anchor."""
        cfg = self.cfg
        plain = (None, dict(source="anchor"))
        if not cfg.rolling_context or prev_meta is None:
            return plain
        if prev_meta.get("problems"):
            # не тягнемо прозодію з дефектного чанка
            return (None, dict(source="anchor", fallback="prev_problems"))
        prev_wav = load_wav(cfg.chunk_paths(prev_meta["id"])[0])
        # знімаємо косметичний підйом хвоста: він для склейки, не для моделі
        prev_wav = undo_edge_gain(prev_wav,
                                  float((prev_meta.get("seam_gain") or {}).get("tail_db", 0.0)),
                                  cfg.seam_win, cfg.seam_taper)
        # темп беремо заміряний на самих чанках: тоді ref_text справді відповідає
        # ref_audio, а це головна умова, щоб ICL не зіпсувався
        tail_text = tail_sentences(prev_meta["text"], cfg.context_tail_sec, self._rate)
        tail, info = tail_audio(prev_wav, len(tail_text) * self._rate,
                                min_sec=cfg.context_min_sec, max_sec=cfg.context_max_sec,
                                tol=cfg.context_align_tol, top_db=cfg.context_top_db)
        if tail is None:
            return (None, dict(source="anchor", fallback="tail_not_aligned",
                               tail_sec=info["actual"], expected=info["expected"]))
        return (self._context_prompt(tail, tail_text, prev_meta.get("lufs")),
                dict(source=prev_meta["id"], tail_sec=info["actual"],
                     tail_error=info["error"], with_anchor=bool(cfg.context_with_anchor)))

    # ── QC ────────────────────────────────────────────────────────────────────
    def qc(self, x: np.ndarray, text: str) -> dict:
        cfg = self.cfg
        expected = len(text) * self._rate
        d, sim = dur(x), self.similarity(x)
        sil, clip = longest_inner_silence(x), clip_ratio(x)
        ratio = d / expected if expected > 0 else 0.0
        f0 = median_f0(x)
        st = semitones(f0, self._anchor_f0)
        # Довгий чанк усереднює похибку темпу → вужчі межі. Але лише коли темп заміряний
        # на власних чанках: темп anchor може відрізнятись на 20%+ (заміряно 10.0 проти
        # 12.4 симв/с), і вузький поріг зрізав би нормальний перший чанк.
        lo, hi = ((cfg.long_dur_ratio_min, cfg.long_dur_ratio_max)
                  if expected >= cfg.long_chunk_sec and self._calibrated
                  else (cfg.dur_ratio_min, cfg.dur_ratio_max))
        problems = []
        if sim < cfg.sim_threshold:
            problems.append(f"voice_drift({sim:.3f})")
        if abs(st) > cfg.max_pitch_drift_st:
            problems.append(f"pitch({st:+.1f}st)")
        if ratio < lo:
            problems.append(f"too_short({ratio:.2f})")     # найчастіше пропущений абзац
        if ratio > hi:
            problems.append(f"too_long({ratio:.2f})")      # найчастіше зациклення
        if sil > cfg.max_inner_silence:
            problems.append(f"silence({sil:.1f}s)")
        if clip > cfg.clip_ratio_max:
            problems.append(f"clipping({clip:.4f})")
        return dict(duration=round(d, 3), expected=round(expected, 2), ratio=round(ratio, 3),
                    similarity=round(sim, 4), f0=round(f0, 1), pitch_st=round(st, 2),
                    inner_silence=round(sil, 2),
                    clip_ratio=round(clip, 5), rms_dbfs=round(rms_dbfs(x), 2),
                    # max(..., -120) — щоб короткий брак не давав -inf у JSON
                    lufs=round(max(lufs(x), -120.0), 2),
                    true_peak=round(max(true_peak_dbtp(x), -120.0), 2),
                    problems=problems)

    def _recalibrate(self, meta: dict) -> None:
        """Темп — з реальних чанків цього ж прогону, а не з anchor.

        Anchor начитаний в іншому темпі, ніж модель говорить довгий текст (заміряно 10.0
        проти 12.4 симв/с), тому очікувана тривалість систематично завищувалась: ratio
        центрувався нижче 1.00 і поріг too_short зрізав нормальні фрагменти. Після
        першого ж чистого чанка міряємо по власному аудіо — і QC, і довжина хвоста для
        rolling context стають точними.
        """
        if meta.get("problems"):
            return
        self._ok = [self._ok[0] + meta["chars"], self._ok[1] + meta["duration"],
                    self._ok[2] + 1]
        self._rate = self._ok[1] / self._ok[0]
        self._calibrated = True

    # ── генерація ─────────────────────────────────────────────────────────────
    def _make(self, chunk, *, head: bool, tail: bool, prev_meta: dict,
              seed_shift: int = 0) -> dict:
        cfg = self.cfg
        prompt, ctx = self._context_for(prev_meta)
        seed = chunk.seed + seed_shift
        x, gen_sec = self.synth(chunk.text, seed, chunk.chars * self._rate, prompt)
        x = trim_edges(x, cfg.trim_top_db)
        x, seam = shape_edges(x, head=head and cfg.shape_seams, tail=tail and cfg.shape_seams,
                              target_lufs=cfg.chunk_lufs, ceiling_dbtp=cfg.chunk_tp_dbtp,
                              pre_lu=cfg.seam_pre_lu, post_lu=cfg.seam_post_lu,
                              win=cfg.seam_win, taper=cfg.seam_taper,
                              max_db=cfg.seam_max_db)
        x = fade_edges(x, cfg.edge_fade_ms)
        meta = asdict(chunk)
        meta.update(seed=seed, file=cfg.chunk_paths(chunk.id)[0].name,
                    created=datetime.now().isoformat(timespec="seconds"),
                    gen_sec=round(gen_sec, 1), context=ctx, seam_gain=seam,
                    **self.qc(x, chunk.text))
        save_wav(cfg.chunk_paths(chunk.id)[0], x)
        store.write_meta(cfg, chunk.id, meta)
        self._recalibrate(meta)
        if self.verbose:
            src = ctx["source"]
            state = "OK" if not meta["problems"] else "⚠️  " + ",".join(meta["problems"])
            print(f"  #{chunk.id:04d} {mmss(meta['duration'])} sim={meta['similarity']:.3f} "
                  f"тон={meta['pitch_st']:+.1f}st ratio={meta['ratio']:.2f} "
                  f"RTF={gen_sec / max(meta['duration'], .01):.2f}x "
                  f"контекст={'anchor' if src == 'anchor' else f'←{src}'} → {state}")
        return meta

    def generate(self, chunks: list) -> list:
        """Уся черга за один прохід, послідовно. Кожен чанк — окремий wav + json."""
        cfg = self.cfg
        if self.anchor is None:
            self.ensure_anchor()
        total = sum(c.chars for c in chunks)
        mins = total * cfg.gen_sec_per_char / 60
        print(f"{len(chunks)} чанків, {total} символів "
              f"(~{mmss(total / cfg.chars_per_sec)} аудіо) → {cfg.chunk_dir}")
        # Режим друкуємо ЗАВЖДИ й до старту: cfg — це об'єкт, створений у клітинці 1, і
        # зміна дефолту в config.py на нього не діє, доки ту клітинку не перезапустили.
        # Ціна непоміченої розбіжності — весь прогін (заміряно: 74 хв).
        print(f"контекст: {'ЛАНЦЮЖОК — кожен чанк продовжує попередній' if cfg.rolling_context else 'anchor на кожному чанку'}"
              f"  (cfg.rolling_context = {cfg.rolling_context})")
        print(f"голос: {cfg.voice_name} | anchor {self.anchor.duration:.1f} c, "
              f"{self._anchor_f0:.0f} Гц | seed {cfg.seed}")
        print(f"очікувано ~{mins:.1f} хв генерації\n")
        metas, prev, done, t0 = [], None, 0, time.perf_counter()
        for c in chunks:
            m = self._make(c, head=c.id != chunks[0].id, tail=c.id != chunks[-1].id,
                           prev_meta=prev)
            metas.append(m)
            prev, done = m, done + c.chars
            el = time.perf_counter() - t0
            if done < total:
                print(f"     ── {done * 100 // total}% | пройшло {el / 60:.1f} хв "
                      f"| залишилось ~{el / done * (total - done) / 60:.1f} хв")
        store.save_manifest(cfg, chunks, self.anchor)
        bad = [m["id"] for m in metas if m["problems"]]
        print(f"\nГотово {len(metas)} чанків за {(time.perf_counter() - t0) / 60:.1f} хв. "
              f"З проблемами: {len(bad)}"
              + (f" → {bad} (переробити: studio.regen(id, chunks))" if bad else ""))
        return metas

    def regen(self, cid: int, chunks: list, seed_shift: int = 0,
              from_anchor: bool = False) -> dict:
        """Перегенерувати один чанк.

        `seed_shift=0` (типово) — той самий seed. Має сенс, коли змінились УМОВИ:
        інший anchor, інший конфіг, вимкнений rolling_context. Якщо ж не змінилось
        нічого, вийде те саме аудіо — про це буде сказано в підсумку.

        `seed_shift=7777` (чи будь-яке число) — інша спроба на тому самому тексті.

        `from_anchor=True` — цей чанк з чистого anchor, хоч би що стояло в конфігу.
        Так не треба ні правити cfg, ні думати, який саме об'єкт cfg бачить студія.

        При увімкненому rolling_context наступні чанки брали контекст зі старої версії
        цього, тому щоб стики збіглись: `studio.generate([c for c in chunks if c.id >= cid])`.
        """
        cfg = self.cfg
        if not self._calibrated:            # свіжий Studio: темп беремо з готових чанків
            for m in store.read_all(cfg, chunks):
                if m and not m["problems"]:
                    self._recalibrate(m)
        wav_path = cfg.chunk_paths(cid)[0]
        before = wav_path.read_bytes() if wav_path.exists() else None
        c = next(c for c in chunks if c.id == cid)
        # prev_meta=None — це і є «з чистого anchor»: _context_for без попередника
        # не має звідки брати хвіст і повертає штатний anchor-prompt
        prev = None if from_anchor else store.read_meta(cfg, cid - 1)
        m = self._make(c, head=cid != chunks[0].id, tail=cid != chunks[-1].id,
                       prev_meta=prev, seed_shift=seed_shift)
        store.save_manifest(cfg, chunks, self.anchor)
        if before is not None and wav_path.read_bytes() == before:
            print("     ⚠️  вийшло байт у байт те саме: seed і умови не змінились.\n"
                  f"         Потрібна інша спроба — studio.regen({cid}, chunks, seed_shift=7777)")
        return m
