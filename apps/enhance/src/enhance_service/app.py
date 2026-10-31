"""Сервіс покращення голосу: моделі speech enhancement за HTTP.

Пісочниця «Покращення голосу» проганяє через них свій запис із мікрофона чи
готову озвучку Qwen3-TTS і слухає, що вийшло. Моделей кілька, у кожної свій
код і ваги, а відеокарта одна на вісім гігабайтів — тому в памʼяті рівно одна:
інша модель спершу вивантажує попередню.

Файл на вході — вже вирізаний фрагмент у WAV (обрізає й перекодовує сервер
даних через ffmpeg), на виході — WAV із частотою, яку віддає модель.
"""
from __future__ import annotations

import time
from pathlib import Path

import numpy as np

from pyservice import Service, check_cancel, emit, log

from . import models

#: Яку модель піднімати наступним `svc.model()`. Каркас знає лише «одну модель»,
#: тож назву вона несе з собою: `(назва, модель)`.
_wanted: str | None = None


def _load():
    spec = models.get(_wanted)
    log(f"завантажую {spec.LABEL}")
    return _wanted, spec.load(svc.data)


svc = Service("enhance", load=_load)


def _model(name: str):
    """Модель у памʼяті — та, яку просять; чужу спершу вивантажуємо.

    Два режими однієї моделі (Resemble: денойз і енхансер) вантажаться тією ж
    `load` — тоді вивантажувати нема чого.
    """
    global _wanted
    if svc.loaded and models.get(svc.model()[0]).load is not models.get(name).load:
        svc.unload()
    _wanted = name
    return svc.model()[1]


def _read(path: Path) -> tuple[np.ndarray, int]:
    import soundfile as sf

    audio, sr = sf.read(str(path), dtype="float32", always_2d=True)
    # Моделі мовлення — моно; стерео з мікрофона — це один голос двічі.
    return audio.mean(axis=1), sr


@svc.op("enhance")
def enhance(body: dict) -> dict:
    import soundfile as sf

    name = body["model"]
    spec = models.get(name)
    src = Path(body["input"])
    out = Path(body["output"])
    audio, sr = _read(src)
    if audio.size == 0:
        raise ValueError("порожній файл")

    model = _model(name)
    check_cancel()

    started = time.perf_counter()

    def progress(done: int, total: int) -> None:
        check_cancel()
        # До першого готового шматка рахувати ETA нема з чого.
        eta = {"eta_sec": round((time.perf_counter() - started) / done * (total - done))} if done else {}
        emit("progress", stage="enhance", done=done, total=total,
             message=f"{spec.LABEL}: шматок {done} з {total}", **eta)

    enhanced, sr_out = spec.enhance(model, audio, sr, progress, **(body.get("options") or {}))
    seconds = time.perf_counter() - started

    # Гучність — як у вході за піком: інакше на слух порівнюють гучність, а не якість.
    peak_in = float(np.max(np.abs(audio)))
    peak_out = float(np.max(np.abs(enhanced)))
    if peak_out > 0:
        enhanced = enhanced / peak_out * peak_in

    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out), enhanced, sr_out, subtype="PCM_16")
    duration = len(audio) / sr
    log(f"{spec.LABEL}: {duration:.1f} с звуку за {seconds:.1f} с → {out}")
    emit("artifact", key="wav", path=str(out))

    return {
        "model": name,
        "path": str(out),
        "sr_in": sr,
        "sr_out": sr_out,
        "duration": round(duration, 3),
        "seconds": round(seconds, 2),
    }


@svc.op("level")
def level(body: dict) -> dict:
    """Вирівняна гучність (`leveling.py`). Без моделі й без відеокарти — лише numpy."""
    import soundfile as sf

    from . import leveling

    audio, sr = _read(Path(body["input"]))
    out = Path(body["output"])
    started = time.perf_counter()
    y, info = leveling.level(audio, sr)
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out), y, sr, subtype="PCM_16")
    log(f"гучність: {info['phrases']} фраз, поправки {info['gain_min']:+.1f}…{info['gain_max']:+.1f} дБ, "
        f"{info['lufs']} LUFS за {time.perf_counter() - started:.1f} с")
    return {"path": str(out), **info}


@svc.op("spectrum")
def spectrum(body: dict) -> dict:
    """Рівні октав мовлення (`spectrum.py`) — для балансу еквалайзера. Лише numpy."""
    from .spectrum import octave_levels

    audio, sr = _read(Path(body["input"]))
    return {"levels": octave_levels(audio, sr, [float(c) for c in body["centers"]])}
