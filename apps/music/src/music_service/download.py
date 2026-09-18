r"""Ваги ACE-Step 1.5 у `<data>/checkpoints` штатним завантажувачем upstream.

    uv run music-download --data F:\projects\Ace-Step1.5

Якщо ваги вже на місці — нічого не качає.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import paths


def main() -> int:
    ap = argparse.ArgumentParser(description="ваги ACE-Step 1.5")
    ap.add_argument("--data", required=True)
    a = ap.parse_args()
    paths.configure(Path(a.data).resolve())

    from acestep.model_downloader import ensure_lm_model, ensure_main_model

    for label, fn, args in (
        ("DiT", ensure_main_model, (paths.CHECKPOINTS,)),
        ("LM", ensure_lm_model, ("acestep-5Hz-lm-0.6B", paths.CHECKPOINTS)),
    ):
        ok, msg = fn(*args)
        print(f"music: {label}: {msg}", flush=True)
        if not ok:
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
