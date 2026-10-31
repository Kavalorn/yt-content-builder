"""Вирівнювання гучності, що не чіпає голос усередині фрази.

Першим був `dynaudnorm` з ffmpeg, і він не годився саме для голосу: міряв
гучність кадрами по 150 мс і тягнув угору кожне тихе місце — а тихі місця в
мовленні це природні початки й затухання фраз. Фрази починались і закінчувались
не так, як їх сказали; з порогом від шуму він переставав розганяти паузи, але
краї фраз однаково правив.

Тут підсилення — одне на всю фразу:

1. Фрази — ділянки мовлення між паузами від `MIN_GAP` (рівень на `SPEECH_DB`
   нижче гучного мовлення чи близький до фону — уже пауза).
2. Рівень фрази — середня потужність її мовлення. Підсилення береться не з
   неї самої, а з повільного тренду сусідніх фраз (`TREND_SEC`): тоді
   вирівнюється те, що тягнеться секундами (відхилився від мікрофона, інший
   дубль), а наголошена фраза поруч із тихою лишається наголошеною.
3. Усередині фрази підсилення стале — форма голосу від першого звуку до
   останнього та сама, змінюється лише гучність цілком. Перехід до
   підсилення наступної фрази — плавно, у паузі між ними.
4. Наприкінці — статичне зведення до `TARGET_LUFS` і лімітер піків (лише
   плозиви, як в озвучці): без нього мовлення на −16 LUFS упиралось би в 0 дБFS.
"""
from __future__ import annotations

import math

import numpy as np

FRAME_SEC = 0.02
#: Нижче гучного мовлення (95-й перцентиль кадрів) на стільки — пауза.
SPEECH_DB = 30.0
#: …але не нижче фону (10-й перцентиль) плюс стільки: у записі з мікрофона фон
#: у паузах буває вищим за «мовлення − 30 дБ», і тоді пауз не знайшлося б зовсім
#: (сирий еталон `daniil`: фон −43 дБ, а поріг лягав на −53).
NOISE_DB = 6.0
#: Коротша пауза не ділить фразу: вона всередині слова чи на комі.
MIN_GAP = 0.15
#: Коротша ділянка — не фраза (клацання, вдих); підсилення там — з паузи.
MIN_PHRASE = 0.1
#: Запас довкола фрази: м'який перший звук не має потрапити в перехід підсилення.
PAD_SEC = 0.06
#: Ширина тренду (σ гаусового вікна по центрах фраз), секунди.
TREND_SEC = 2.0
#: Найбільша поправка фрази, дБ, — у будь-який бік.
MAX_DB = 12.0
TARGET_LUFS = -16.0
CEILING_DBTP = -1.5


def _frames_db(x: np.ndarray, sr: int) -> np.ndarray:
    n = max(1, int(FRAME_SEC * sr))
    frames = x[: len(x) // n * n].reshape(-1, n).astype(np.float64)
    power = (frames ** 2).mean(axis=1)
    # Згладження на 100 мс — щоб одна тиха мить посеред слова не рвала фразу.
    power = np.convolve(power, np.ones(5) / 5, mode="same")
    return 10 * np.log10(power + 1e-12)


def phrases(x: np.ndarray, sr: int) -> list[tuple[int, int]]:
    """Фрази як (початок, кінець) у семплах."""
    level = _frames_db(x, sr)
    if not level.size:
        return []
    loud, floor = np.percentile(level, [95, 10])
    speech = level > max(loud - SPEECH_DB, floor + NOISE_DB)
    n = int(FRAME_SEC * sr)
    spans, start = [], None
    for i, on in enumerate(np.append(speech, False)):
        if on and start is None:
            start = i
        elif not on and start is not None:
            spans.append([start, i])
            start = None
    merged: list[list[int]] = []
    for a, b in spans:
        if merged and (a - merged[-1][1]) * FRAME_SEC < MIN_GAP:
            merged[-1][1] = b
        else:
            merged.append([a, b])
    return [(a * n, b * n) for a, b in merged if (b - a) * FRAME_SEC >= MIN_PHRASE]


def _gains(x: np.ndarray, spans: list[tuple[int, int]], sr: int) -> np.ndarray:
    power = np.array([float(np.mean(x[a:b].astype(np.float64) ** 2)) + 1e-12 for a, b in spans])
    length = np.array([(b - a) / sr for a, b in spans])
    centre = np.array([(a + b) / 2 / sr for a, b in spans])
    overall = 10 * math.log10(float(np.sum(power * length) / np.sum(length)))
    gains = []
    for c in centre:
        w = np.exp(-0.5 * ((centre - c) / TREND_SEC) ** 2) * length
        trend = 10 * math.log10(float(np.sum(w * power) / np.sum(w)))
        gains.append(float(np.clip(overall - trend, -MAX_DB, MAX_DB)))
    return np.array(gains)


def _envelope(n: int, spans: list[tuple[int, int]], gains: np.ndarray, sr: int) -> np.ndarray:
    """Підсилення на кожен семпл, дБ: стале на фразі, лінійний перехід у паузі."""
    pad = int(PAD_SEC * sr)
    knots_t, knots_g = [], []
    for i, ((a, b), g) in enumerate(zip(spans, gains)):
        # Запас не заходить за середину паузи з сусідом.
        lo = max(a - pad, (spans[i - 1][1] + a) // 2 if i else 0)
        hi = min(b + pad, (b + spans[i + 1][0]) // 2 if i + 1 < len(spans) else n)
        knots_t += [lo, hi]
        knots_g += [g, g]
    return np.interp(np.arange(n), knots_t, knots_g)


def _limit(x: np.ndarray, sr: int, lookahead_ms: float = 3.0, release_ms: float = 60.0) -> np.ndarray:
    """Лімітер true peak — той самий, що в озвучці (`qwen3tts.audio.limit_true_peak`)."""
    from scipy import signal
    from scipy.ndimage import minimum_filter1d

    ceil, os_ = 10.0 ** (CEILING_DBTP / 20.0), 4
    up = signal.resample_poly(x.astype(np.float64), os_, 1)
    pad = (-len(up)) % os_
    if pad:
        up = np.concatenate([up, np.zeros(pad)])
    env = np.abs(up).reshape(-1, os_).max(axis=1)[: len(x)]
    need = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    if need.min() >= 1.0:
        return x
    la = max(1, int(sr * lookahead_ms / 1000.0))
    g = minimum_filter1d(need, size=2 * la + 1, mode="nearest")
    a = float(np.exp(-1.0 / max(1.0, sr * release_ms / 1000.0)))
    g = np.minimum(signal.lfilter([1 - a], [1.0, -a], g), need)
    return (x * g).astype(np.float32)


def _lufs(x: np.ndarray, sr: int) -> float:
    import torch
    import torchaudio.functional as F

    return float(F.loudness(torch.from_numpy(np.ascontiguousarray(x, dtype=np.float32))[None], sr))


def level(x: np.ndarray, sr: int) -> tuple[np.ndarray, dict]:
    """Вирівняний звук і що з ним зроблено."""
    x = np.asarray(x, dtype=np.float32)
    spans = phrases(x, sr)
    if spans:
        gains = _gains(x, spans, sr)
        y = (x * 10.0 ** (_envelope(len(x), spans, gains, sr) / 20.0)).astype(np.float32)
    else:
        gains, y = np.zeros(0), x
    before = _lufs(y, sr)
    if math.isfinite(before):
        y = (y * 10.0 ** ((TARGET_LUFS - before) / 20.0)).astype(np.float32)
    y = _limit(y, sr)
    return y, {
        "phrases": len(spans),
        "gain_min": round(float(gains.min()), 2) if gains.size else 0.0,
        "gain_max": round(float(gains.max()), 2) if gains.size else 0.0,
        "lufs": round(_lufs(y, sr), 2),
    }
