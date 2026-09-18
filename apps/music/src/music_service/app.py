"""Сервіс музики: ACE-Step 1.5 за HTTP.

Колишній `Ace-Step1.5/music_run.py`. Двигун (DiT + LM) піднімається один раз на
процес — холодний старт 60–90 с — і лишається в памʼяті між треками.
"""
from __future__ import annotations

import shutil
from pathlib import Path

from pyservice import Service, emit, log

from . import paths


def _load():
    from .engine import Engine

    return Engine(load_lm=True)


svc = Service("music", load=_load)


@svc.setup
def _paths(_args) -> None:
    paths.configure(svc.data)

    # ACE-Step логує через loguru у stderr, і на INFO/DEBUG це десятки рядків на
    # кожен чанк. Оркестратору віддаємо лише те, що справді вимагає уваги.
    try:
        from loguru import logger

        def _sink(message) -> None:
            emit("line", stream="stderr", text=str(message).rstrip())

        logger.add(_sink, level="WARNING", format="{level}: {message}")
    except ImportError:
        pass


@svc.op("generate")
def generate(body: dict) -> dict:
    from . import engine as e

    prompt = body["prompt"]
    target = float(body["duration"])
    out_name = body.get("out_name")
    seed = body.get("seed")
    seed = int(seed) if seed is not None else None
    bpm = body.get("bpm")
    bpm = int(bpm) if bpm is not None else None
    keyscale = body.get("keyscale") or ""
    lyrics = body.get("lyrics") or ""
    instrumental = not body.get("vocal", False)
    thinking = not body.get("no_lm", False)
    step_sec = float(body.get("step_sec", 30.0))
    ctx_sec = float(body.get("ctx_sec", 30.0))
    fade_out = float(body.get("fade_out", 8.0))
    seed_duration = float(body.get("seed_duration", 240.0))
    extend_from = body.get("extend_from")

    emit("progress", stage="music", done=0, total=2, message=f"ціль {target:.0f} с")
    eng = svc.model()

    if extend_from:
        seed_path = Path(extend_from).resolve()
        if not seed_path.exists():
            raise FileNotFoundError(f"немає файлу {seed_path}")
    elif target <= eng.max_duration:
        # Влазить у нативну межу — добудова не потрібна взагалі.
        found = e.generate(
            eng, prompt, duration=target, instrumental=instrumental,
            lyrics=lyrics, bpm=bpm, keyscale=keyscale,
            seed=seed, thinking=thinking,
        )
        final = Path(found[0])
        if out_name:
            renamed = paths.OUTPUT_DIR / f"{out_name}{final.suffix}"
            shutil.move(str(final), renamed)
            sidecar = final.with_suffix(".meta.json")
            if sidecar.exists():
                shutil.move(str(sidecar), renamed.with_suffix(".meta.json"))
            final = renamed
        duration = e.finish_track(eng, final, fade_out)

        # Модель складає пʼєсу «приблизно на» замовлену довжину: інколи вона
        # завершує раніше й добиває решту тишею. Для підкладки довжина — не
        # побажання, а вимога: вона має перекрити озвучку. Різницю добираємо
        # тим самим ковзним вікном, і шов лишається всередині треку, якого ще
        # ніхто не чув.
        if duration < target - 2.0:
            log(f"модель дала {duration:.1f} с замість {target:.0f} — добираю різницю")
            info = e.extend_to(
                eng, final, target,
                prompt=prompt,
                step_sec=step_sec, ctx_sec=ctx_sec,
                fade_out_sec=fade_out, out_name=final.stem,
                seed=seed,
            )
            emit("artifact", key="wav", path=info["path"])
            return {**info, "extended": True}

        emit("artifact", key="wav", path=str(final))
        return {"path": str(final), "duration": duration, "extended": False, "prompt": prompt}
    else:
        seed_len = min(seed_duration, eng.max_duration)
        log(f"ціль {target:.0f} с > межі {eng.max_duration:.0f} с → затравка {seed_len:.0f} с + добудова")
        found = e.generate(
            eng, prompt, duration=seed_len, instrumental=instrumental,
            lyrics=lyrics, bpm=bpm, keyscale=keyscale,
            seed=seed, thinking=thinking,
        )
        seed_path = Path(found[0])

    emit("progress", stage="music", done=1, total=2, message="добудовую до цільової довжини")
    info = e.extend_to(
        eng, seed_path, target,
        prompt=prompt,
        instrumental=instrumental if not extend_from else None,
        step_sec=step_sec, ctx_sec=ctx_sec,
        fade_out_sec=fade_out, out_name=out_name,
        seed=seed,
    )
    emit("artifact", key="wav", path=info["path"])
    return {**info, "extended": True}
