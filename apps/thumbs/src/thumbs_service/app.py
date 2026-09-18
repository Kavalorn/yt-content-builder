"""Сервіс мініатюр: Krea 2 Turbo за HTTP.

Колишній `create-2-turbo/krea_run.py`. Модель вантажиться півтори хвилини, а
перший кадр після завантаження — вісім, тому раніше серію доводилось робити
одним процесом. Тепер процес живе між серіями, і завантаження платиться один
раз на сесію, а не на кожен запуск. `ThumbMaker` той самий, лише з подіями
прогресу після кожного кадру й сайдкаром поруч із кожним png — щоб потім було
видно, з якого промпту й зерна він вийшов.
"""
from __future__ import annotations

import json
import time
from datetime import datetime
from pathlib import Path

from pyservice import Service, check_cancel, emit, log

#: Без квантизації модель просить ~34 ГіБ VRAM — вмикається прапорцем запуску.
_opts = {"bf16": False}


def _load():
    from krea_thumbs import ThumbMaker

    log("завантажую Krea 2 Turbo — це до півтори хвилини")
    maker = ThumbMaker(quantize=not _opts["bf16"])
    try:
        maker.load()
    except MemoryError as exc:
        # MemoryError приходить порожнім, і без підказки в журналі кроку від нього
        # немає жодної користі. Падає він завжди в одному місці: трансформер
        # лежить трьома шардами по ~9 ГіБ, вони читаються підряд і не звільняють
        # одне одного, тож вільної памʼяті треба десь на два з них.
        raise MemoryError(
            "трансформер вантажиться трьома шардами по ~9 ГіБ підряд; "
            "лишіть вільними хоча б 20 ГБ оперативної памʼяті"
        ) from exc
    return maker


svc = Service("thumbs", load=_load)
svc.argument("--bf16", action="store_true", help="без квантизації (треба ~34 ГіБ VRAM)")


@svc.setup
def _flags(args) -> None:
    _opts["bf16"] = bool(args.bf16)


@svc.op("generate")
def generate(body: dict) -> dict:
    prompt = body["prompt"]
    name = body.get("name") or "cand"
    width = int(body.get("width") or 1280)
    height = int(body.get("height") or 720)
    steps = int(body.get("steps") or 8)
    seeds_in = list(dict.fromkeys(int(s) for s in body["seeds"]))  # без повторів: інакше кадр затер би сам себе
    count = len(seeds_in)
    out_dir = Path(body["out_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)

    # Завантаження ваг — окремий крок прогресу, тому загальна кількість `count + 1`.
    # Воно триває довше за половину серії, і мовчати про нього не можна; а рахувати
    # серію без нього означало б смужку, яка стоїть на нулі півтори хвилини, а потім
    # стрибає назад, коли кадри почнуть рахуватись від іншого підсумку. Коли модель
    # уже в памʼяті, цей крок проходить миттєво.
    total = count + 1
    emit("progress", stage="load", done=0, total=total,
         message="модель у памʼяті" if svc.loaded else "завантажую модель")
    maker = svc.model()
    maker.out = out_dir

    paths: list[str] = []
    seeds: list[int] = []
    spent: list[float] = []

    for i, seed in enumerate(seeds_in):
        check_cancel()
        emit(
            "progress",
            stage="render",
            # +1 — ваги вже в памʼяті, це перший пройдений крок.
            done=i + 1,
            total=total,
            # Перший кадр після завантаження ваг іде вісім хвилин, решта — по
            # сорок пʼять секунд, тож оцінка зʼявляється лише з другого.
            eta_sec=(sum(spent) / len(spent) * (count - i)) if spent else None,
            message=f"кадр {i + 1}/{count} (зерно {seed})",
        )

        started = time.monotonic()
        maker(prompt, seed=seed, name=name, width=width, height=height, steps=steps,
              on_step=lambda _step: check_cancel())
        took = time.monotonic() - started
        spent.append(took)

        png = out_dir / f"{name}_{seed}.png"
        if not png.exists():
            raise RuntimeError(f"кадр не зберігся: {png}")

        # Сайдкар поруч: через тиждень із самого png не дізнатись, ні з якого
        # промпту він вийшов, ні яким зерном його повторити.
        png.with_suffix(".json").write_text(
            json.dumps(
                {
                    "model": maker.model,
                    "prompt": prompt,
                    "seed": seed,
                    "width": width,
                    "height": height,
                    "num_inference_steps": steps,
                    "guidance_scale": 0.0,
                    "created": datetime.now().strftime("%Y%m%d-%H%M%S"),
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )

        paths.append(str(png))
        seeds.append(seed)
        emit("artifact", key="candidate", path=str(png), seed=seed)
        log(f"кадр {i + 1}/{count} за {took:.0f} с → {png.name}")

    emit("progress", stage="render", done=total, total=total, message="готово")
    return {"paths": paths, "seeds": seeds}
