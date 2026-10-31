"""UniPASE — універсальне покращення мовлення (Rong et al., IEEE TASLP 2026).

Перше місце в обʼєктивній оцінці URGENT 2026 і мало «вигадує»: спершу
відновлює фонетику (DeWavLM-Omni), потім акустику (адаптер + вокодер), а
PostNet розширює смугу з 16 кГц до 48.

Код — submodule `vendor/unipase` (Apache-2.0), ваги — HF `Xiaobin-Rong/unipase`
у `<data>/weights/unipase`.

Два відступи від upstream:

**Без espnet.** TF-GridNet постнету бере з нього лише абстрактну основу й
пошук активації за назвою. Сам espnet — сотні мегабайтів залежностей, що під
Windows ще й не всі збираються, тож замість нього два крихітні модулі.

**Своя склейка довгого запису.** Модель бачить 8 секунд за раз; upstream ріже
вікнами з кроком 4 с і склеює встик, рахуючи межі в семплах входу — з іншою
частотою виходу межі їдуть. Тут межі в семплах виходу і з коротким
перехрестям: дві генерації на стику можуть розійтися фазою, і встик це клацає.
"""
from __future__ import annotations

import sys
import types
import warnings
from pathlib import Path
from typing import Callable

import numpy as np

from pyservice import log

LABEL = "UniPASE"
REPO_ID = "Xiaobin-Rong/unipase"
FILES = ("DeWavLM-Omni.pt", "Adapter.pt", "Vocoder_DWO-L1.pt", "PostNet.pt")
VENDOR = Path(__file__).resolve().parents[3] / "vendor" / "unipase"

#: Вікно й крок, як в upstream `inference_long.py`: на вікні модель тренована.
SEG_SEC = 8.0
HOP_SEC = 4.0
#: Половина перехрестя на стику вікон.
FADE_SEC = 0.025
#: Вихід PostNet — 48 кГц; нижча частота лише відкинула б розширену смугу.
SR_OUT = 48_000


def weights(data: Path) -> Path:
    return data / "weights" / "unipase"


def download(data: Path) -> Path:
    """Ваги, яких бракує; наявні не чіпаються."""
    from huggingface_hub import hf_hub_download

    target = weights(data)
    for name in FILES:
        if (target / name).exists():
            continue
        log(f"UniPASE: качаю {name} з {REPO_ID}")
        hf_hub_download(repo_id=REPO_ID, filename=name, local_dir=target)
    return target


def _shim_espnet() -> None:
    if "espnet2" in sys.modules:
        return
    import torch

    class AbsSeparator(torch.nn.Module):
        pass

    def get_layer(name: str, library=torch.nn):
        match = [x for x in dir(library) if x.lower() == name.lower()]
        if len(match) != 1:
            raise NotImplementedError(f"немає шару {name!r} у {library.__name__}")
        return getattr(library, match[0])

    def module(name: str, **attrs) -> None:
        m = types.ModuleType(name)
        m.__dict__.update(attrs)
        sys.modules[name] = m

    for pkg in ("espnet2", "espnet2.enh", "espnet2.enh.separator", "espnet2.torch_utils"):
        module(pkg, __path__=[])
    module("espnet2.enh.separator.abs_separator", AbsSeparator=AbsSeparator)
    module("espnet2.torch_utils.get_layer_from_string", get_layer=get_layer)


def _model_class():
    """`models/` upstream — під власним імʼям пакета: `models` надто загальне, щоб
    не зіткнутись із кодом наступної моделі."""
    if not (VENDOR / "models" / "unipase.py").exists():
        raise RuntimeError(f"немає коду UniPASE у {VENDOR} — git submodule update --init")
    _shim_espnet()
    if "unipase_vendor" not in sys.modules:
        pkg = types.ModuleType("unipase_vendor")
        pkg.__path__ = [str(VENDOR / "models")]
        sys.modules["unipase_vendor"] = pkg
    from unipase_vendor.unipase import UniPASE

    return UniPASE


def load(data: Path):
    import torch

    UniPASE = _model_class()
    root = download(data)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    # Upstream кличе застарілий `weight_norm`: попередження torch щоразу лізло в журнал прогону.
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", FutureWarning)
        warnings.simplefilter("ignore", UserWarning)
        model = UniPASE(
            dewavlm_ckpt_path=str(root / "DeWavLM-Omni.pt"),
            adapter_ckpt_path=str(root / "Adapter.pt"),
            vocoder_ckpt_path=str(root / "Vocoder_DWO-L1.pt"),
            postnet_ckpt_path=str(root / "PostNet.pt"),
        ).to(device).eval()
    log(f"UniPASE на {device}")
    return model


def _windows(n: int, seg: int, hop: int) -> list[int]:
    """Початки вікон; останнє притиснуте до кінця, щоб хвіст мав повний контекст."""
    if n <= seg:
        return [0]
    starts = list(range(0, n - seg, hop))
    starts.append(n - seg)
    return starts


def enhance(model, audio: np.ndarray, sr: int, progress: Callable[[int, int], None],
            plc: bool = False) -> tuple[np.ndarray, int]:
    """`plc` — відновлення втрачених пакетів: 20 мс цифрової тиші модель вважає
    втратою й домальовує туди звук. У TTS паузи бувають рівно нулем — тому
    типово вимкнено."""
    import torch

    device = next(model.parameters()).device
    seg, hop = int(SEG_SEC * sr), int(HOP_SEC * sr)
    starts = _windows(len(audio), seg, hop)
    ratio = SR_OUT / sr
    total = int(len(audio) * ratio)

    # Межа між сусідніми вікнами — посередині їхнього перекриття, у семплах виходу.
    cuts = [0.0] + [(starts[i + 1] + starts[i] + seg) / 2 * ratio for i in range(len(starts) - 1)] + [float(total)]
    fade = FADE_SEC * SR_OUT
    out = np.zeros(total, dtype=np.float32)

    progress(0, len(starts))
    with torch.inference_mode():
        for i, start in enumerate(starts):
            x = torch.from_numpy(np.ascontiguousarray(audio[start:start + seg]))[None].to(device)
            y = model(x, sr_in=sr, sr_out=SR_OUT, enable_plc=plc)[0].float().cpu().numpy()

            at = int(round(start * ratio))
            t = np.arange(at, at + len(y), dtype=np.float32)
            w = np.ones(len(y), dtype=np.float32)
            if i > 0:
                w *= np.clip((t - (cuts[i] - fade)) / (2 * fade), 0, 1)
            if i < len(starts) - 1:
                w *= np.clip(((cuts[i + 1] + fade) - t) / (2 * fade), 0, 1)
            end = min(at + len(y), total)
            out[at:end] += (w * y)[: end - at]
            progress(i + 1, len(starts))

    return out, SR_OUT
