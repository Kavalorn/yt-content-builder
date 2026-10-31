"""qwen3tts — стабільний («зафіксований») голос для YouTube на Qwen3-TTS.

Ідея: тембр фіксує один еталонний файл `anchor.wav` + його точна транскрипція. Кожен
чанк генерується Base-моделлю в ICL-режимі з тим самим anchor, а прозодію (темп,
інтонацію) підхоплює з хвоста попереднього чанка — тому стик не чується як перезапуск.

Типовий сценарій:

    from pathlib import Path
    from qwen3tts import Config, Studio, plan, assemble, show_plan, show_chunks

    cfg = Config(project_root=Path(r"f:\\projects\\qwen3-tts"),
                 voice_name="Julia_teacher", project_name="ep01")
    chunks = plan(cfg, SCRIPT);  show_plan(cfg, chunks)

    studio = Studio(cfg)
    studio.ensure_anchor(r"...\\my_voice.wav")   # один раз на голос
    studio.generate(chunks)

    show_chunks(cfg, chunks)
    assemble(cfg, chunks)
    word_times(cfg, chunks)   # часові мітки на кожне слово → final/<project>.toon
"""
from .anchor import Anchor, create_anchor, load_anchor, retext_anchor
from .audio import SR, dur, load_wav, lufs, report_loudness, save_wav, true_peak_dbtp
from .config import Config
from .display import player, show_chunks, show_plan
from .duck import duck_pauses
from .mix import assemble, time_stretch
from .pauses import find_runons, fix_chunk, needs_check
from .store import read_meta, save_manifest
from .studio import Studio, estimate, load_model, plan, set_seed
from .text import PRONUNCIATION, Chunk, build_chunks, normalize_text
from .timing import align, word_times

__all__ = [
    "Config", "Studio", "Chunk", "Anchor",
    "plan", "estimate", "assemble", "time_stretch", "word_times", "align",
    "find_runons", "fix_chunk", "needs_check", "duck_pauses",
    "show_plan", "show_chunks", "player",
    "create_anchor", "load_anchor", "retext_anchor", "read_meta", "save_manifest",
    "build_chunks", "normalize_text", "PRONUNCIATION",
    "load_wav", "save_wav", "lufs", "true_peak_dbtp", "report_loudness", "dur",
    "set_seed", "load_model", "SR",
]
