"""dereverb_room — прибирає луну кімнати з голосу (anvuew, BS-RoFormer).

Не загальне покращення, а одна річ: відділяє сухий голос від відбиттів
кімнати. Тренована на згортці з імпульсними відгуками кімнат (pyroomacoustics),
лише моно, 44,1 кГц. У таблиці — найкраща відкрита під луну кімнати (SDR 13,74
у тесті MVSEP). Там же й порядок: спершу вона, потім модель покращення —
UniPASE луну зрізає зовсім трохи (хвіст після фрази — на ~6 дБ).

Код архітектури — `vendor/msst_bs_roformer` (MIT, без змін), ваги й конфіг —
HF `anvuew/dereverb_room` (GPL-3.0). Прогін — за `utils.demix` того репозиторію:
шматки по `chunk_size` із конфігу, крок — половина, краї з лінійним
перехрестям, сума ділиться на суму вагів.
"""
from __future__ import annotations

import importlib.util
import sys
import types
from pathlib import Path
from typing import Callable

import numpy as np

from pyservice import log

LABEL = "dereverb_room"
REPO_ID = "anvuew/dereverb_room"
CONFIG = "dereverb_room_anvuew.yaml"
FILES = (CONFIG, "dereverb_room_anvuew_sdr_13.7432.ckpt")
VENDOR = Path(__file__).resolve().parents[3] / "vendor" / "msst_bs_roformer"
SR = 44_100


def weights(data: Path) -> Path:
    return data / "weights" / "dereverb_room"


def download(data: Path) -> Path:
    from huggingface_hub import hf_hub_download

    target = weights(data)
    for name in FILES:
        if not (target / name).exists():
            log(f"dereverb_room: качаю {name} з {REPO_ID}")
            hf_hub_download(repo_id=REPO_ID, filename=name, local_dir=target)
    return target


def _module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


def _model_class():
    """`bs_roformer.py` імпортує `models.bs_roformer.attend` абсолютно — як у своєму
    репозиторії. Під цим імʼям кладеться лише `attend.py`; сама модель — під своїм."""
    if not (VENDOR / "bs_roformer.py").exists():
        raise RuntimeError(f"немає коду BS-RoFormer у {VENDOR}")
    if "msst_bs_roformer" in sys.modules:
        return sys.modules["msst_bs_roformer"].BSRoformer
    if "models" in sys.modules and not hasattr(sys.modules["models"], "_msst_stub"):
        raise RuntimeError("модуль `models` уже зайнятий — BS-RoFormer його потребує")
    for pkg in ("models", "models.bs_roformer"):
        stub = types.ModuleType(pkg)
        stub.__path__ = []
        stub._msst_stub = True
        sys.modules.setdefault(pkg, stub)
    _module("models.bs_roformer.attend", VENDOR / "attend.py")
    return _module("msst_bs_roformer", VENDOR / "bs_roformer.py").BSRoformer


def _config(path: Path) -> dict:
    import yaml

    class Loader(yaml.SafeLoader):
        pass

    Loader.add_constructor("tag:yaml.org,2002:python/tuple", lambda loader, node: tuple(loader.construct_sequence(node)))
    return yaml.load(path.read_text(encoding="utf-8"), Loader=Loader)


def load(data: Path):
    import torch

    BSRoformer = _model_class()
    root = download(data)
    cfg = _config(root / CONFIG)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    # Контрольні точки градієнтів — для тренування; на прогоні лише сповільнюють.
    model = BSRoformer(**{**cfg["model"], "use_torch_checkpoint": False})
    state = torch.load(str(root / FILES[1]), map_location="cpu")
    for key in ("state_dict", "state", "model"):
        if isinstance(state, dict) and key in state and isinstance(state[key], dict):
            state = state[key]
    model.load_state_dict(state)
    log(f"dereverb_room на {device}")
    model.chunk = int(cfg["audio"]["chunk_size"])
    model.overlap = int(cfg.get("inference", {}).get("num_overlap", 2))
    return model.to(device).eval()


def enhance(model, audio: np.ndarray, sr: int, progress: Callable[[int, int], None]) -> tuple[np.ndarray, int]:
    import torch
    import torch.nn.functional as F
    import torchaudio.functional as AF

    device = next(model.parameters()).device
    x = torch.from_numpy(audio).float()
    if sr != SR:
        x = AF.resample(x[None], sr, SR)[0]
    n = len(x)

    chunk, step = model.chunk, model.chunk // model.overlap
    border, fade = chunk - step, chunk // 10
    # Краї — дзеркалом, як в upstream: перший і останній шматки бачать звук, а не тишу.
    padded = n > 2 * border
    if padded:
        x = F.pad(x[None, None], (border, border), mode="reflect")[0, 0]
    window = torch.ones(chunk)
    window[:fade] = torch.linspace(0, 1, fade)
    window[-fade:] = torch.linspace(1, 0, fade)

    total = len(x)
    out, weight = torch.zeros(total), torch.zeros(total)
    starts = list(range(0, total, step))
    progress(0, len(starts))
    with torch.inference_mode():
        for i, at in enumerate(starts):
            part = x[at:at + chunk]
            length = len(part)
            if length < chunk:
                mode = "reflect" if length > chunk // 2 + 1 else "constant"
                part = F.pad(part[None, None], (0, chunk - length), mode=mode)[0, 0]
            y = model(part[None, None].to(device)).reshape(-1)[:chunk].float().cpu()
            w = window.clone()
            if at == 0:
                w[:fade] = 1
            if at + step >= total:
                w[-fade:] = 1
            out[at:at + length] += y[:length] * w[:length]
            weight[at:at + length] += w[:length]
            progress(i + 1, len(starts))

    out = out / weight.clamp(min=1e-8)
    if padded:
        out = out[border:-border]
    return out[:n].numpy().astype(np.float32), SR
