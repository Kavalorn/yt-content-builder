"""Аудіо: вимірювання гучності (BS.1770), лімітер, обрізка, краї, IO, mp3.

Нічого з цього не залежить від моделі — чистий DSP над float32-моно 24 кГц.
"""
from __future__ import annotations

import math
import re
import shutil
import subprocess
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import minimum_filter1d

SR = 24000          # Qwen3-TTS 12Hz tokenizer → 24 кГц
CODEC_HZ = 12.5     # 24000 / 1920

HAS_FFMPEG = shutil.which("ffmpeg") is not None


# ── базові перетворення ────────────────────────────────────────────────────────
def to_mono_f32(x) -> np.ndarray:
    """Будь-що (torch/numpy, stereo, bf16) → плоский float32-моно."""
    if hasattr(x, "detach"):                       # torch.Tensor; numpy bf16 не вміє
        x = x.detach().to("cpu").float().numpy()
    x = np.squeeze(np.asarray(x, dtype=np.float32))
    if x.ndim > 1:
        x = x.mean(axis=int(np.argmin(x.shape)))
    return np.ascontiguousarray(x, dtype=np.float32)


def load_wav(path: Path, sr: int = SR) -> np.ndarray:
    x, file_sr = sf.read(str(path), dtype="float32", always_2d=False)
    x = to_mono_f32(x)
    if file_sr != sr:
        x = librosa.resample(x, orig_sr=file_sr, target_sr=sr)
    return np.ascontiguousarray(x, dtype=np.float32)


def save_wav(path: Path, x: np.ndarray, sr: int = SR) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(path), np.clip(x, -1.0, 1.0).astype(np.float32), sr, subtype="PCM_16")


def dur(x: np.ndarray, sr: int = SR) -> float:
    return len(x) / float(sr)


def mmss(sec: float) -> str:
    s = int(round(max(0.0, float(sec))))
    return f"{s // 60}:{s % 60:02d}"


def hhmmss(sec: float) -> str:
    sec = max(0.0, float(sec))
    return f"{int(sec // 3600):02d}:{int(sec % 3600 // 60):02d}:{sec % 60:06.3f}"


# ── гучність за ITU-R BS.1770-4 ────────────────────────────────────────────────
_K_CACHE: dict = {}


def _k_filters(sr: int) -> tuple:
    """K-weighting: high-shelf + RLB high-pass під цей sample rate."""
    if sr in _K_CACHE:
        return _K_CACHE[sr]
    fc, G, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    A = 10 ** (G / 40.0)
    w0 = 2 * math.pi * fc / sr
    alpha, cw, sa = math.sin(w0) / (2 * Q), math.cos(w0), math.sqrt(A)
    b_s = np.array([A * ((A + 1) + (A - 1) * cw + 2 * sa * alpha),
                    -2 * A * ((A - 1) + (A + 1) * cw),
                    A * ((A + 1) + (A - 1) * cw - 2 * sa * alpha)])
    a_s = np.array([(A + 1) - (A - 1) * cw + 2 * sa * alpha,
                    2 * ((A - 1) - (A + 1) * cw),
                    (A + 1) - (A - 1) * cw - 2 * sa * alpha])
    fc2, Q2 = 38.13547087602444, 0.5003270373238773
    w0 = 2 * math.pi * fc2 / sr
    alpha, cw = math.sin(w0) / (2 * Q2), math.cos(w0)
    b_h = np.array([(1 + cw) / 2, -(1 + cw), (1 + cw) / 2])
    a_h = np.array([1 + alpha, -2 * cw, 1 - alpha])
    _K_CACHE[sr] = (b_s / a_s[0], a_s / a_s[0], b_h / a_h[0], a_h / a_h[0])
    return _K_CACHE[sr]


def lufs(x: np.ndarray, sr: int = SR) -> float:
    """Integrated loudness з гейтингом BS.1770 — саме те, чим міряє YouTube.

    Гейтинг ігнорує тишу, тому паузи між чанками НЕ занижують результат (на відміну
    від RMS).
    """
    b1, a1, b2, a2 = _k_filters(sr)
    y = signal.lfilter(b2, a2, signal.lfilter(b1, a1, np.asarray(x, dtype=np.float64)))
    block, step = int(0.400 * sr), int(0.100 * sr)
    if len(y) < block:
        return -math.inf
    n = 1 + (len(y) - block) // step
    idx = np.arange(block)[None, :] + step * np.arange(n)[:, None]
    z = np.mean(y[idx] ** 2, axis=1)
    with np.errstate(divide="ignore"):
        l = -0.691 + 10 * np.log10(np.maximum(z, 1e-30))
    keep = l > -70.0                                             # абсолютний гейт
    if not keep.any():
        return -math.inf
    gamma = -0.691 + 10 * math.log10(np.mean(z[keep])) - 10.0     # відносний гейт
    keep &= l > gamma
    if not keep.any():
        return -math.inf
    return float(-0.691 + 10 * math.log10(np.mean(z[keep])))


def true_peak_dbtp(x: np.ndarray, oversample: int = 4) -> float:
    """True peak у dBTP. Семпловий пік занижує реальний — звідси стеля -1 dBTP."""
    x = np.asarray(x, dtype=np.float64)
    if x.size == 0:
        return -math.inf
    peak = float(np.max(np.abs(signal.resample_poly(x, oversample, 1))))
    return -math.inf if peak <= 0 else float(20 * math.log10(peak))


def rms_dbfs(x: np.ndarray) -> float:
    if x.size == 0:
        return -120.0
    r = float(np.sqrt(np.mean(np.square(x, dtype=np.float64))))
    return -120.0 if r <= 1e-9 else float(20.0 * math.log10(r))


def limit_true_peak(x: np.ndarray, ceiling_dbtp: float, sr: int = SR,
                    lookahead_ms: float = 3.0, release_ms: float = 60.0) -> np.ndarray:
    """Лімітер: тисне лише піки (плозиви), гучність мовлення не чіпає."""
    x = np.asarray(x, dtype=np.float32)
    if x.size == 0:
        return x
    ceil, os_ = 10.0 ** (ceiling_dbtp / 20.0), 4
    up = signal.resample_poly(x.astype(np.float64), os_, 1)
    pad = (-len(up)) % os_
    if pad:
        up = np.concatenate([up, np.zeros(pad)])
    env = np.abs(up).reshape(-1, os_).max(axis=1)[:len(x)]
    if len(env) < len(x):
        env = np.concatenate([env, np.full(len(x) - len(env), env[-1] if len(env) else 0.0)])
    need = np.minimum(1.0, ceil / np.maximum(env, 1e-9)).astype(np.float64)
    if need.min() >= 1.0:
        return x
    la = max(1, int(sr * lookahead_ms / 1000.0))
    g = minimum_filter1d(need, size=2 * la + 1, mode="nearest")   # attack з lookahead
    a = float(np.exp(-1.0 / max(1.0, sr * release_ms / 1000.0)))
    g = np.minimum(signal.lfilter([1 - a], [1.0, -a], g), need)   # release без пампінгу
    return (x * g).astype(np.float32)


def normalize_loudness(x: np.ndarray, target_lufs: float, ceiling_dbtp: float,
                       sr: int = SR, passes: int = 5, tol: float = 0.1) -> np.ndarray:
    """Приводить до цільової LUFS, тримаючи true peak під стелею.

    Лімітер сам знижує гучність, тому підганяємо ітеративно. Якщо стеля не заважає
    (є запас по крест-фактору), перший прохід дає точне значення — це чистий gain.
    """
    y = np.asarray(x, dtype=np.float32)
    if y.size:
        y = (y - float(np.mean(y))).astype(np.float32)            # DC-офсет
    for _ in range(passes):
        cur = lufs(y, sr)
        if cur == -math.inf:
            return y
        if abs(cur - target_lufs) <= tol:
            break
        y = (y * 10.0 ** ((target_lufs - cur) / 20.0)).astype(np.float32)
        y = limit_true_peak(y, ceiling_dbtp, sr)
    tp = true_peak_dbtp(y)
    if tp > ceiling_dbtp:                                         # страховка
        y = (y * 10.0 ** ((ceiling_dbtp - tp) / 20.0)).astype(np.float32)
    return y


def report_loudness(path: Path) -> dict:
    """Власний розрахунок + незалежна перевірка через ffmpeg ebur128."""
    x = load_wav(path)
    out = dict(lufs=round(lufs(x), 2), true_peak=round(true_peak_dbtp(x), 2))
    if HAS_FFMPEG:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
                            "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True, encoding="utf-8",
                           errors="replace").stderr
        tail = r[r.rfind("Summary"):]
        for key, pat in (("ffmpeg_lufs", r"I:\s+(-?\d+\.\d+) LUFS"),
                         ("ffmpeg_true_peak", r"Peak:\s+(-?\d+\.\d+) dBFS"),
                         ("ffmpeg_lra", r"LRA:\s+(-?\d+\.\d+) LU")):
            m = re.search(pat, tail)
            if m:
                out[key] = float(m.group(1))
    return out


# ── краї фрагмента ─────────────────────────────────────────────────────────────
def trim_edges(x: np.ndarray, top_db: float, sr: int = SR, pad_ms: int = 30) -> np.ndarray:
    """Обрізає тишу по краях, лишаючи запас (щоб не з'їсти приголосні)."""
    if x.size == 0:
        return x
    try:
        _, idx = librosa.effects.trim(x, top_db=top_db)
    except Exception:
        return x
    pad = int(sr * pad_ms / 1000)
    return x[max(0, idx[0] - pad): min(len(x), idx[1] + pad)]


def fade_edges(x: np.ndarray, ms: int, sr: int = SR) -> np.ndarray:
    """Мікро-фейди — щоб на стиках не було клацань."""
    n = min(int(sr * ms / 1000), len(x) // 2)
    if n <= 0:
        return x
    x = x.copy()
    w = np.linspace(0.0, 1.0, n, dtype=np.float32)
    x[:n] *= w
    x[-n:] *= w[::-1]
    return x


def _edge_envelope(n: int, head_db: float, tail_db: float, win: int, taper: int,
                   head: bool, tail: bool) -> np.ndarray:
    """Огортаюча корекції країв: константа на `win` + raised-cosine спад на `taper`."""
    env = np.zeros(n)
    ramp = 0.5 * (1 + np.cos(math.pi * np.arange(taper) / max(taper - 1, 1)))   # 1 → 0
    if head:
        env[:win] = head_db
        env[win:win + taper] = head_db * ramp
    if tail:
        env[n - win:] = tail_db
        env[n - win - taper:n - win] = tail_db * ramp[::-1]
    return env


def shape_edges(x: np.ndarray, *, head: bool, tail: bool,
                target_lufs: float, ceiling_dbtp: float,
                pre_lu: float, post_lu: float, win: float, taper: float, max_db: float,
                applied: tuple = (0.0, 0.0), sr: int = SR, iters: int = 6) -> tuple:
    """Приводить краї чанка до рівнів, які модель сама дає на межі речення.

    Навіщо: чанк починається на повній енергії й закінчується затуханням, тому на стику
    виходить стрибок ~+14 LU замість природних ~+7.5, і це чується як «крик» на переході.
    Цілі pre_lu/post_lu заміряні на ВНУТРІШНІХ межах речень цього ж голосу.

    `normalize_loudness` стоїть УСЕРЕДИНІ ітерації, інакше нерухома точка її не враховує.
    `head`/`tail` = False для справжніх країв відео (початок першого, кінець останнього).

    Повертає (аудіо, {head_db, tail_db, capped}); аудіо вже нормалізоване до target_lufs.
    """
    y = normalize_loudness(x, target_lufs, ceiling_dbtp, sr)
    n, w, t = len(y), int(win * sr), int(taper * sr)
    none = dict(head_db=round(applied[0], 2), tail_db=round(applied[1], 2), capped=False)
    if not (head or tail) or n < 2 * (w + t) + 1:
        return y, none                                  # надто короткий чанк не чіпаємо
    base = np.asarray(x, dtype=np.float64)
    g = [0.0, 0.0]                                      # додаткова корекція (head, tail), dB
    for _ in range(iters):
        L = lufs(y, sr)
        if L == -math.inf:
            return y, none
        for i, (on, target, seg) in enumerate(((head, post_lu, y[:w]),
                                               (tail, pre_lu, y[-w:]))):
            if not on:
                continue
            cur = lufs(seg, sr)
            if cur == -math.inf:
                continue
            want = g[i] + ((L + target) - cur)
            g[i] = float(np.clip(applied[i] + want, -max_db, max_db)) - applied[i]
        env = _edge_envelope(n, g[0], g[1], w, t, head, tail)
        y = normalize_loudness((base * 10.0 ** (env / 20.0)).astype(np.float32),
                               target_lufs, ceiling_dbtp, sr)
    tot = (applied[0] + g[0], applied[1] + g[1])
    return y, dict(head_db=round(tot[0], 2), tail_db=round(tot[1], 2),
                   capped=bool(max(abs(tot[0]), abs(tot[1])) >= max_db - 1e-6))


def undo_edge_gain(x: np.ndarray, tail_db: float, win: float, taper: float,
                   sr: int = SR) -> np.ndarray:
    """Знімає з хвоста косметичний підйом, зроблений `shape_edges`.

    Той підйом потрібен для СКЛЕЙКИ, а не для моделі: віддавати їй косметичну огортаючу
    як зразок голосу неправильно. Форма огортаючої відома точно, тому знімається аналітично.
    """
    if not tail_db:
        return np.asarray(x, dtype=np.float32)
    n, w, t = len(x), int(win * sr), int(taper * sr)
    if n < w + t:
        return np.asarray(x, dtype=np.float32)
    env = _edge_envelope(n, 0.0, tail_db, w, t, head=False, tail=True)
    return (np.asarray(x, dtype=np.float64) * 10.0 ** (-env / 20.0)).astype(np.float32)


def quietest(x: np.ndarray, lo: float, hi: float, sr: int = SR, win_ms: float = 10.0,
             hop_ms: float = 2.5) -> float:
    """Секунда з найменшою енергією у [lo, hi] — місце, де різати найбезпечніше."""
    a, b = max(0, int(lo * sr)), min(len(x), int(hi * sr))
    win, hop = max(1, int(sr * win_ms / 1000)), max(1, int(sr * hop_ms / 1000))
    if b - a <= win:
        return (lo + hi) / 2
    seg = np.asarray(x[a:b], dtype=np.float64) ** 2
    starts = np.arange(0, len(seg) - win + 1, hop)
    csum = np.concatenate([[0.0], np.cumsum(seg)])
    energy = csum[starts + win] - csum[starts]
    return (a + int(starts[int(np.argmin(energy))]) + win // 2) / sr


def level_db(x: np.ndarray, t: float, sr: int = SR, win_ms: float = 10.0) -> float:
    """RMS вікна навколо секунди `t`, dBFS."""
    half = max(1, int(sr * win_ms / 2000))
    c = int(t * sr)
    return rms_dbfs(np.asarray(x[max(0, c - half):c + half]))


def speech_db(x: np.ndarray, sr: int = SR, frame_ms: float = 20.0, floor_db: float = -50.0) -> float:
    """Типовий рівень мовлення: медіана RMS кадрів, гучніших за тишу."""
    n = max(1, int(sr * frame_ms / 1000))
    frames = np.asarray(x[: len(x) // n * n], dtype=np.float64).reshape(-1, n)
    if frames.size == 0:
        return -120.0
    levels = 10 * np.log10(np.maximum(np.mean(frames ** 2, axis=1), 1e-12))
    loud = levels[levels > floor_db]
    return float(np.median(loud)) if loud.size else -120.0


def insert_pauses(x: np.ndarray, seams: list, pause_sec: float, sr: int = SR,
                  search_sec: float = 0.04, wide_sec: float = 0.08, max_level_db: float = -15.0,
                  fade_ms: float = 6.0, min_add: float = 0.05) -> tuple:
    """Тиша на межах речень, де модель не зробила паузи.

    `seams` — [(кінець речення, початок наступного)] у секундах цього аудіо. Різ —
    у найтихішому місці між ними (±`search_sec`: межі слів від вирівнювання точні
    до кадру, 20 мс), з мікро-фейдами по обидва боки, щоб не клацало. Тиші
    додається стільки, щоб пауза разом із тією, що вже є, стала `pause_sec`.

    Різ лише в провалі, тихішому за мовлення на `max_level_db`: буває, модель злила
    два слова в один звук («from‿one»), і тиша посеред нього звучала б як обрив
    запису. Тоді пошук ширшає до ±`wide_sec`; не знайшлось і там — межа лишається
    як була і йде в `skipped`.

    Повертає (нове аудіо, [{at, added}], [{at, level}]) — `at` у секундах ВИХІДНОГО аудіо.
    """
    x = np.array(x, dtype=np.float32)          # копія: фейди пишуться в неї, не в чуже
    fade = max(1, int(sr * fade_ms / 1000))
    speech = speech_db(x, sr)
    pieces, done, skipped, prev = [], [], [], 0
    for end, start in sorted(seams):
        add = pause_sec - max(0.0, start - end)
        if add < min_add:
            continue
        at = quietest(x, end - search_sec, start + search_sec, sr)
        if level_db(x, at, sr) - speech > max_level_db:
            at = quietest(x, end - wide_sec, start + wide_sec, sr)
        level = level_db(x, at, sr) - speech
        if level > max_level_db:
            skipped.append(dict(at=round(at, 3), level=round(level, 1)))
            continue
        cut = int(round(at * sr))
        if cut - fade < prev or cut + fade > len(x):
            continue
        head = x[prev:cut].copy()
        head[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
        pieces += [head, np.zeros(int(round(add * sr)), dtype=np.float32)]
        x[cut:cut + fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        done.append(dict(at=round(cut / sr, 3), added=round(add, 3)))
        prev = cut
    pieces.append(x[prev:])
    return (np.concatenate(pieces) if done else x), done, skipped


# ── аналіз ─────────────────────────────────────────────────────────────────────
def longest_inner_silence(x: np.ndarray, sr: int = SR, top_db: float = 40.0) -> float:
    """Найдовша пауза всередині фрагмента (с). Довга пауза = модель «зависла»."""
    if x.size < sr // 4:
        return 0.0
    try:
        parts = librosa.effects.split(x, top_db=top_db, frame_length=1024, hop_length=256)
    except Exception:
        return 0.0
    if len(parts) < 2:
        return 0.0
    gaps = [(parts[i + 1][0] - parts[i][1]) / sr for i in range(len(parts) - 1)]
    return float(max(gaps)) if gaps else 0.0


def clip_ratio(x: np.ndarray) -> float:
    return float(np.mean(np.abs(x) >= 0.999)) if x.size else 0.0


def median_f0(x: np.ndarray, sr: int = SR, fmin: float = 60.0,
              fmax: float = 400.0) -> float:
    """Медіанна висота голосу (Гц). 0.0 — тон не визначився.

    Потрібна тому, що cosine-similarity speaker-embedding до висоти майже сліпа:
    заміряно чанк із similarity 0.906, який звучав на 4.9 півтона нижче за anchor.
    """
    if x.size < sr // 2:
        return 0.0
    try:
        # 8 кГц вистачає з запасом (треба > 2*fmax), а yin квадратичний по довжині кадру:
        # на 2-хвилинному чанку 0.1 c проти 0.3-1.4 c, розбіжність оцінки ≤ 0.7 Гц
        y = librosa.resample(x, orig_sr=sr, target_sr=8000) if sr > 8000 else x
        f = librosa.yin(y, fmin=fmin, fmax=fmax, sr=8000 if sr > 8000 else sr,
                        frame_length=1024)
    except Exception:
        return 0.0
    f = f[np.isfinite(f) & (f > fmin) & (f < fmax)]
    return float(np.median(f)) if f.size else 0.0


def semitones(f0: float, ref_f0: float) -> float:
    """Різниця висоти в півтонах — саме в них це чути: 1 півтон уже помітно."""
    if f0 <= 0 or ref_f0 <= 0:
        return 0.0
    return float(12.0 * math.log2(f0 / ref_f0))


def tail_audio(x: np.ndarray, expected_sec: float, *, min_sec: float, max_sec: float,
               tol: float, top_db: float, sr: int = SR) -> tuple:
    """Хвіст аудіо тривалістю ≈ `expected_sec` — референс прозодії для наступного чанка.

    Точного вирівнювання слів у нас немає, тому шукаємо ПАУЗУ: точка розрізу — початок
    немовного інтервалу, найближчий до очікуваної. Далі перевіряємо результат по
    тривалості, бо неточний `ref_text` псує ICL сильніше, ніж його відсутність.

    Повертає (tail, info); tail = None, якщо вирівняти не вдалось.
    """
    info = dict(expected=round(expected_sec, 2), actual=None, error=None,
                cut=None, aligned=False)
    total = dur(x, sr)
    target = total - expected_sec
    if target <= 0.05:                          # хвіст = весь чанк, різати нічого
        info.update(actual=round(total, 2), cut=0.0,
                    error=round((total - expected_sec) / max(expected_sec, 1e-6), 3),
                    aligned=bool(min_sec <= total <= max_sec))
        return (x if info["aligned"] else None), info
    intervals = librosa.effects.split(x, top_db=top_db)
    cands = [s / sr for s, _ in intervals[1:]]              # початки мовних сегментів
    if not cands:
        return None, info
    cut = min(cands, key=lambda t: abs(t - target))
    tail = x[int(cut * sr):]
    actual = dur(tail, sr)
    err = (actual - expected_sec) / expected_sec if expected_sec > 0 else 0.0
    info.update(actual=round(actual, 2), error=round(err, 3), cut=round(cut, 2),
                aligned=bool(min_sec <= actual <= max_sec and abs(err) <= tol))
    return (tail if info["aligned"] else None), info


# ── mp3 ────────────────────────────────────────────────────────────────────────
def to_mp3(src: Path, dst: Path, bitrate: str = "192k") -> bool:
    if not HAS_FFMPEG:
        return False
    src, dst = Path(src), Path(dst)
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return True
    dst.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
           "-ac", "1", "-codec:a", "libmp3lame", "-b:a", bitrate, str(dst)]
    return subprocess.run(cmd, capture_output=True).returncode == 0
