"""Приглушення пауз між словами у фіналі.

Модель відтворює в паузах фон якоря — дихання, звуки рота, кімнату — і чистка
якоря не прибирає його до нуля: генеративна модель однаково щось «домальовує»
в тиші, і саме це чути як шорох між словами. Межі слів відомі точно
(`timing.word_times`), тож пауза між ними стає тихішою на `cfg.duck_db`.

Не в нуль: повна тиша між словами звучала «вакуумом». Порівнювали 2026-10-30 на
записі голосом Daniil_HQ_v3_bright: нуль відкинуто, −15 і −30 дБ — обидва добре,
взято −30. Довжина звуку не міняється, тож мітки слів у `.toon` лишаються точними.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np

from .audio import SR, load_wav, save_wav


def duck_gain(n: int, words: list, cfg, sr: int = SR) -> tuple[np.ndarray, int]:
    """Підсилення на кожен семпл: 1 у словах, `-duck_db` у паузах, плавно між ними."""
    gain = np.ones(n, dtype=np.float32)
    if not words or cfg.duck_db <= 0:
        return gain, 0
    floor = 10 ** (-cfg.duck_db / 20)
    fade = int(cfg.duck_fade * sr)
    curve = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade))).astype(np.float32)   # 0 → 1

    # Край файлу — теж пауза: до першого слова й після останнього.
    spans = [(None, words[0]["start"])]
    spans += [(a["end"], b["start"]) for a, b in zip(words, words[1:])
              if b["start"] - a["end"] >= cfg.duck_min_gap]
    spans += [(words[-1]["end"], None)]

    ducked = 0
    for a, b in spans:
        s = 0 if a is None else int((a + cfg.duck_keep_after) * sr)
        e = n if b is None else int((b - cfg.duck_keep_before) * sr)
        s, e = max(0, s), min(n, e)
        if e - s < 2 * fade:
            continue
        gain[s:e] = floor
        if a is not None:
            gain[s:s + fade] = 1 - (1 - floor) * curve
        if b is not None:
            gain[e - fade:e] = floor + (1 - floor) * curve
        ducked += 1
    return gain, ducked


def duck_pauses(cfg, wav_path, words: list) -> int:
    """Приглушує паузи у `wav_path` на місці; повертає, скільки пауз приглушено."""
    if cfg.duck_db <= 0:
        return 0
    path = Path(wav_path)
    x = load_wav(path)
    gain, ducked = duck_gain(len(x), words, cfg)
    if ducked:
        save_wav(path, x * gain)
    return ducked
