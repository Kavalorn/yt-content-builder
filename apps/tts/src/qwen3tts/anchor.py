"""Anchor — еталонний фрагмент, який фіксує тембр голосу назавжди.

Один файл `anchor.wav` + його ТОЧНА транскрипція. Кожен чанк генерується Base-моделлю
в ICL-режимі з тим самим anchor, тому голос не пливе ні всередині відео, ні між відео.
Anchor не обрізається під тривалість: `ref_text` мусить збігатися з аудіо слово в слово.
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

import numpy as np

from .audio import SR, dur, load_wav, normalize_loudness, save_wav, trim_edges
from .text import normalize_text

GOOD_SEC = (6.0, 18.0)      # поза цим діапазоном ICL помітно гірший


@dataclass
class Anchor:
    wav: np.ndarray
    ref_text: str
    duration: float
    sec_per_char: float     # темп еталона: база для оцінок і для нарізки хвоста
    sha1: str

    @property
    def chars_per_sec(self) -> float:
        return 1.0 / self.sec_per_char


def _file_sha1(path: Path) -> str:
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()[:16]


def read_transcript(wav_path, name: str = "transcript.txt") -> str:
    """Транскрипція з txt поряд з аудіо (utf-8, BOM з Блокнота — ок)."""
    p = Path(wav_path).with_name(name)
    if not p.exists():
        raise FileNotFoundError(f"Немає {p} — поклади транскрипцію поряд з аудіо "
                                f"або передай ref_text рядком.")
    t = p.read_text(encoding="utf-8-sig").strip()
    if not t:
        raise ValueError(f"{p} порожній.")
    return t


def create_anchor(cfg, source_wav, ref_text: str = None, verbose: bool = True,
                  source_meta: dict = None) -> Anchor:
    """Робить із власного запису постійний anchor голосу.

    ref_text = None → береться transcript.txt поряд із source_wav.
    source_meta — що записати в `source` замість шляху: звідки взявся голос.
    """
    source_wav = Path(source_wav)
    if ref_text is None:
        ref_text = read_transcript(source_wav)
    x = load_wav(source_wav)                                    # моно + 24 кГц
    x = trim_edges(x, cfg.trim_top_db)
    x = normalize_loudness(x, cfg.chunk_lufs, cfg.chunk_tp_dbtp)
    ref_text = normalize_text(ref_text, cfg.pronunciation or None)

    # Лише тека голосу: `ensure_dirs` завів би ще й порожній проєкт `cfg.project_name`.
    cfg.voice_dir.mkdir(parents=True, exist_ok=True)
    save_wav(cfg.anchor_wav, x)
    d = dur(x)
    meta = dict(voice=cfg.voice_name, ref_text=ref_text, language=cfg.language,
                duration=round(d, 2), sr=SR, sha1=_file_sha1(cfg.anchor_wav),
                sec_per_char=round(d / max(1, len(ref_text)), 5),
                source=source_meta or str(source_wav),
                created=datetime.now().isoformat(timespec="seconds"))
    cfg.anchor_json.write_text(json.dumps(meta, ensure_ascii=False, indent=2),
                               encoding="utf-8")
    if verbose:
        print(f"Anchor зафіксовано: {cfg.anchor_wav} ({d:.1f} c, sha1 {meta['sha1']})")
        print(f"  темп еталона: {1 / meta['sec_per_char']:.1f} символів/с")
        if not GOOD_SEC[0] <= d <= GOOD_SEC[1]:
            print(f"  ⚠️  {d:.1f} c — бажано {GOOD_SEC[0]:.0f}-{GOOD_SEC[1]:.0f} c. "
                  f"Обрізати аудіо не можна: ref_text мусить точно відповідати запису.")
    return load_anchor(cfg)


def retext_anchor(cfg, ref_text: str) -> Anchor:
    """Новий текст до наявного anchor: запис той самий, міняються `ref_text` і темп.

    Нормалізація та сама, що в `create_anchor`, — інакше вийшов би текст, якого
    модель від цього голосу ще не бачила: «API» замість «A P I».
    """
    m = json.loads(cfg.anchor_json.read_text(encoding="utf-8"))
    ref_text = normalize_text(ref_text, cfg.pronunciation or None)
    d = dur(load_wav(cfg.anchor_wav))
    m.update(ref_text=ref_text, sec_per_char=round(d / max(1, len(ref_text)), 5),
             edited=datetime.now().isoformat(timespec="seconds"))
    cfg.anchor_json.write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    return load_anchor(cfg)


def load_anchor(cfg) -> Anchor:
    """Читає зафіксований anchor з диска."""
    if not (cfg.anchor_wav.exists() and cfg.anchor_json.exists()):
        raise FileNotFoundError(
            f"Немає anchor у {cfg.voice_dir}. Створи його зі свого запису: "
            f"studio.ensure_anchor(r'...\\my_voice.wav') — поруч має лежати transcript.txt.")
    m = json.loads(cfg.anchor_json.read_text(encoding="utf-8"))
    return Anchor(wav=load_wav(cfg.anchor_wav), ref_text=m["ref_text"].strip(),
                  duration=float(m["duration"]), sec_per_char=float(m["sec_per_char"]),
                  sha1=m["sha1"])
