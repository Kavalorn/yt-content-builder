"""Sidon — відновлення мовлення (Nakata, Saito et al., 2025; arXiv 2509.17052).

Не чистить запис, а перебудовує голос заново: енкодер на основі w2v-BERT 2.0
переводить звук в ознаки мовлення, декодер синтезує з них чистий голос у
48 кГц. Тому шум, луна й вузька смуга зникають разом — але може зникнути й
те, що ознаки не несуть, і тембр трохи поїде.

Коду автори окремо не дають: обидві частини — TorchScript у HF
`sarulab-speech/sidon-v0.1` (MIT), а сам прогін — кілька рядків із їхнього
демо `sarulab-speech/sidon_demo_beta`, повторені тут. Ознаки для енкодера
готує `SeamlessM4TFeatureExtractor` з конфігом w2v-BERT 2.0.
"""
from __future__ import annotations

from pathlib import Path
from typing import Callable

import numpy as np

from pyservice import log

LABEL = "Sidon"
REPO_ID = "sarulab-speech/sidon-v0.1"
#: Конфіг підготовки ознак — від базової моделі енкодера.
BASE_ID = "facebook/w2v-bert-2.0"
#: Під відеокарту; без неї `download` бере `*_cpu.pt`.
FILES = ("feature_extractor_cuda.pt", "decoder_cuda.pt")

#: Шматок, який енкодер бачить за раз, — як у демо: 96 с на 16 кГц.
CHUNK_SEC = 96
#: Кадр декодера — 20 мс на 48 кГц.
FRAME = 960
SR_OUT = 48_000


def weights(data: Path) -> Path:
    return data / "weights" / "sidon"


def _device_files(device: str) -> tuple[str, str]:
    """TorchScript знято окремо під кожен пристрій."""
    return f"feature_extractor_{device}.pt", f"decoder_{device}.pt"


def download(data: Path, device: str | None = None) -> Path:
    """Ваги, яких бракує; наявні не чіпаються. Без `device` — під цю машину."""
    from huggingface_hub import hf_hub_download

    if device is None:
        import torch

        device = "cuda" if torch.cuda.is_available() else "cpu"
    target = weights(data)
    for name in _device_files(device):
        if not (target / name).exists():
            log(f"Sidon: качаю {name} з {REPO_ID}")
            hf_hub_download(repo_id=REPO_ID, filename=name, local_dir=target)
    base = target / "w2v-bert-2.0"
    if not (base / "preprocessor_config.json").exists():
        hf_hub_download(repo_id=BASE_ID, filename="preprocessor_config.json", local_dir=base)
    return target


def load(data: Path):
    import torch
    from transformers import SeamlessM4TFeatureExtractor

    device = "cuda" if torch.cuda.is_available() else "cpu"
    root = download(data, device)
    fe_name, dec_name = _device_files(device)
    model = {
        "device": device,
        "prep": SeamlessM4TFeatureExtractor.from_pretrained(str(root / "w2v-bert-2.0")),
        "fe": torch.jit.load(str(root / fe_name), map_location=device).eval(),
        "decoder": torch.jit.load(str(root / dec_name), map_location=device).eval(),
    }
    log(f"Sidon на {device}")
    return model


def enhance(model, audio: np.ndarray, sr: int, progress: Callable[[int, int], None]) -> tuple[np.ndarray, int]:
    import torch
    import torchaudio.functional as AF

    device, prep, fe, decoder = model["device"], model["prep"], model["fe"], model["decoder"]
    target = int(SR_OUT / sr * len(audio))

    peak = float(np.max(np.abs(audio))) or 1.0
    wav = torch.from_numpy(0.9 * audio / peak).float().view(1, -1)
    wav = AF.highpass_biquad(wav, sr, 50)
    wav16 = AF.resample(wav, sr, 16_000)
    # Півтори секунди тиші в кінець: останній кадр декодер відкидає, і хвіст
    # мовлення не має потрапити саме туди.
    wav16 = torch.nn.functional.pad(wav16, (0, 24_000)).view(-1)

    chunks = wav16.split(16_000 * CHUNK_SEC)
    out, cache = [], None
    progress(0, len(chunks))
    # Оптимізатор TorchScript перекомпільовує граф під кожну нову довжину входу:
    # заміряно 13 с звуку — 0.4 с першим викликом і 4.1 с другим, поки він
    # компілює. У пісочниці довжина щоразу нова, тож компіляція не окупається.
    with torch.inference_mode(), torch.jit.optimized_execution(False):
        for i, chunk in enumerate(chunks):
            inputs = prep(torch.nn.functional.pad(chunk, (160, 160)).numpy(),
                          sampling_rate=16_000, return_tensors="pt")
            feature = fe(inputs["input_features"].to(device))["last_hidden_state"]
            # Останній кадр попереднього шматка — на початок цього: декодер бачить
            # стик із контекстом з обох боків, а звук того кадру віддає вже тут.
            if cache is not None:
                feature = torch.cat([cache, feature], dim=1)
            out.append(decoder(feature.transpose(1, 2)).view(-1)[:-FRAME].float().cpu())
            cache = feature[:, -1:]
            progress(i + 1, len(chunks))

    restored = torch.cat(out).numpy()[:target]
    if len(restored) < target:
        restored = np.pad(restored, (0, target - len(restored)))
    return restored.astype(np.float32), SR_OUT
