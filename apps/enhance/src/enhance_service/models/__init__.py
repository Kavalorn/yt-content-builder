"""Моделі пісочниці — по модулю на кожну.

Модуль дає:

- `LABEL` — як модель звати в журналі;
- `FILES` і `weights(data)` — що качати й куди;
- `load(data)` — модель у памʼяті, готова до роботи;
- `enhance(model, audio, sr, progress, **options)` → `(звук, частота)`: моно
  float32 на вході й на виході; `progress(done, total)` — між шматками, там же
  й точка відміни.

Нова модель — новий модуль і рядок у `MODELS`. Два режими однієї моделі —
один модуль і `SimpleNamespace` з іншою `enhance` (як у Resemble Enhance).
"""
from __future__ import annotations

from types import ModuleType, SimpleNamespace

from . import dereverb, mossformer2, resemble, sidon, unipase

MODELS: dict[str, ModuleType | SimpleNamespace] = {
    "unipase": unipase,
    "sidon": sidon,
    "mossformer2": mossformer2,
    "resemble": resemble,
    # Ті самі ваги, лише денойзер: модуль не потрібен, досить іншої `enhance`.
    "resemble-denoise": resemble.DENOISE,
    "dereverb": dereverb,
}


def get(name: str | None) -> ModuleType | SimpleNamespace:
    spec = MODELS.get(name or "")
    if spec is None:
        raise ValueError(f"невідома модель {name!r}; є: {', '.join(MODELS)}")
    return spec
