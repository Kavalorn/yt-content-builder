"""Читання/запис метаданих чанків і манифесту проєкту."""
from __future__ import annotations

import json
from dataclasses import asdict
from datetime import datetime


def read_meta(cfg, cid: int):
    """Метадані згенерованого чанка або None."""
    wav_p, json_p = cfg.chunk_paths(cid)
    if not (wav_p.exists() and json_p.exists()):
        return None
    try:
        return json.loads(json_p.read_text(encoding="utf-8"))
    except Exception:
        return None


def write_meta(cfg, cid: int, meta: dict) -> None:
    cfg.chunk_paths(cid)[1].write_text(json.dumps(meta, ensure_ascii=False, indent=2),
                                       encoding="utf-8")


def read_all(cfg, chunks: list) -> list:
    """Метадані для всього плану, у порядку сценарію (None там, де чанка немає)."""
    return [read_meta(cfg, c.id) for c in chunks]


def save_manifest(cfg, chunks: list, anchor=None) -> None:
    """Повний знімок проєкту: конфіг, anchor і результат по кожному чанку."""
    metas = read_all(cfg, chunks)
    cfg.manifest.write_text(json.dumps(dict(
        project=cfg.project_name, voice=cfg.voice_name,
        updated=datetime.now().isoformat(timespec="seconds"),
        config=cfg.as_dict(),
        anchor=(dict(ref_text=anchor.ref_text, duration=anchor.duration,
                     sec_per_char=anchor.sec_per_char, sha1=anchor.sha1)
                if anchor is not None else None),
        chunks=[dict(**asdict(c), done=bool(m),
                     duration=(m or {}).get("duration"),
                     similarity=(m or {}).get("similarity"),
                     context=((m or {}).get("context") or {}).get("source"),
                     problems=(m or {}).get("problems", []))
                for c, m in zip(chunks, metas)],
    ), ensure_ascii=False, indent=2), encoding="utf-8")
