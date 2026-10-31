"""Resemble Enhance (Resemble AI, 2023): денойзер + генеративний енхансер.

Два режими з одних ваг — обидва в пісочниці окремими моделями:

- **денойз** — лише UNet-денойзер (`--denoise_only` в upstream): чистить, але
  нічого не домальовує;
- **енхансер** — денойзер, а за ним латентний CFM і вокодер UnivNet: голос
  синтезується заново в 44,1 кГц, разом зі смугою, якої в записі не було.

Код — submodule `vendor/resemble-enhance` (MIT), ваги — HF
`ResembleAI/resemble-enhance` (`enhancer_stage2`). Налаштування — як у CLI
upstream: midpoint, 64 кроки, сила денойзу 1.0, температура 0.5.

Відступи від upstream — щоб не тягти код тренування й влізти у 8 ГБ:

**Без deepspeed.** Модулі моделі імпортують `utils.distributed` і
`utils.train_loop` (декоратор і цикл тренування — лише для графіків), а
`denoiser.inference` — через `denoiser.train`, де deepspeed. Замість них
крихітні модулі: денойзер свіжий, а його ваги однаково їдуть у вагах енхансера.

**Свої hparams.** У `hparams.yaml` шляхи даних тренування записані як
`PosixPath`, а під Windows Python 3.12 його не створити. Читаються лише поля
моделі; шляхи даних лишаються типовими — на прогоні вони не потрібні.

**Шматки.** По 12 с замість 30 (`CHUNK_SEC`) — циклом тут, а не в upstream
`inference`: між шматками — прогрес і точка відміни. Склейка — їхня
(`merge_chunks`: зсув за кореляцією й перехрестя).

**numpy 2.** Один `float()` від масиву в розвʼязувачі CFM numpy 2 не приймає —
метод підмінено тією самою формулою (`_decay_mapping`).
"""
from __future__ import annotations

import sys
import types
import warnings
from pathlib import Path
from typing import Callable

import numpy as np

from pyservice import log

LABEL = "Resemble Enhance"
REPO_ID = "ResembleAI/resemble-enhance"
RUN = "enhancer_stage2"
FILES = (f"{RUN}/hparams.yaml", f"{RUN}/ds/G/latest", f"{RUN}/ds/G/default/mp_rank_00_model_states.pt")
VENDOR = Path(__file__).resolve().parents[3] / "vendor" / "resemble-enhance"

#: Як у CLI upstream (`resemble_enhance/enhancer/__main__.py`).
NFE, SOLVER, LAMBD, TAU = 64, "midpoint", 1.0, 0.5
#: Перекриття — як в upstream `inference`; шматок — ні: 30 с енхансера на 64
#: кроки CFM хочуть 9,2 ГБ відеопамʼяті, а на 8-гігабайтній карті Windows
#: доливає системну памʼять, і хвилина звуку йде 50 с. Заміряно на хвилині
#: озвучки: 8 с — 18,5 с і 3,5 ГБ (більше швів), 12 с — 16,4 с і 4,6 ГБ,
#: 16 с — 27,6 с і 5,6 ГБ.
CHUNK_SEC, OVERLAP_SEC = 12.0, 1.0


def weights(data: Path) -> Path:
    return data / "weights" / "resemble-enhance"


def download(data: Path) -> Path:
    from huggingface_hub import hf_hub_download

    target = weights(data)
    for name in FILES:
        if not (target / name).exists():
            log(f"Resemble Enhance: качаю {name} з {REPO_ID}")
            hf_hub_download(repo_id=REPO_ID, filename=name, local_dir=target)
    return target


def _shim() -> None:
    if "resemble_enhance.utils" in sys.modules:
        return

    def module(name: str, **attrs) -> None:
        m = types.ModuleType(name)
        m.__dict__.update(attrs)
        sys.modules[name] = m

    def global_leader_only(fn=None, **_):
        return fn if fn is not None else (lambda f: f)

    class TrainLoop:
        @staticmethod
        def get_running_loop():
            return None

    def load_denoiser(run_dir, device):
        from resemble_enhance.denoiser.denoiser import Denoiser
        from resemble_enhance.denoiser.hparams import HParams

        if run_dir is not None:
            raise RuntimeError("Resemble Enhance: окремий денойзер не передбачений")
        return Denoiser(HParams())

    module("resemble_enhance.utils", __path__=[])
    module("resemble_enhance.utils.distributed", global_leader_only=global_leader_only)
    module("resemble_enhance.utils.train_loop", TrainLoop=TrainLoop)
    module("resemble_enhance.denoiser.inference", load_denoiser=load_denoiser)


def _import():
    if not (VENDOR / "resemble_enhance" / "inference.py").exists():
        raise RuntimeError(f"немає коду Resemble Enhance у {VENDOR} — git submodule update --init")
    if str(VENDOR) not in sys.path:
        sys.path.insert(0, str(VENDOR))
    _shim()
    from resemble_enhance.enhancer.enhancer import Enhancer
    from resemble_enhance.enhancer.hparams import HParams
    from resemble_enhance.enhancer.lcfm import cfm

    cfm.Solver.exponential_decay_mapping = staticmethod(_decay_mapping)
    return Enhancer, HParams


def _decay_mapping(t, n=4):
    """`cfm.Solver.exponential_decay_mapping` під numpy 2: та сама формула, але
    `float()` від масиву з одного елемента numpy 2 більше не приймає — береться
    сам елемент. Підміна — до побудови моделі: розв'язувач бере метод у `__init__`."""
    import scipy.optimize

    def h(t, a):
        return (a**t - 1) / (a - 1)

    a = float(scipy.optimize.fsolve(lambda a: h(1 / n, a) - 0.5, x0=0)[0])
    return h(t, a=a)


def _hparams(HParams, path: Path):
    import dataclasses

    import yaml

    skip = object()

    class Loader(yaml.SafeLoader):
        pass

    Loader.add_constructor("tag:yaml.org,2002:python/object/apply:pathlib.PosixPath", lambda *_: skip)
    raw = yaml.load(path.read_text(encoding="utf-8"), Loader=Loader)
    names = {f.name for f in dataclasses.fields(HParams)}
    return HParams(**{
        k: tuple(v) if isinstance(v, list) else v
        for k, v in raw.items()
        if k in names and v is not skip
    })


def load(data: Path):
    import torch

    Enhancer, HParams = _import()
    root = download(data) / RUN
    device = "cuda" if torch.cuda.is_available() else "cpu"
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", FutureWarning)
        warnings.simplefilter("ignore", UserWarning)
        model = Enhancer(_hparams(HParams, root / "hparams.yaml"))
        state = torch.load(str(root / "ds" / "G" / "default" / "mp_rank_00_model_states.pt"), map_location="cpu")
    model.load_state_dict(state["module"])
    log(f"Resemble Enhance на {device}")
    return model.eval().to(device)


def _run(net, audio: np.ndarray, sr: int, progress: Callable[[int, int], None]) -> tuple[np.ndarray, int]:
    import torch
    import torchaudio.functional as AF
    from resemble_enhance import inference as upstream

    upstream.remove_weight_norm_recursively(net)
    device = next(net.parameters()).device
    rate = net.hp.wav_rate
    # Ресемплінг — з тими самими параметрами, що в upstream `inference`.
    dwav = AF.resample(torch.from_numpy(audio).float(), sr, rate, lowpass_filter_width=64,
                       rolloff=0.9475937167399596, resampling_method="sinc_interp_kaiser",
                       beta=14.769656459379492)
    chunk, overlap = int(rate * CHUNK_SEC), int(rate * OVERLAP_SEC)
    hop = chunk - overlap
    starts = list(range(0, dwav.shape[-1], hop))
    pieces = []
    progress(0, len(starts))
    for i, at in enumerate(starts):
        pieces.append(upstream.inference_chunk(net, dwav[at:at + chunk], rate, device))
        progress(i + 1, len(starts))
    out = upstream.merge_chunks(pieces, chunk, hop, sr=rate, length=dwav.shape[-1])
    return out.cpu().numpy().astype(np.float32), rate


def enhance(model, audio: np.ndarray, sr: int, progress: Callable[[int, int], None]) -> tuple[np.ndarray, int]:
    model.configurate_(nfe=NFE, solver=SOLVER, lambd=LAMBD, tau=TAU)
    return _run(model, audio, sr, progress)


def denoise(model, audio: np.ndarray, sr: int, progress: Callable[[int, int], None]) -> tuple[np.ndarray, int]:
    return _run(model.denoiser, audio, sr, progress)


#: Лише денойзер — окрема «модель» пісочниці з тих самих ваг.
DENOISE = types.SimpleNamespace(
    LABEL="Resemble денойз", FILES=FILES, weights=weights, download=download, load=load, enhance=denoise,
)
