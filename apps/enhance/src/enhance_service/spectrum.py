"""Спектр мовлення по октавах — для еквалайзера «баланс» у мастерингу.

Рахуються лише кадри мовлення (гучніші за 40-й перцентиль енергії): паузи —
це фон, а не голос, і тягнути баланс голосу вони не мають.
"""
from __future__ import annotations

import numpy as np

FRAME = 8192


def octave_levels(x: np.ndarray, sr: int, centers: list[float]) -> list[float]:
    """Рівень кожної октави (`c/√2 … c·√2`), дБ — абсолютний: важить лише різниця між смугами."""
    x = np.asarray(x, dtype=np.float64)
    frames = x[: len(x) // FRAME * FRAME].reshape(-1, FRAME)
    if not len(frames):
        raise ValueError("запис коротший за кадр аналізу")
    energy = (frames ** 2).mean(axis=1)
    frames = frames[energy > np.percentile(energy, 40)]
    power = (np.abs(np.fft.rfft(frames * np.hanning(FRAME), axis=1)) ** 2).mean(axis=0)
    freqs = np.fft.rfftfreq(FRAME, 1 / sr)
    out = []
    for c in centers:
        band = power[(freqs >= c / np.sqrt(2)) & (freqs < c * np.sqrt(2))]
        out.append(float(10 * np.log10(band.sum() + 1e-20)))
    return out
