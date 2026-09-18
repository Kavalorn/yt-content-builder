"""Ваги Qwen3-TTS у кеш HuggingFace. Якщо вони вже там — нічого не качає."""
from __future__ import annotations

import sys


def main() -> int:
    from huggingface_hub import snapshot_download

    from qwen3tts.config import Config

    model = Config.__dataclass_fields__["model"].default
    print(f"tts: {model}", flush=True)
    path = snapshot_download(model)
    print(f"tts: ваги в {path}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
