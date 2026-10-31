"""MossFormer2_SE_48K — шумопригнічення з ClearerVoice-Studio (Alibaba, 2024).

Не генеративна: модель рахує маску на спектрі й множить на неї сам запис.
Голос не синтезується заново — тому тембр лишається свій, але й того, чого
в записі немає (верх, зрізаний вузькою смугою), вона не домалює. Найсильніший
повносмуговий шумодав у таблиці (PESQ 3.16 на VoiceBank+DEMAND).

Код мережі — `vendor/mossformer2_se` без змін (Apache-2.0); прогін нижче —
за `clearvoice/utils/decode.py` того ж коміту: fbank із дельтами → маска →
спектр × маска → ISTFT, довгий запис — вікнами. Ваги — HF
`alibabasglab/MossFormer2_SE_48K`.
"""
from __future__ import annotations

import sys
import types
from pathlib import Path
from typing import Callable

import numpy as np

from pyservice import log

LABEL = "MossFormer2"
REPO_ID = "alibabasglab/MossFormer2_SE_48K"
FILES = ("last_best_checkpoint.pt",)
VENDOR = Path(__file__).resolve().parents[3] / "vendor" / "mossformer2_se"

#: Модель тренована на 48 кГц — інша частота йде через ресемплінг.
SR = 48_000
#: Довше за це — вікнами (як `one_time_decode_length` у конфігу upstream).
ONE_PASS_SEC = 20
WINDOW_SEC = 4
#: Ознаки й спектр — `MossFormer2_SE_48K.yaml`.
WIN_LEN, WIN_INC, FFT_LEN, NUM_MELS = 1920, 384, 1920, 60
MAX_WAV = 32768.0


def weights(data: Path) -> Path:
    return data / "weights" / "mossformer2_se_48k"


def download(data: Path) -> Path:
    from huggingface_hub import hf_hub_download

    target = weights(data)
    for name in FILES:
        if not (target / name).exists():
            log(f"MossFormer2: качаю {name} з {REPO_ID}")
            hf_hub_download(repo_id=REPO_ID, filename=name, local_dir=target)
    return target


def _model_class():
    """Код upstream — під власним імʼям пакета, як і в UniPASE."""
    if not (VENDOR / "mossformer2_se_wrapper.py").exists():
        raise RuntimeError(f"немає коду MossFormer2 у {VENDOR}")
    if "mossformer2_vendor" not in sys.modules:
        pkg = types.ModuleType("mossformer2_vendor")
        pkg.__path__ = [str(VENDOR)]
        sys.modules["mossformer2_vendor"] = pkg
    from mossformer2_vendor.mossformer2_se_wrapper import MossFormer2_SE_48K

    return MossFormer2_SE_48K


def load(data: Path):
    import torch

    Net = _model_class()
    root = download(data)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    # Сама мережа — `.model` обгортки, як в upstream `CLS_MossFormer2_SE_48K`: під неї
    # ключі чекпойнта, і саме вона віддає список із маскою.
    model = Net(None).model
    checkpoint = torch.load(str(root / FILES[0]), map_location="cpu")
    trained = checkpoint.get("model", checkpoint)
    # Ключі в чекпойнті бувають із `module.` (тренування на кількох GPU) — як у upstream `_load_model`.
    state = model.state_dict()
    missing = []
    for key in state:
        for name in (key, key.replace("module.", ""), "module." + key):
            if name in trained and trained[name].shape == state[key].shape:
                state[key] = trained[name]
                break
        else:
            missing.append(key)
    if missing:
        raise RuntimeError(f"MossFormer2: у чекпойнті немає {len(missing)} ваг, напр. {missing[0]}")
    model.load_state_dict(state)
    log(f"MossFormer2 на {device}")
    return model.to(device).eval()


def _features(audio, device):
    """fbank Kaldi (60 мел) + дельти першого й другого порядку → [1, кадри, 180]."""
    import torch
    import torchaudio

    fbank = torchaudio.compliance.kaldi.fbank(
        audio.unsqueeze(0), dither=1.0, frame_length=WIN_LEN / SR * 1000, frame_shift=WIN_INC / SR * 1000,
        num_mel_bins=NUM_MELS, sample_frequency=SR, window_type="hamming")
    d1 = torchaudio.functional.compute_deltas(fbank.T)
    d2 = torchaudio.functional.compute_deltas(d1)
    return torch.cat([fbank, d1.T, d2.T], dim=1).unsqueeze(0).to(device)


def _enhance_segment(model, audio, device):
    """Відрізок (уже × 32768) → почищений відрізок тієї ж довжини."""
    import torch

    window = torch.hamming_window(WIN_LEN, periodic=False, device=device)
    x = audio.to(device)
    spec = torch.stft(x, FFT_LEN, WIN_INC, WIN_LEN, window=window, center=False, return_complex=True)
    mask = model(_features(audio, device))[-1]           # [1, кадри, частоти]
    mask = mask[0].T                                       # [частоти, кадри]
    frames = min(spec.shape[1], mask.shape[1])
    masked = spec[:, :frames] * mask[:, :frames]
    return torch.istft(masked, FFT_LEN, WIN_INC, WIN_LEN, window=window, center=False, length=len(audio)).cpu()


def enhance(model, audio: np.ndarray, sr: int, progress: Callable[[int, int], None]) -> tuple[np.ndarray, int]:
    import torch
    import torchaudio.functional as AF

    device = next(model.parameters()).device
    x = torch.from_numpy(audio).float()
    if sr != SR:
        x = AF.resample(x[None], sr, SR)[0]
    n = len(x)
    x = x * MAX_WAV

    with torch.inference_mode():
        if n <= SR * ONE_PASS_SEC:
            progress(0, 1)
            out = _enhance_segment(model, x, device)
            progress(1, 1)
            return (out / MAX_WAV).numpy().astype(np.float32), SR

        # Вікна 4 с із кроком 3 с; з кожного краю вікна по пів секунди відкидається —
        # там модель бачить контекст лише з одного боку. Як у upstream.
        window = SR * WINDOW_SEC
        stride = window * 3 // 4
        give_up = (window - stride) // 2
        if (n - window) % stride:
            x = torch.cat([x, torch.zeros(stride - (n - window) % stride)])
        t = len(x)
        out = torch.zeros(t)
        starts = list(range(0, t - window + 1, stride))
        progress(0, len(starts))
        for i, at in enumerate(starts):
            seg = _enhance_segment(model, x[at:at + window], device)
            if at == 0:
                out[:window - give_up] = seg[:-give_up]
            else:
                out[at + give_up:at + window - give_up] = seg[give_up:-give_up]
            progress(i + 1, len(starts))
        # Хвіст останнього вікна upstream лишає нулем (там зазвичай доданий нуль);
        # тут — його звук: інакше останні пів секунди запису пропали б.
        out[starts[-1] + window - give_up:] = seg[window - give_up:]
        return (out[:n] / MAX_WAV).numpy().astype(np.float32), SR
