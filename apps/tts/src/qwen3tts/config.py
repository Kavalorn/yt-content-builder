"""Конфіг: єдине місце, де щось міняється під себе.

Числа не вигадані — це заміри на реальних прогонах, пояснення поруч із полем.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field, fields
from pathlib import Path

import torch


@dataclass
class Config:
    """Голос + проєкт + усі параметри генерації, QC і зведення.

    Структура на диску:
        output/voices/<voice_name>/anchor.wav|anchor.json   ← ГОЛОС (один раз)
        output/projects/<project_name>/chunks/*.wav|*.json  ← фрагменти
        output/projects/<project_name>/final/*.wav|mp3|csv  ← фінал
    """
    project_root: Path
    voice_name: str = "Julia_teacher"     # голос: створив один раз — використовуй завжди
    project_name: str = "ep01"            # окреме відео/епізод

    # ── модель ─────────────────────────────────────────────────────────────────
    model: str = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"   # Base = voice clone (ICL)
    device: str = "cuda:0"
    dtype: torch.dtype = torch.bfloat16
    attn_impl: str = "sdpa"     # flash-attention 2 не дає нічого: заміряно RTF 4.17x
                                # (sdpa) проти 4.14x (FA2) — аудіо-токени йдуть по
                                # одному, увага там не вузьке місце

    # ── профіль голосу ─────────────────────────────────────────────────────────
    language: str = "English"   # english, chinese, japanese, korean, german, french,
                                # russian, portuguese, spanish, italian
    seed: int = 20260804        # базовий seed; seed чанка = seed + id*17
    # сем­плювання нижче за дефолт (0.9/50/1.0) → стабільніший тембр і подача
    temperature: float = 0.70
    top_k: int = 30
    top_p: float = 0.90
    repetition_penalty: float = 1.05
    subtalker_temperature: float = 0.70
    subtalker_top_k: int = 30
    subtalker_top_p: float = 0.90
    non_streaming_mode: bool = False

    # ── пост-обробка чанка ─────────────────────────────────────────────────────
    # Гучність за LUFS, а не RMS: при однаковому RMS -20 dBFS розкид гучності на слух
    # був 2.13 LU (K-weighting підкреслює 2-4 кГц), після переходу на LUFS — 0.00 LU.
    # -23 LUFS лишає запас під крест-фактор голосу (17-21 dB), тому на чанках лімітер
    # не вмикається і вирівнювання — чистий gain.
    chunk_lufs: float = -23.0
    chunk_tp_dbtp: float = -1.0     # стеля-страховка, у нормі не задіяна
    trim_top_db: float = 38.0       # поріг обрізки тишини по краях
    edge_fade_ms: int = 8

    # ── нарізка тексту ─────────────────────────────────────────────────────────
    # Темп цього голосу, заміряно на 60 чанках (858 c аудіо / 15017 символів).
    # Планування: 1 хвилина ≈ 1050 символів.
    chars_per_sec: float = 17.5
    # Розмір чанка — у СЕКУНДАХ: справжні межі саме там. Бюджет моделі 8192 токени
    # @ 12.5 Гц = 10:55 за прохід, але подача розсипається після ~4 хв.
    #
    # Чому чанки ДОВГІ. Тембр між чанками не пливе (similarity 0.9915-0.9962 на 60
    # чанках, без тренду). Ламається подача на СТИКАХ: на 20-секундних чанках розкид
    # темпу 14.9-20.8 симв/с (±15%) і 4.8 dB по true peak — саме це чується як «інший
    # голос». На чанках по 2-2.5 хв стиків на 15 хвилин 6 замість 59.
    target_chunk_sec: float = 150.0
    max_chunk_sec: float = 180.0
    min_chunk_sec: float = 45.0     # коротший «хвіст» секції зливаємо з попереднім
    hard_split_chars: int = 600     # одне речення довше за це — ріжемо по комах
    # Окремий рядок у сценарії: тут стик ОБОВ'ЯЗКОВО. Не «---»: три риски — це
    # звичайна горизонтальна лінія в markdown, і в тексті від моделі вони
    # заводились самі собою, ріжучи зайвий чанк там, де ніякої межі не малось на
    # увазі. «<--->» у прозі не трапляється.
    split_marker: str = "<--->"

    # ── контроль якості ────────────────────────────────────────────────────────
    # Чанк зберігається завжди; проблеми видно в таблиці й у підсумку черги.
    # Переробити вручну: studio.regen(номер) — інший seed на той самий текст.
    sim_threshold: float = 0.86     # мін. cosine-similarity speaker-embedding з anchor
    dur_ratio_min: float = 0.55     # фактична / очікувана тривалість (короткі чанки)
    dur_ratio_max: float = 1.90
    # Для довгого чанка похибка темпу усереднюється по багатьох реченнях → межі вужчі.
    long_chunk_sec: float = 60.0
    long_dur_ratio_min: float = 0.85
    long_dur_ratio_max: float = 1.10
    max_inner_silence: float = 2.5  # с — довша пауза всередині чанка = дефект
    clip_ratio_max: float = 0.001   # частка семплів на межі |x| >= 0.999
    # Висота голосу відносно anchor. Окремий поріг, бо speaker-embedding до неї сліпий:
    # заміряно ланцюжок чанків, де similarity лишалась 0.91-0.99 (тобто «норма»), а голос
    # їхав з 115 на 78 Гц — це 6.7 півтона, на слух зовсім інша людина. Ще й корисний
    # побічний ефект: чанк з таким дефектом більше не віддає прозодію наступному
    # (див. _context_for), тому дрейф не накопичується далі по ланцюжку.
    max_pitch_drift_st: float = 1.5

    # ── rolling context: прозодія з хвоста попереднього чанка ──────────────────
    # Ідея була така: чанк — окремий виклик моделі, тому починається «з нуля», зі своїм
    # онсетом і своїм падінням інтонації в кінці. Лікування — гібридний ICL-prompt:
    # тембр з anchor (ref_spk_embedding), прозодія з ХВОСТА попереднього чанка
    # (ref_code + ref_text), щоб модель продовжувала фразу, а не починала нову.
    #
    # ВИМКНЕНО за замовчуванням. Хвіст фрази — найнижча й найтихіша точка вислову, і
    # модель сумлінно продовжує саме її. Ланцюжок 4←3←5←6←7 заміряно: тон -2.8 → -7.3
    # півтона, similarity 0.954 → 0.906, темп +17%. Кожен чанк успадковує занижений
    # тон попереднього й додає свій — помилка накопичується, а не гаситься. З чистим
    # anchor на кожному чанку той самий текст тримається в межах ±1.2 півтона.
    # Стик без rolling context тримається на паузі за пунктуацією й однаковій гучності
    # чанків (вирівнювання країв, shape_seams, вимкнене 2026-10-30 — див. нижче).
    rolling_context: bool = False
    context_tail_sec: float = 12.0  # цільова довжина хвоста (anchor ~11.6 c — та сама зона)
    context_min_sec: float = 4.0    # коротший хвіст не інформативний → відкат на anchor
    context_max_sec: float = 20.0   # довший теж: виходимо за зону тренування
    context_top_db: float = 38.0    # поріг пошуку паузи для точки розрізу
    # ref_text мусить ТОЧНО відповідати ref_audio, інакше ICL псується. Точку розрізу
    # перевіряємо по тривалості: хвіст ~12 c вирівнявся у 100% з 60 випадків.
    context_align_tol: float = 0.25
    # Референс = anchor + хвіст, а не лише хвіст. Хвіст — це затухання в кінці фрази
    # (тихо, низько, поганий SNR), і модель сумлінно його продовжує: на чистому хвості
    # чанк вийшов на 3.3 півтона нижчим, 5 dB глухішим і 6 dB шумнішим.
    context_with_anchor: bool = True
    context_join_sec: float = 0.25  # пауза між anchor і хвостом у склеєному референсі

    # ── вирівнювання країв («крик» на переходах) ───────────────────────────────
    # Заміряно на 318 внутрішніх межах речень (те, що модель робить сама):
    #   межа речення  : кінець -5.07 LU | початок +2.43 LU | перепад +7.49 LU
    #   стик чанків   : кінець -9.44 LU | початок +4.91 LU | перепад +14.03 LU
    # Ціль — привести краї чанка до перших чисел.
    #
    # ВИМКНЕНО 2026-10-30 на прохання: на слух «різко затухає останнє слово чанка».
    # Хвіст тягнеться до -5.07 LU, хоч би яким було останнє речення, тож коротке
    # наголошене («Now, the claim.») притискалось до 6.3 дБ за пів секунди (на 300 стиках
    # виданих відео: ≥4 дБ — 7%, ≥2 дБ — 27%); початок на більшості стиків упирався в
    # +8 дБ. Чанки тепер по 2-2.5 хв, стиків на відео кілька, і кожен лишається
    # вирівняним за гучністю цілком (chunk_lufs) — лише краї окремо не підганяються.
    shape_seams: bool = False
    seam_pre_lu: float = -5.07      # рівень КІНЦЯ чанка відносно його середньої гучності
    seam_post_lu: float = 2.43      # рівень ПОЧАТКУ чанка
    seam_win: float = 0.5           # вікно, яке приводимо до цілі
    seam_taper: float = 0.7         # плавний вихід корекції у 0 углиб чанка
    seam_max_db: float = 8.0        # ліміт корекції

    # ── склейка ────────────────────────────────────────────────────────────────
    pause_sentence: float = 0.35    # с, між чанками, що закінчуються . ! ?
    pause_clause: float = 0.18      # с, якщо чанк закінчився комою/двокрапкою
    pause_paragraph: float = 0.75   # с, після абзацу
    pause_rolling: float = 0.30     # с, на стику, де наступний чанк — продовження цього
    # Склейка нічого не обробляє: рівень фіналу = рівень чанків (chunk_lufs). Хочеш
    # -14 LUFS під YouTube — роби це в монтажці, разом з музикою й іншими доріжками.
    mp3_bitrate: str = "192k"
    preview_bitrate: str = "64k"    # бітрейт вбудованих прев'ю в таблицях

    # ── пауза після крапки (pauses.py) ─────────────────────────────────────────
    # Паузу між реченнями всередині чанка робить сама модель, і зрідка вона крапку
    # «проскакує»: читає наступне речення без зупинки. Заміряно на 55 виданих відео:
    # медіана паузи між реченнями 0.56 c, а 183 з 5910 меж (3.1%, 3-5 на відео) мають
    # меншу за 120 мс — тобто її немає. Найчастіше перед коротким реченням чи після
    # числа: «…until June. ‖ Four months.». Перегенерація цього не лікує (інший seed —
    # інше місце), тож після генерації межі знаходяться вирівнюванням слів, і туди
    # вставляється тиша.
    #
    # Поріг 0.12 с ловив лише паузу, якої немає зовсім. Після нього в yt-video-69
    # лишилось 6 зі 123 меж із паузою 0.12-0.20 с («In all of it. ‖ It isn't zero.»)
    # — на слух це пауза коми, і людина так само чула «проскочив крапку». Межі
    # коротші за 0.25 с — це 7.5% усіх (заміряно на 55 відео: <0.12 — 3.1%,
    # <0.20 — 6.3%, <0.30 — 8.6%).
    fix_runons: bool = True
    runon_gap: float = 0.25         # с — коротша пауза між реченнями = крапку проскочено
    runon_pause: float = 0.40       # с — якою пауза стає після вставки
    runon_min_score: float = 0.40   # впевненість вирівнювання слів по обидва боки межі

    # ── приглушення пауз (duck.py) ─────────────────────────────────────────────
    # У паузах модель відтворює фон якоря — дихання, звуки рота, кімнату, — і це чути
    # як шорох між словами. Паузи стають тихішими на duck_db; не в нуль: повна тиша
    # звучала «вакуумом». Порівнювали 2026-10-30 на Daniil_HQ_v3_bright: нуль відкинуто,
    # −15 і −30 дБ — обидва добре, взято −30. 0 — вимкнено.
    duck_db: float = 30.0
    duck_min_gap: float = 0.15      # с — коротша пауза є стиком слів, її не чіпаємо
    duck_keep_after: float = 0.05   # с після слова — хвіст приголосної
    duck_keep_before: float = 0.04  # с перед словом — змичка й придих
    duck_fade: float = 0.03         # с — плавний перехід, без «клацання» на краях

    # ── часові мітки слів (timing.py) ──────────────────────────────────────────
    # Та сама CTC-модель, яку WhisperX бере для англійської. Розпізнавання не потрібне:
    # текст відомий, потрібне лише вирівнювання.
    align_model: str = "WAV2VEC2_ASR_BASE_960H"
    align_window_sec: float = 20.0  # вікно енкодера: увага квадратична, чанк цілком
    align_overlap_sec: float = 2.0  # не влазить; по пів перекриття з країв відкидаємо
    toon_decimals: int = 2          # 10 мс — дрібніше за крок моделі (20 мс)

    # прогноз часу: заміряно на послідовних довгих чанках (ep03) — 0.073 c на символ
    gen_sec_per_char: float = 0.073

    pronunciation: dict = field(default_factory=dict)   # доповнення до PRONUNCIATION

    def __post_init__(self):
        self.project_root = Path(self.project_root)

    # ── шляхи ──────────────────────────────────────────────────────────────────
    @property
    def voice_dir(self) -> Path:
        return self.project_root / "output" / "voices" / self.voice_name

    @property
    def anchor_wav(self) -> Path:
        return self.voice_dir / "anchor.wav"

    @property
    def anchor_json(self) -> Path:
        return self.voice_dir / "anchor.json"

    @property
    def proj_dir(self) -> Path:
        return self.project_root / "output" / "projects" / self.project_name

    @property
    def chunk_dir(self) -> Path:
        return self.proj_dir / "chunks"

    @property
    def preview_dir(self) -> Path:
        return self.chunk_dir / "_preview"

    @property
    def final_dir(self) -> Path:
        return self.proj_dir / "final"

    @property
    def script_txt(self) -> Path:
        return self.proj_dir / "script.txt"

    @property
    def manifest(self) -> Path:
        return self.proj_dir / "manifest.json"

    def chunk_paths(self, cid: int) -> tuple:
        return (self.chunk_dir / f"chunk_{cid:04d}.wav",
                self.chunk_dir / f"chunk_{cid:04d}.json")

    def ensure_dirs(self) -> "Config":
        for d in (self.voice_dir, self.chunk_dir, self.preview_dir, self.final_dir):
            d.mkdir(parents=True, exist_ok=True)
        return self

    # ── похідні межі нарізки (символи) ─────────────────────────────────────────
    @property
    def target_chunk_chars(self) -> int:
        return int(self.target_chunk_sec * self.chars_per_sec)

    @property
    def max_chunk_chars(self) -> int:
        return int(self.max_chunk_sec * self.chars_per_sec)

    @property
    def min_chunk_chars(self) -> int:
        return int(self.min_chunk_sec * self.chars_per_sec)

    def as_dict(self) -> dict:
        """JSON-придатний знімок конфігу — пишеться в manifest.json."""
        out = {}
        for f in fields(self):
            v = getattr(self, f.name)
            out[f.name] = str(v) if isinstance(v, (Path, torch.dtype)) else v
        return json.loads(json.dumps(out, default=str))
