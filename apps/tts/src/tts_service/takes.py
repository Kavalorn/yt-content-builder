"""Дублі чанка: кілька генерацій того самого тексту з різними seed — людина обирає найкращий.

Дубль — повний чанк (wav + json) у `chunks/takes/chunk_NNNN/take_K.*`. У склейку йде
поточний чанк `chunk_NNNN.*` — копія обраного дубля; `meta["take"]` каже, якого. Тож
обрати інший дубль — це скопіювати його на місце поточного й склеїти наново:
моделі для цього не треба.

Дублі живуть, доки чанк не перегенерують: новий прогін цього чанка (хоч одним
дублем) замінює їх, бо вони вже про інший звук.
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

#: Більше дублів за раз людина однаково не переслухає, а кожен — ще один прохід моделі.
TAKES_MAX = 5


def take_dir(cfg, cid: int) -> Path:
    return cfg.chunk_dir / "takes" / f"chunk_{cid:04d}"


def take_paths(cfg, cid: int, k: int) -> tuple[Path, Path]:
    d = take_dir(cfg, cid)
    return d / f"take_{k}.wav", d / f"take_{k}.json"


def clear(cfg, cid: int) -> None:
    shutil.rmtree(take_dir(cfg, cid), ignore_errors=True)


def keep(cfg, cid: int, k: int, meta: dict) -> None:
    """Поточний чанк — щойно згенерований — лягає дублем `k`."""
    wav, js = take_paths(cfg, cid, k)
    wav.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(cfg.chunk_paths(cid)[0], wav)
    _write(js, {**meta, "take": k})


def choose(cfg, cid: int, k: int) -> dict:
    """Дубль `k` — на місце поточного чанка. Повертає його метадані."""
    wav, js = take_paths(cfg, cid, k)
    if not (wav.exists() and js.exists()):
        raise ValueError(f"чанк #{cid}: немає дубля {k}")
    meta = {**json.loads(js.read_text(encoding="utf-8")), "take": k}
    cur_wav, cur_js = cfg.chunk_paths(cid)
    shutil.copyfile(wav, cur_wav)
    _write(cur_js, meta)
    return meta


def listed(cfg, cid: int) -> list[tuple[int, Path, Path, dict]]:
    """Дублі чанка по порядку: (номер, wav, json, метадані)."""
    out = []
    for js in take_dir(cfg, cid).glob("take_*.json"):
        try:
            k = int(js.stem.split("_", 1)[1])
            meta = json.loads(js.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            continue
        wav = js.with_suffix(".wav")
        if wav.exists():
            out.append((k, wav, js, meta))
    return sorted(out, key=lambda t: t[0])


def summary(cfg, chunks: list) -> dict[str, list[dict]]:
    """Для відповіді сервісу: дублі кожного чанка, де їх більше одного, і котрий обрано."""
    from qwen3tts import store

    out: dict[str, list[dict]] = {}
    for c in chunks:
        takes = listed(cfg, c.id)
        if len(takes) < 2:
            continue
        chosen = (store.read_meta(cfg, c.id) or {}).get("take")
        out[str(c.id)] = [
            {
                "take": k,
                "wav": str(wav),
                "duration": meta.get("duration"),
                "similarity": meta.get("similarity"),
                "problems": meta.get("problems", []),
                "chosen": k == chosen,
            }
            for k, wav, _js, meta in takes
        ]
    return out


def _write(path: Path, meta: dict) -> None:
    path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
