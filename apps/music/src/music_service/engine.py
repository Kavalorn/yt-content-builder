"""ACE-Step 1.5: двигун і добудова треку до потрібної довжини.

Перенесено з `Ace-Step1.5/music_run.py` майже дослівно — змінились лише шляхи
(тепер від `--data` сервісу) і точки відміни між чанками.

Чому не `cli.py` з репозиторію: він візард, прапорців генерації не має взагалі
(див. docs/en/CLI.md). Тому тут — той самий Python API, що й у ноутбуці
`ACE_Step_1_5_generate_music.ipynb`: ініціалізація хендлерів + `generate_music`.

Головне, заради чого цей файл існує — `extend_to()`. Нативна межа тривалості на
8 ГБ VRAM це 480 с, а підкладка має лягати точно під озвучку (у нас це 900–1300 с).
`extend_to` добудовує трек ковзним вікном `task_type="repaint"`. У пакеті `acestep`
його немає — він жив лише в клітинках 22–23 ноутбука.

Головне, чого в ноутбуці не було: затравку не можна давати моделі разом із її
фіналом. Згенерований трек — завершена пʼєса, і затухання в кінці модель читає як
«усе, кінець», після чого чесно продовжує тишею: у добудові зʼявлялась діра на
десять секунд рівно на шві. Тому `_trim_tail_outro` зрізає весь фінал до місця,
де трек іще звучить на повний хід, середнім чанкам у промпті прямо сказано, що вони
середина, а тихий чанк не вклеюється взагалі — краще зайти на це місце ще раз.

⚠️ Імпортувати лише після `paths.configure()`: змінні оточення з кешами мають
стояти ДО `import torch` / `acestep`.
"""
from __future__ import annotations

import gc
import json
import math
import random
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from pyservice import check_cancel, emit, log

from . import paths

REPO_DIR = paths.REPO_DIR
CHECKPOINTS = paths.CHECKPOINTS
OUTPUT_DIR = paths.OUTPUT_DIR

import torch

from acestep.audio_utils import apply_fade, normalize_audio, save_audio
from acestep.constants import TASK_INSTRUCTIONS
from acestep.gpu_config import get_gpu_config, get_gpu_memory_gb, get_gpu_tier
from acestep.handler import AceStepHandler
from acestep.inference import GenerationConfig, GenerationParams, generate_music
from acestep.llm_inference import LLMHandler

SR = 48000        # частота ACE-Step, зашита в моделі
LATENT_HOP = 1920  # семплів на 1 латентний кадр → 25 кадрів/с

META_KEYS = (
    "caption", "lyrics", "instrumental", "bpm", "keyscale", "timesignature",
    "vocal_language", "seed", "duration",
    "cot_caption", "cot_lyrics", "cot_bpm", "cot_keyscale",
    "cot_timesignature", "cot_vocal_language",
)


class Engine:
    """DiT + LM, підняті один раз на процес. Холодний старт — 60–90 с."""

    def __init__(self, dit_model: str = "acestep-v15-turbo", load_lm: bool = True):
        vram_gb = get_gpu_memory_gb() if torch.cuda.is_available() else 0.0
        tier = get_gpu_tier(vram_gb) if vram_gb else "cpu"
        gcfg = get_gpu_config(vram_gb) if vram_gb else None
        pick = lambda name, fb: getattr(gcfg, name, fb) if gcfg is not None else fb

        self.dit_model = dit_model
        self.is_turbo = "turbo" in dit_model
        self.output_format = "wav"
        self.load_lm = bool(load_lm and pick("init_lm_default", vram_gb >= 6))
        lm_model = pick("recommended_lm_model", "") or "acestep-5Hz-lm-0.6B"
        offload_to_cpu = bool(pick("offload_to_cpu_default", vram_gb < 20))
        quantization = "int8_weight_only" if pick("quantization_default", vram_gb < 20) else None

        self.max_batch = int(pick("max_batch_size_with_lm", 2) if self.load_lm
                             else pick("max_batch_size_without_lm", 2))
        self.max_duration = float(pick("max_duration_with_lm", 480) if self.load_lm
                                  else pick("max_duration_without_lm", 600))

        log(f"{tier} ({vram_gb:.1f} ГБ VRAM) | DiT {dit_model}, {quantization or 'bf16'} "
            f"| межа тривалості {self.max_duration:.0f} с")

        self.dit = AceStepHandler()
        use_flash = self.dit.is_flash_attention_available(
            "cuda" if torch.cuda.is_available() else "cpu")

        msg, ok = self.dit.initialize_service(
            project_root=str(REPO_DIR),
            config_path=dit_model,
            device="auto",
            use_flash_attention=use_flash,
            compile_model=False,
            offload_to_cpu=offload_to_cpu,
            # ⚠️ НЕ вмикати: повторне перекидання ваг DiT GPU↔RAM валить процес
            # (access violation) через кілька генерацій. Записано в SETUP.md.
            offload_dit_to_cpu=False,
            quantization=quantization,
        )
        if not ok:
            raise RuntimeError(f"DiT не ініціалізувався: {msg}")

        self.llm = None
        if self.load_lm:
            from acestep.model_downloader import ensure_lm_model

            dl_ok, dl_msg = ensure_lm_model(lm_model, CHECKPOINTS)
            if not dl_ok:
                log(f"LM-чекпоінт недоступний: {dl_msg} → чистий DiT", level="warn")
            else:
                handler = LLMHandler()
                # "vllm" на цій збірці вішає ініціалізацію — тільки "pt".
                msg, ok = handler.initialize(
                    checkpoint_dir=str(CHECKPOINTS),
                    lm_model_path=lm_model,
                    backend="pt",
                    device="auto",
                    offload_to_cpu=offload_to_cpu,
                )
                if ok:
                    self.llm = handler
                else:
                    log(f"LM не піднявся: {msg} → чистий DiT", level="warn")

        log("моделі готові" + (" (з LM)" if self.llm else " (без LM)"))


def register_meta(path, meta: dict) -> None:
    if not path:
        return
    p = Path(path).resolve()
    try:
        p.with_suffix(".meta.json").write_text(
            json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    except OSError as exc:
        log(f"сайдкар не записався: {exc}", level="warn")


def resolve_meta(src: Path) -> dict:
    j = Path(src).with_suffix(".meta.json")
    if j.exists():
        try:
            return json.loads(j.read_text(encoding="utf-8"))
        except Exception as exc:
            log(f"{j.name}: {exc}", level="warn")
    return {}


# ── генерація затравки ──────────────────────────────────────────────────────

def generate(
    eng: Engine,
    prompt: str,
    *,
    duration: float | None = None,
    lyrics: str = "",
    instrumental: bool = True,
    bpm: int | None = None,
    keyscale: str = "",
    timesignature: str = "",
    vocal_language: str = "unknown",
    seed: int | None = None,
    steps: int | None = None,
    shift: float | None = None,
    thinking: bool = True,
) -> list[str]:
    if instrumental and not lyrics:
        lyrics = "[Instrumental]"
    if duration and duration > eng.max_duration:
        log(f"duration {duration:.0f} → {eng.max_duration:.0f} с (межа GPU)", level="warn")
        duration = eng.max_duration

    params = GenerationParams(
        task_type="text2music",
        caption=prompt,
        lyrics=lyrics,
        instrumental=instrumental,
        bpm=bpm,
        keyscale=keyscale,
        timesignature=timesignature,
        vocal_language=vocal_language,
        duration=float(duration) if duration else -1.0,
        inference_steps=steps if steps is not None else (8 if eng.is_turbo else 32),
        guidance_scale=7.0,
        shift=shift if shift is not None else (3.0 if eng.is_turbo else 1.0),
        seed=seed if seed is not None else -1,
        thinking=bool(thinking and eng.llm is not None),
    )
    cfg = GenerationConfig(
        batch_size=1,
        audio_format=eng.output_format,
        use_random_seed=seed is None,
        seeds=[seed] if seed is not None else None,
        allow_lm_batch=False,
    )

    t0 = time.time()
    result = generate_music(eng.dit, eng.llm, params, cfg, save_dir=str(OUTPUT_DIR))
    if not result.success:
        raise RuntimeError(result.error or result.status_message)

    paths = []
    for audio in result.audios:
        paths.append(audio["path"])
        register_meta(audio["path"], {k: audio["params"].get(k) for k in META_KEYS})
        emit("artifact", key="seed_track", path=audio["path"])

    log(f"затравка за {time.time() - t0:.1f} с → {paths[0] if paths else '—'}")
    return paths


# ── добудова до потрібної довжини ───────────────────────────────────────────
# Далі — порт клітинок 22–23 ноутбука. Коментарі збережені, бо кожен із них
# фіксує вимірювання, а не здогад.

def _snap(sec: float) -> float:
    """Округлити секунди до сітки латентних кадрів (0.04 с), щоб маска repaint лягала точно."""
    return round(sec * SR / LATENT_HOP) * LATENT_HOP / SR


def _bar_sec(bpm, beats: int = 4):
    return beats * 60.0 / float(bpm) if bpm else None


def _rms(x) -> float:
    return float(x.float().pow(2).mean().sqrt())


def _db(ratio: float) -> float:
    return 20.0 * math.log10(max(float(ratio), 1e-9))


def _win_rms(x, win: int) -> list[float]:
    n = x.shape[-1] // win
    return [_rms(x[..., i * win:(i + 1) * win]) for i in range(n)] if n else [_rms(x)]


def _ref_rms(x) -> float:
    """Типовий рівень треку — 75-й перцентиль посекундних RMS (стійкий і до тиші, і до піків)."""
    v = sorted(_win_rms(x, SR))
    return v[int(0.75 * (len(v) - 1))] if v else 0.0


def _trim_tail_silence(x, ref: float, thresh_db: float = -9.0, win: int = SR // 4) -> int:
    """Довжина x без хвостового затухання. Поріг навмисно високий: різати треба не
    лише цифрову тишу, а весь фейд — інакше модель читає контекст як «трек скінчився»
    і продовжує тишею."""
    thr = ref * 10 ** (thresh_db / 20)
    r = _win_rms(x, win)
    for k in range(len(r) - 1, -1, -1):
        if r[k] > thr:
            return min(x.shape[-1], (k + 1) * win)
    return 0


def _trim_tail_outro(x, ref: float, hold_db: float = -3.0, win: int = SR // 4,
                     max_cut_sec: float = 30.0, min_keep_sec: float = 15.0) -> int:
    """Довжина x без власного фіналу треку.

    Зрізати саму тишу мало. Згенерований трек — завершена п'єса: перед тишею в
    ньому ще 5–10 с затухання, а перед затуханням — спад до нього. Модель бачить
    у контексті рівно це й робить музично правильну річ: продовжує тишею. Так у
    добудованому треку з'являлась діра на десять секунд рівно там, де закінчувалась
    затравка, і музика починалась наново вже після неї.

    Тому ріжемо до останнього місця, де трек іще звучить на повний хід: контекст
    має закінчуватись серединою фрази, а не крапкою. Кінець затравки при цьому
    втрачається — крізь фінал не продовжити, і кілька секунд тут дешевші за діру.
    """
    n = x.shape[-1]
    r = _win_rms(x, win)
    if not r:
        return n

    thr = ref * 10 ** (hold_db / 20)
    # Скільки лишити щонайменше: тихий ембієнт інакше зрізало б до недогризка.
    lowest = max(int(min_keep_sec * SR), n - int(max_cut_sec * SR))

    for k in range(len(r) - 1, -1, -1):
        end = (k + 1) * win
        if end <= lowest:
            break
        if r[k] >= thr:
            return min(n, end)

    return min(n, max(lowest, win))


def _longest_silence(x, ref: float, thresh_db: float = -30.0, win: int = SR // 4) -> float:
    """Найдовша суцільна тиша всередині x, у секундах."""
    thr = ref * 10 ** (thresh_db / 20)
    best = run = 0
    for v in _win_rms(x, win):
        run = run + 1 if v <= thr else 0
        best = max(best, run)
    return best * win / SR


def extend_to(
    eng: Engine,
    src,
    target_sec: float,
    *,
    prompt=None, lyrics=None, instrumental=None,
    bpm=None, keyscale=None, timesignature=None, vocal_language=None,
    ctx_sec: float = 30.0,
    step_sec: float = 30.0,
    seed: int | None = None,
    align_to_bars: bool = True,
    outro_sec: float = 45.0,
    outro_prompt=None,
    fade_out_sec: float = 8.0,
    use_timbre_ref: bool = True,
    headroom: float = 0.7,
    level_match: bool = True,
    max_silence_sec: float = 2.0,
    trim_silence: bool = True,
    steps=None, shift=None,
    audio_format=None, out_name=None,
    keep_temp: bool = False,
) -> dict:
    """Добудовує наявний трек до target_sec ковзним вікном task_type="repaint".

    Модель на кожному кроці бачить лише останні ctx_sec і дописує step_sec,
    тож VRAM не залежить від фінальної довжини.
    """
    if isinstance(src, (list, tuple)):
        src = src[0]
    src = Path(src).resolve()
    if not src.exists():
        raise FileNotFoundError(src)
    target_sec = float(target_sec)

    meta = resolve_meta(src)

    def _pick(explicit, key, empty=(None, "", 0, -1)):
        if explicit is not None:
            return explicit
        v = meta.get(key)
        return meta.get("cot_" + key) if v in empty else v

    prompt = _pick(prompt, "caption")
    if not prompt:
        raise ValueError(
            f"немає caption для {src.name} — передай --prompt "
            "(метадані автоматично є лише в треків, згенерованих цим скриптом)")
    lyrics = _pick(lyrics, "lyrics") or ""
    bpm = _pick(bpm, "bpm")
    keyscale = _pick(keyscale, "keyscale") or ""
    timesignature = _pick(timesignature, "timesignature") or ""
    vocal_language = _pick(vocal_language, "vocal_language",
                           empty=(None, "", "unknown")) or "unknown"
    if instrumental is None:
        instrumental = bool(meta.get("instrumental", False))
    if instrumental and not lyrics:
        lyrics = "[Instrumental]"
    if seed is None:
        seed = random.randint(0, 2**31 - 10000)

    step_sec = min(max(float(step_sec), 5.0), 90.0)   # документований діапазон repaint
    ctx_sec = min(max(float(ctx_sec), 10.0), 60.0)    # <10 с — sliding-шари бачать саму тишу
    if align_to_bars and bpm:
        beats = int(timesignature) if str(timesignature).strip().isdigit() else 4
        bar = _bar_sec(bpm, beats)
        if bar and bar <= step_sec:
            step_sec = max(bar, round(step_sec / bar) * bar)
    step_sec, ctx_sec = _snap(step_sec), _snap(ctx_sec)

    steps = steps if steps is not None else (8 if eng.is_turbo else 32)
    shift = shift if shift is not None else (3.0 if eng.is_turbo else 1.0)
    if outro_prompt is None:
        # без «instruments dropping out» — від таких формулювань модель просто вимикає звук
        outro_prompt = (f"{prompt}, outro section, calm resolution, sustained pads, "
                        "softer dynamics, long decaying reverb tail, continuous to the end")
    # Симетрично до фіналу: середина має знати, що вона середина. Затравка —
    # завершена п'єса, і без цієї підказки модель охоче дописує їй ще одну крапку.
    body_prompt = (f"{prompt}, continuous middle section, steady unbroken flow, "
                   "no ending, no final chord, no fade-out, no silence")

    tmp_dir = (OUTPUT_DIR / "_ext_tmp") if keep_temp else Path(
        tempfile.mkdtemp(prefix="acestep_ext_"))
    tmp_dir.mkdir(parents=True, exist_ok=True)

    seed_wav = eng.dit.process_src_audio(str(src))
    if seed_wav is None:
        raise RuntimeError(f"не вдалося прочитати {src}")
    peak = float(seed_wav.abs().max())
    if peak > 0:                       # запас по піку, щоб не спрацював кламп у декодері
        seed_wav = seed_wav * (headroom / peak)

    # Рівень-орієнтир для всіх перевірок тиші. Порівнювати з хвостом контексту не можна:
    # якщо той затих, тиша визнається «нормою» і трек глухне до кінця.
    ref = _ref_rms(seed_wav)
    if trim_silence:
        keep = _trim_tail_outro(seed_wav, ref)
        if keep < 0.5 * SR:
            raise ValueError(f"{src.name} — майже тиша, нема від чого продовжувати")
        if keep < seed_wav.shape[-1] - 0.25 * SR:
            log(f"зрізано {(seed_wav.shape[-1] - keep) / SR:.1f} с фіналу затравки — "
                f"продовжуємо з повного ходу, а не з крапки")
        seed_wav = seed_wav[..., :keep]

    target_n = int(round(target_sec * SR))
    buf = torch.zeros(2, target_n + int((step_sec + 5) * SR), dtype=torch.float32)
    n0 = min(seed_wav.shape[-1], buf.shape[-1])
    buf[..., :n0] = seed_wav[..., :n0]
    cursor = n0
    del seed_wav

    # Фінал міряємо приростом, а не абсолютом: сорок п'ять секунд «спокійного
    # завершення» на хвилину добудови — це вже не фінал, а сам трек.
    outro_sec = min(outro_sec, max(10.0, 0.35 * max(0.0, target_sec - cursor / SR)))

    n_est = max(1, math.ceil((target_n - cursor) / (step_sec * SR)))
    log(f"{src.name}: {n0 / SR:.1f} с → {target_sec:.1f} с, вікно "
        f"{ctx_sec:.0f}+{step_sec:.0f} с, ~{n_est} чанк(ів), seed {seed}")

    t0, i, interrupted = time.time(), 0, False
    stalled = 0   # скільки разів поспіль довелось перезаходити на це саме місце
    try:
        while cursor < target_n:
            # Між чанками: відміна посеред добудови нічого не псує — тимчасові
            # файли прибере `finally`, а недобудований трек і так нікому не потрібен.
            check_cancel()
            if i > 3 * n_est + 5:
                raise RuntimeError(f"забагато чанків ({i}) — прогрес надто малий, перевір prompt")
            n_ctx = min(cursor, int(round(ctx_sec * SR)))
            ctx = buf[..., cursor - n_ctx:cursor].clone()
            ctx_dur = n_ctx / SR
            ctx_rms = _rms(ctx[..., -SR:] if n_ctx > SR else ctx)
            tmp_wav = tmp_dir / f"ctx_{i:03d}.wav"
            save_audio(ctx, tmp_wav, SR, format="wav32")

            pos = cursor / SR
            is_outro = pos >= target_sec - outro_sec
            cap = outro_prompt if is_outro else body_prompt
            chunk_lyrics = "[Outro]" if (is_outro and not instrumental) else lyrics

            win, best = None, None
            for attempt in range(3):
                s = seed + i + 1000 * attempt
                params = GenerationParams(
                    task_type="repaint",
                    # ⚠️ дефолтна instruction — для text2music; для repaint її треба ставити руками
                    instruction=TASK_INSTRUCTIONS["repaint"],
                    src_audio=str(tmp_wav),
                    reference_audio=str(src) if use_timbre_ref else None,
                    repainting_start=ctx_dur,
                    repainting_end=ctx_dur + step_sec,   # > довжини src → добивається тишею
                    repaint_mode="conservative",         # контекст пришпилений на всіх кроках
                    repaint_strength=1.0,
                    chunk_mask_mode="auto",
                    enable_normalization=False,          # одна нормалізація в кінці, не почанково
                    fade_in_duration=0.0, fade_out_duration=0.0,
                    thinking=False,                      # repaint і так не запускає LM
                    caption=cap,
                    lyrics=chunk_lyrics,
                    instrumental=instrumental,
                    bpm=bpm,
                    keyscale=keyscale,
                    timesignature=timesignature,
                    vocal_language=vocal_language,
                    inference_steps=steps,
                    shift=shift,
                    seed=s,
                )
                cfg = GenerationConfig(batch_size=1, audio_format="wav",
                                       use_random_seed=False, seeds=[s])
                res = generate_music(eng.dit, eng.llm, params, cfg, save_dir=None)
                if not res.success:
                    raise RuntimeError(res.error or res.status_message)
                w = res.audios[0]["tensor"].detach().to(torch.float32).cpu()
                del res

                if w.shape[-1] - n_ctx < 0.5 * SR:
                    raise RuntimeError(
                        f"чанк {i}: повернуто {w.shape[-1] / SR:.2f} с при контексті "
                        f"{ctx_dur:.2f} с — прогресу немає")
                # оцінюємо лише ту частину нового аудіо, яка реально лишиться після
                # відкату хвоста — інакше хвостове затухання рахується двічі
                new = w[..., n_ctx:]
                kept = _trim_tail_silence(new, ref) if trim_silence else new.shape[-1]
                head = new[..., :kept] if kept else new[..., :1]
                gap = _longest_silence(head, ref) if kept else 99.0
                bad = (not kept) or _rms(head) < 0.25 * ref
                # Фіналу дозволено бути тихим, але діру посеред нього — ні.
                score = gap + (99.0 if (bad and not is_outro) else 0.0)
                if best is None or score < best[0]:
                    best = (score, w, gap)
                if gap <= max_silence_sec and (is_outro or not bad):
                    win = w
                    break
                log(f"чанк {i}: {'майже тиша' if bad else f'пауза {gap:.1f} с'} "
                    f"→ ретрай seed+{1000 * (attempt + 1)}", level="warn")
            if win is None:
                # Три спроби поспіль дали тишу — не вклеюємо її. Раніше курсор
                # усе одно посувався на третину чанка, і в треку лишалась діра на
                # десять секунд: рівно те, що чути як «обірвалось».
                #
                # Просто пробуємо ще раз із того самого місця: seed іде від номера
                # чанка, тож наступний захід буде іншим. Але не безкінечно — на
                # третьому застряганні беремо найкращу спробу, бо зупинити
                # двадцятихвилинну добудову посеред роботи ще гірше.
                if stalled < 2 and not is_outro:
                    stalled += 1
                    log(f"чанк {i}: 3 спроби дали тишу — не вклеюю, заходжу з того "
                        f"самого місця ({stalled}/2)", level="warn")
                    i += 1
                    del ctx
                    try:
                        tmp_wav.unlink()
                    except OSError:
                        pass
                    gc.collect()
                    continue
                win = best[1]
                log(f"чанк {i}: 3 спроби не дали чистого шматка, беру найкращу "
                    f"(пауза {best[2]:.1f} с)", level="warn")
            stalled = 0

            # Вирівнювання рівня. Міряємо середнє по всьому новому шматку, а не по стику:
            # інакше рівень стику збігається, а сам чанк усе одно повзе вгору.
            # Якір — середнє геометричне локального рівня і рівня затравки, щоб дрейф
            # не накопичувався від чанка до чанка.
            d = 0.0
            if level_match and not is_outro:
                seg = win[..., n_ctx:]
                anchor = math.sqrt(ctx_rms * ref) if ctx_rms >= 0.25 * ref else ref
                ratio = anchor / max(_rms(seg), 1e-9)
                d = _db(ratio)
                # тиснути гучне можна сміливо (−6 дБ), піднімати тихе — обережно (+3 дБ),
                # бо разом із сигналом підіймається й шум генерації
                g = min(max(ratio, 10 ** (-6 / 20)), 10 ** (3 / 20))
                if abs(_db(g)) > 1.0:
                    m = win.shape[-1] - n_ctx
                    r = min(int(0.5 * SR), m)
                    gain = torch.full((m,), float(g))
                    gain[:r] = torch.linspace(1.0, float(g), r)
                    win[..., n_ctx:] = win[..., n_ctx:] * gain

            # заміна хвоста: сплайс уже повернув наш контекст + рампу + нове аудіо
            start = cursor - n_ctx
            end = min(start + win.shape[-1], buf.shape[-1])
            buf[..., start:end] = win[..., :end - start]
            cursor = end
            # якщо чанк стих під кінець — відкотитись, щоб наступний контекст не був тишею;
            # але лишити хоча б третину нового аудіо, інакше прогрес зупиниться
            if trim_silence and not is_outro:
                keep_min = n_ctx + int(0.34 * (end - start - n_ctx))
                cursor = min(cursor, start + max(
                    keep_min, _trim_tail_silence(win[..., :end - start], ref)))

            i += 1
            elapsed = time.time() - t0
            emit(
                "progress",
                stage="extend",
                done=i,
                total=max(n_est, i),
                eta_sec=round(elapsed / i * max(0, n_est - i)),
                message=f"{start / SR:.0f}→{cursor / SR:.0f} с, Δrms {d:+.1f} дБ",
            )
            del win, ctx
            try:
                tmp_wav.unlink()
            except OSError:
                pass
            gc.collect()
            if i % 5 == 0 and torch.cuda.is_available():
                torch.cuda.empty_cache()
    except KeyboardInterrupt:
        interrupted = True
        log(f"перервано на {cursor / SR:.1f} с — зберігаю те, що встигло", level="warn")
    finally:
        if not keep_temp:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    out = buf[..., :min(cursor, target_n)].clone()
    del buf
    gc.collect()
    out = normalize_audio(out, -1.0)
    if fade_out_sec > 0:
        out = apply_fade(out, int(0.02 * SR), int(round(fade_out_sec * SR)))

    fmt = audio_format or eng.output_format
    ext = "wav" if fmt == "wav32" else fmt
    name = out_name or f"{src.stem}_ext{int(round(out.shape[-1] / SR))}s"
    path = save_audio(out, OUTPUT_DIR / f"{name}.{ext}", SR, format=fmt)

    info = {"path": str(path), "duration": out.shape[-1] / SR, "chunks": i, "seed": seed,
            "caption": prompt, "lyrics": lyrics, "instrumental": instrumental, "bpm": bpm,
            "keyscale": keyscale, "timesignature": timesignature,
            "vocal_language": vocal_language, "elapsed": time.time() - t0,
            "interrupted": interrupted}
    register_meta(path, info)
    return info


def probe_duration(path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def finish_track(eng, path, fade_out_sec: float) -> float:
    """Кінець треку: без хвостової тиші й зі згасанням.

    `extend_to` кладе згасання сам, а одному проходу воно теж потрібне: модель
    складає п'єсу рівно на замовлену довжину й інколи обриває звук на півслові,
    добиваючи решту тишею. Під відео це чути як «обірвалось» — те саме, чого ми
    уникаємо на шві, тільки в кінці.
    """
    wav = eng.dit.process_src_audio(str(path))
    if wav is None:
        return probe_duration(path)

    ref = _ref_rms(wav)
    # Тут ріжемо саме тишу, а не фінал: якщо модель згасання зробила, воно
    # музика й лишається.
    keep = _trim_tail_silence(wav, ref, thresh_db=-30.0)
    if keep < 0.5 * SR:
        return probe_duration(path)

    cut = (wav.shape[-1] - keep) / SR
    wav = wav[..., :keep]
    fade = min(float(fade_out_sec), 0.25 * keep / SR)
    if fade > 0:
        wav = apply_fade(wav, int(0.02 * SR), int(round(fade * SR)))
    save_audio(wav, Path(path), SR, format="wav32")

    if cut > 0.25 or fade > 0:
        log(f"кінець: зрізано {cut:.1f} с тиші, згасання {fade:.1f} с")
    return wav.shape[-1] / SR
