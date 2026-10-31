r"""Ваги моделей пісочниці в `<data>/weights/<модель>`.

    uv run enhance-download --data F:\projects\voice-enhance

Наявне не перекачується. Без `--data` сервіс докачає ваги сам при першому
прогоні моделі — але тоді перший прогін чекатиме кілька хвилин.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .models import MODELS


def main() -> int:
    ap = argparse.ArgumentParser(description="ваги моделей покращення голосу")
    ap.add_argument("--data", required=True)
    a = ap.parse_args()
    data = Path(a.data).resolve()

    for name, spec in MODELS.items():
        target = spec.download(data)
        print(f"enhance: {name}: {target}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
