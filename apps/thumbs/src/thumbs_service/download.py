"""Ваги Krea 2 Turbo у кеш HuggingFace. Якщо вони вже там — нічого не качає.

Ваги закриті: спершу треба прийняти ліцензію на huggingface.co/krea/Krea-2-Turbo
і залогінитись (`uv run hf auth login`).
"""
from __future__ import annotations

import sys


def main() -> int:
    from huggingface_hub import snapshot_download

    from krea_thumbs import MODEL

    print(f"thumbs: {MODEL}", flush=True)
    path = snapshot_download(MODEL)
    print(f"thumbs: ваги в {path}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
