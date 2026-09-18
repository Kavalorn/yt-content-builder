"""Шляхи й кеші ACE-Step — від `--data` сервісу.

Окремим модулем, бо виставити їх треба ДО `import torch` / `acestep`: інакше
11 ГБ ваг поїдуть качатися заново в кеш HuggingFace на C:, де вільно 21 ГБ.
"""
from __future__ import annotations

import os
from pathlib import Path

#: Код upstream — git submodule поруч, закріплений на перевіреному коміті.
REPO_DIR = Path(__file__).resolve().parents[2] / "vendor" / "ACE-Step-1.5"
CHECKPOINTS = Path("checkpoints")
OUTPUT_DIR = Path("outputs")


def configure(data: Path) -> None:
    global CHECKPOINTS, OUTPUT_DIR
    CHECKPOINTS = data / "checkpoints"
    OUTPUT_DIR = data / "outputs"

    os.environ["ACESTEP_CHECKPOINTS_DIR"] = str(CHECKPOINTS)
    os.environ["HF_HOME"] = str(data / ".hf_cache")
    os.environ["MODELSCOPE_CACHE"] = str(data / ".ms_cache")
    os.environ.setdefault("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

    for d in (CHECKPOINTS, OUTPUT_DIR, Path(os.environ["HF_HOME"])):
        d.mkdir(parents=True, exist_ok=True)

    if not (REPO_DIR / "acestep" / "handler.py").exists():
        raise SystemExit(
            f"немає коду ACE-Step у {REPO_DIR} — виконайте `git submodule update --init`"
        )
