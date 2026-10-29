"""Пауза після крапки там, де модель її «проскочила».

Паузу між реченнями всередині чанка робить сама модель — і зрідка читає наступне
речення без зупинки (див. `Config.fix_runons`). Межі речень відомі точно: текст
чанка є, а вирівнювання слів (`timing.align`) каже, де закінчилось одне речення й
почалось наступне. Де між ними майже нуль — туди вставляється тиша.

Чанк правиться на диску ДО склейки й таймінгів слів: і фінал, і `.toon` уже
бачать виправлене аудіо, тож мітки для сцен збігаються до семпла.
"""
from __future__ import annotations

import json

from . import store
from .audio import dur, insert_pauses, load_wav, save_wav
from .timing import align, sentence_seams


def find_runons(cfg, x, text: str, device=None) -> list:
    """Межі речень без паузи: [{end, start, score, before, after}] у секундах чанка."""
    words = align(x, text, model=cfg.align_model, device=device,
                  window_sec=cfg.align_window_sec, overlap_sec=cfg.align_overlap_sec)
    return [s for s in sentence_seams(text, words)
            if s["start"] - s["end"] < cfg.runon_gap and s["score"] >= cfg.runon_min_score]


#: Версія правила. Змінився поріг (`Config.runon_gap`) — чанки, перевірені за
#: старим, перевіряються ще раз: уже вставлена пауза довша за поріг і вдруге не
#: подовжується, а підхоплюються лише межі, яких старе правило не бачило.
#: 1 — поріг 0.12 с; 2 — 0.25 с.
RUNONS_VERSION = 2


def needs_check(meta: dict) -> bool:
    """Чанк ще не перевіряли за чинним правилом. Без версії, але з `runons` — це версія 1."""
    seen = meta.get("runons_v", 1 if "runons" in meta else 0)
    return seen < RUNONS_VERSION


def fix_chunk(cfg, chunk, meta: dict, device=None, paths: tuple | None = None) -> list:
    """Вставити паузи в чанк на диску й записати, що зроблено, у його метадані.

    `meta["runons_v"]` — позначка, що чанк перевірено за чинним правилом: чанк із
    диска вдруге не правиться. Перегенерований чанк приходить без неї.
    `meta["runons"]` — усі вставки, і давніші теж: повторна перевірка дописує.

    `paths` — (wav, json) іншого файлу з тим самим текстом: дубля чанка. Без них —
    сам чанк.
    """
    path = paths[0] if paths else cfg.chunk_paths(chunk.id)[0]
    x = load_wav(path)
    seams = find_runons(cfg, x, chunk.text, device=device)
    y, done, skipped = insert_pauses(x, [(s["end"], s["start"]) for s in seams], cfg.runon_pause)

    def near(at: float) -> dict:
        """Межа, біля якої зроблено (чи не зроблено) різ, — щоб у журналі було видно, де саме."""
        s = min(seams, key=lambda s: abs((s["end"] + s["start"]) / 2 - at))
        return dict(gap=round(max(0.0, s["start"] - s["end"]), 3), before=s["before"][-60:], after=s["after"][:60])

    fixed = [dict(at=d["at"], added=d["added"], **near(d["at"])) for d in done]
    if fixed:
        save_wav(path, y)
        meta["duration"] = round(dur(y), 3)
    meta["runons"] = [*meta.get("runons", []), *fixed]
    meta["runons_v"] = RUNONS_VERSION
    # Злиті в один звук слова: різати нема де, межа лишилась як була.
    meta["runons_skipped"] = [dict(at=s["at"], level=s["level"], **near(s["at"])) for s in skipped]
    if paths:
        paths[1].write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    else:
        store.write_meta(cfg, chunk.id, meta)
    return fixed
