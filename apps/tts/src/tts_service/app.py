"""Сервіс озвучки: пакет `qwen3tts` за HTTP.

Колишній `qwen3-tts/tts_run.py`, лише без argparse: модель живе в процесі між
викликами, а аргументи приходять JSON-тілом. Послідовність та сама, що в
ноутбуці `qwen3-tts-clean.ipynb`: plan → generate → assemble → word_times.

Дві речі, яких у пакеті немає і які додано саме тут:

**Відновлення.** Озвучка 20-хвилинного відео — це ~80 хвилин GPU (заміряно: RTF 4.0).
Падіння на девʼятому чанку не має коштувати вісім попередніх, тому цикл генерації
власний: готові чанки читаються з диска й пропускаються. Через це замість
`Studio.generate()` викликається `Studio._make()` — публічний `generate` вміє лише
«усе за один прохід», а на зрізаному списку неправильно виставив би head/tail
першому чанку і зіпсував шов.

**Вибіркові ретраї.** `Studio.qc` лише позначає проблеми, перегенерацію пакет не
робить. Регенерувати все підряд — марно: у виданого `yt-video-3` пʼять чанків із
дванадцяти мали `problems` (переважно `pitch(-1.5st)` рівно на порозі), і відео
вийшло з ними. Тому ретраї тільки на тому, що чути: зрив голосу, довга тиша,
кліпінг, груба розбіжність тривалості.

**Перегенерація названих чанків** (`regen`). Людина послухала озвучку й чує
брак там, де QC мовчить. Названі чанки йдуть новим дублем (інший seed), решта
береться з диска як є — і склейка з таймінгами слів перераховуються наново.
"""
from __future__ import annotations

import random
import shutil
import time
from pathlib import Path

from pyservice import Service, check_cancel, emit, log


def _load():
    import qwen3tts as q

    cfg = q.Config(project_root=svc.data)
    log(f"завантажую модель {cfg.model}")
    return q.load_model(cfg, verbose=True)


svc = Service("tts", load=_load)


@svc.setup
def _seed_voices(_args) -> None:
    """Еталони голосу лежать у git; у data їх кладемо лише тоді, коли там порожньо.

    Сирий запис (`records/`) потрібен, щоб створити anchor, а готовий anchor — щоб
    не створювати його наново: це детермінований, але все одно прохід моделі.
    """
    bundled = Path(__file__).resolve().parents[2] / "voices"
    pairs = [
        (bundled / "records", svc.data / "records"),
        (bundled / "anchors", svc.data / "output" / "voices"),
    ]
    for src_root, dst_root in pairs:
        if not src_root.exists():
            continue
        for voice in src_root.iterdir():
            dst = dst_root / voice.name
            if voice.is_dir() and not dst.exists():
                shutil.copytree(voice, dst)
                log(f"голос {voice.name}: скопійовано в {dst}")


# ── класифікація проблем QC ─────────────────────────────────────────────────

#: Проблеми, які справді чути у фіналі. `pitch` навмисно не тут: поріг 1.5 півтона
#: спрацьовує на нормальному аудіо, а кожен зайвий ретрай — це ще один прохід
#: моделі по всьому чанку (кілька хвилин GPU).
HARD_KINDS = ("voice_drift", "silence", "clipping")

#: Наскільки тривалість може розійтися з очікуваною, перш ніж це стане ретраєм.
DUR_TOLERANCE = 0.25

#: Секунд генерації на символ. `cfg.gen_sec_per_char` = 0.073 занижує втричі:
#: заміряно на виданому yt-video-3 — 16328 символів пішли 3798 с (RTF 4.04).
#: Оркестратор показує цей ETA користувачеві, тож брехати тут дорого.
MEASURED_GEN_SEC_PER_CHAR = 0.233


def parse_problem(problem: str) -> tuple[str, float | None]:
    """`too_long(1.28)` → `("too_long", 1.28)`; `silence(11.3s)` → `("silence", 11.3)`."""
    kind, _, rest = problem.partition("(")
    value = None
    if rest:
        try:
            value = float(rest.rstrip(")").rstrip("s").lstrip("+"))
        except ValueError:
            value = None
    return kind, value


def hard_problems(problems: list[str]) -> list[str]:
    hard = []
    for p in problems or []:
        kind, value = parse_problem(p)
        if kind in HARD_KINDS:
            hard.append(p)
        elif kind in ("too_short", "too_long"):
            if value is None or abs(value - 1.0) > DUR_TOLERANCE:
                hard.append(p)
    return hard


# ── допоміжне ───────────────────────────────────────────────────────────────

def read_script(path: Path) -> str:
    """utf-8-sig: сценарій з відео-аппи цілком може приїхати з BOM."""
    return path.read_text(encoding="utf-8-sig")


def default_anchor_source(cfg) -> Path | None:
    """Сирий запис голосу — потрібен лише коли anchor ще не створений."""
    candidate = svc.data / "records" / cfg.voice_name / f"{cfg.voice_name}.wav"
    return candidate if candidate.exists() else None


def chunk_summary(meta: dict) -> dict:
    return {
        "id": meta["id"],
        "chars": meta["chars"],
        "duration": meta.get("duration"),
        "similarity": meta.get("similarity"),
        "pitch_st": meta.get("pitch_st"),
        "ratio": meta.get("ratio"),
        "problems": meta.get("problems", []),
    }


def make_config(body: dict):
    import qwen3tts as q

    cfg = q.Config(
        project_root=svc.data,
        voice_name=body.get("voice") or "daniil",
        project_name=body["project"],
    )
    if body.get("seed") is not None:
        cfg.seed = int(body["seed"])
    return cfg


def load_script(cfg, body: dict) -> str:
    if body.get("script"):
        return read_script(Path(body["script"]))
    if cfg.script_txt.exists():
        return cfg.script_txt.read_text(encoding="utf-8")
    raise ValueError("не задано script і немає збереженого script.txt")


# ── кроки ───────────────────────────────────────────────────────────────────

def do_plan(q, cfg, script: str, save: bool):
    chunks = q.plan(cfg, script, save=save)
    est = q.estimate(cfg, chunks)
    est["gen_sec_measured"] = est["chars"] * MEASURED_GEN_SEC_PER_CHAR
    emit(
        "progress",
        stage="plan",
        done=0,
        total=len(chunks),
        eta_sec=round(est["gen_sec_measured"]),
        message=f"{len(chunks)} чанків, {est['chars']} символів, ~{est['total'] / 60:.1f} хв аудіо",
    )
    return chunks, est


def kept_chunk(cfg, chunk, resume: bool, regen: set[int]) -> dict | None:
    """Готовий чанк із диска — або `None`, якщо його треба генерувати.

    Чанк з іншим текстом не готовий, хоч файл і лежить: сценарій переписали
    після озвучки, а номери чанків лишились ті самі.

    `regen` — вибіркова перегенерація: названі чанки йдуть наново, а решту
    беремо як є, навіть із проблемами QC. Людина їх слухала й лишила.
    """
    from qwen3tts import store

    if chunk.id in regen or not (resume or regen):
        return None
    existing = store.read_meta(cfg, chunk.id)
    if existing is None or existing.get("text") != chunk.text:
        return None
    if not regen and hard_problems(existing.get("problems", [])):
        return None
    return existing


def make_take(studio, chunk, *, head: bool, tail: bool, prev: dict | None, named: bool,
              retries: int, label: str) -> dict:
    """Один прохід моделі по чанку — із ретраями, поки є те, що чути."""
    # Той самий seed дав би байт у байт той самий дубль — для названого чанка потрібен інший.
    shift = random.randint(1, 10**6) if named else 0
    if shift:
        log(f"чанк #{chunk.id:04d}: {label} (seed_shift={shift})")
    meta = studio._make(chunk, head=head, tail=tail, prev_meta=prev, seed_shift=shift)

    attempt = 0
    while attempt < retries and hard_problems(meta.get("problems", [])):
        check_cancel()
        attempt += 1
        shift = random.randint(1, 10**6)
        log(
            f"чанк #{chunk.id:04d}: {', '.join(hard_problems(meta['problems']))}"
            f" → спроба {attempt}/{retries} (seed_shift={shift})",
            level="warn",
        )
        meta = studio._make(chunk, head=head, tail=tail, prev_meta=prev, seed_shift=shift)
    return meta


def generate_chunks(q, studio, cfg, chunks, retries: int, kept: dict,
                    regen: set[int] = frozenset(), takes: int = 1) -> list[dict]:
    """Власний цикл: пропускає готове, перезапускає тільки зіпсоване (або назване в `regen`).

    `takes` — скільки дублів кожного названого чанка: усі лягають у `takes/`, у
    склейку йде перший, а людина потім обирає інший (`choose`). `studio` буває
    `None`, коли генерувати нічого: тоді й модель не піднімається.
    """
    from qwen3tts import store

    from . import takes as takes_mod

    def count(c) -> int:
        """Скільки дублів цього чанка генерувати."""
        return takes if c.id in regen else 1

    # ETA — лише за тим, що справді генерується: готові чанки пролітають за
    # мить, і рахунок «за пройденими символами» обіцяв би нуль секунд.
    todo_chars = sum(c.chars * count(c) for c in chunks if kept[c.id] is None)
    metas: list[dict] = []
    prev: dict | None = None
    made_chars = 0
    started = time.perf_counter()

    kept_n = sum(1 for m in kept.values() if m is not None)
    if regen or kept_n:
        named = ", ".join(f"#{i}" for i in sorted(regen))
        emit(
            "progress",
            stage="tts",
            done=0,
            total=len(chunks),
            eta_sec=round(todo_chars * MEASURED_GEN_SEC_PER_CHAR),
            message=(f"перегенерую {'чанк' if len(regen) == 1 else 'чанки'} {named}"
                     + (f" — по {takes} дублі" if takes > 1 else "") if regen
                     else f"з диска {kept_n} з {len(chunks)} чанків"),
        )

    for index, chunk in enumerate(chunks):
        # Між чанками — єдине місце, де зупинка нічого не ламає: готові чанки
        # лежать на диску й підхопляться наступним прогоном.
        check_cancel()
        head = chunk.id != chunks[0].id
        tail = chunk.id != chunks[-1].id

        existing = kept[chunk.id]
        if existing is not None:
            # Темп QC міряється на власних чанках прогону; без цього виклику
            # відновлений прогін рахував би expected по anchor і сипав too_short.
            if studio is not None:
                studio._recalibrate(existing)
            meta = existing
            log(f"чанк #{chunk.id:04d} вже готовий — пропускаю", level="debug" if regen else "info")
        else:
            n = count(chunk)
            # Старі дублі — про інший звук: новий прогін чанка їх замінює.
            takes_mod.clear(cfg, chunk.id)
            for k in range(1, n + 1):
                check_cancel()
                meta = make_take(studio, chunk, head=head, tail=tail, prev=prev,
                                 named=chunk.id in regen, retries=retries,
                                 label=f"дубль {k} з {n}" if n > 1 else "новий дубль")
                if n > 1:
                    takes_mod.keep(cfg, chunk.id, k, meta)
            if n > 1:
                # У склейку — перший; інший людина обере, переслухавши всі.
                meta = takes_mod.choose(cfg, chunk.id, 1)

        metas.append(meta)
        prev = meta
        if existing is None:
            made_chars += chunk.chars * count(chunk)

        elapsed = time.perf_counter() - started
        left_chars = todo_chars - made_chars
        remaining = (
            elapsed / made_chars * left_chars if made_chars
            else left_chars * MEASURED_GEN_SEC_PER_CHAR
        )
        emit(
            "progress",
            stage="tts",
            done=index + 1,
            total=len(chunks),
            eta_sec=round(remaining),
            chunk=chunk_summary(meta),
            kept=existing is not None,
        )

    anchor = studio.anchor if studio is not None else (q.load_anchor(cfg) if cfg.anchor_json.exists() else None)
    store.save_manifest(cfg, chunks, anchor)
    return metas


def fix_pauses(q, cfg, chunks, metas) -> int:
    """Пауза після крапки там, де модель її проскочила (`qwen3tts.pauses`).

    До склейки: і фінал, і таймінги слів мають бачити вже виправлене аудіо.
    Чанк, перевірений за чинним правилом, вдруге не чіпається (`q.needs_check`);
    перевірений за старим — перевіряється ще раз.
    """
    if not cfg.fix_runons:
        return 0
    from . import takes as takes_mod

    todo = [(c, m) for c, m in zip(chunks, metas) if m is not None and q.needs_check(m)]
    # Дублі теж: обраний іде в склейку копією — хай приходить уже з паузами.
    extra = [
        (c, meta, (wav, js), k)
        for c in chunks
        for k, wav, js, meta in takes_mod.listed(cfg, c.id)
        if q.needs_check(meta)
    ]
    total = 0
    for i, (chunk, meta) in enumerate(todo):
        check_cancel()
        emit("progress", stage="pauses", done=i, total=len(todo) + len(extra), message="шукаю проскочені крапки")
        fixed = q.fix_chunk(cfg, chunk, meta)
        total += len(fixed)
        if fixed:
            log(f"чанк #{chunk.id:04d}: пауза після крапки ×{len(fixed)} — {_seams(fixed)}")
        if meta.get("runons_skipped"):
            log(f"чанк #{chunk.id:04d}: крапку проскочено, але слова злиті в один звук — "
                f"різати нема де, лишилось як є: {_seams(meta['runons_skipped'])}", level="warn")
    for i, (chunk, meta, paths, k) in enumerate(extra):
        check_cancel()
        emit("progress", stage="pauses", done=len(todo) + i, total=len(todo) + len(extra),
             message="шукаю проскочені крапки в дублях")
        fixed = q.fix_chunk(cfg, chunk, meta, paths=paths)
        if fixed:
            log(f"чанк #{chunk.id:04d}, дубль {k}: пауза після крапки ×{len(fixed)}", level="debug")
    if todo:
        log(f"паузи після крапок: вставлено {total} у {len(todo)} чанках")
    return total


def _seams(found: list[dict]) -> str:
    """Межі речень для журналу: кінець одного ‖ початок наступного."""
    return "; ".join(f"«…{f['before'][-32:]}» ‖ «{f['after'][:32]}…»" for f in found)


# ── операції ────────────────────────────────────────────────────────────────

@svc.op("plan")
def plan(body: dict) -> dict:
    """Лише розбити текст на чанки — без моделі, за секунди."""
    import qwen3tts as q

    cfg = make_config(body)
    chunks, est = do_plan(q, cfg, load_script(cfg, body), save=False)
    return {
        "project": body["project"],
        "chunks": [{"id": c.id, "chars": c.chars, "seed": c.seed} for c in chunks],
        "estimate": est,
    }


@svc.op("anchor")
def anchor(body: dict) -> dict:
    """Новий голос зі свого запису — той самий `create_anchor`, що й у ноутбуці.

    Модель тут не потрібна: обрізка тиші, гучність і нормалізація тексту — чистий
    DSP, тож ні ваг, ні відеокарти операція не чіпає. Наявний голос не
    перезаписується: задачі, озвучені ним, тримають чанки під старий anchor.
    """
    import qwen3tts as q

    cfg = q.Config(project_root=svc.data, voice_name=body["voice"])
    if cfg.anchor_json.exists():
        raise ValueError(f"голос «{cfg.voice_name}» уже є")
    source = Path(body["source"])
    made = q.create_anchor(cfg, source, body["text"], verbose=True,
                           source_meta={"kind": "upload", "path": str(source), "file": body.get("file")})
    return {
        "voice": cfg.voice_name,
        "path": str(cfg.anchor_wav),
        "duration": made.duration,
        "sec_per_char": made.sec_per_char,
    }


@svc.op("retext")
def retext(body: dict) -> dict:
    """Виправлений текст наявного голосу — запис лишається той самий.

    Як і `anchor`, без моделі й відеокарти. Готові чанки задач не чіпаються:
    `kept_chunk` звіряє їх із текстом сценарію, а не еталона.
    """
    import qwen3tts as q

    cfg = q.Config(project_root=svc.data, voice_name=body["voice"])
    if not cfg.anchor_json.exists():
        raise ValueError(f"немає голосу «{cfg.voice_name}»")
    made = q.retext_anchor(cfg, body["text"])
    return {"voice": cfg.voice_name, "text": made.ref_text, "sec_per_char": made.sec_per_char}


#: Тимчасовий проєкт пісочниці: чанки живуть тут, поки склеюються, і прибираються.
LAB_PREFIX = "_lab-"


@svc.op("speak")
def speak(body: dict) -> dict:
    """Пісочниця «Голос»: текст → запис голосом каналу тим самим шляхом, що й відео.

    План, чанки з QC і ретраями, паузи після крапок, склейка — але без таймінгів
    слів і без відновлення: це проба голосу, а не озвучка. Чанки лягають у
    тимчасовий проєкт `_lab-…`, у `out` — лише фінал, а проєкт прибирається.
    Модель лишається в памʼяті: наступний дубль зазвичай іде одразу за цим.
    """
    import qwen3tts as q
    import soundfile as sf

    # Операція в сервісі одна за раз, тож будь-який `_lab-…` на диску — залишок
    # прогону, який обірвали разом із процесом.
    projects = svc.data / "output" / "projects"
    for stale in projects.glob(f"{LAB_PREFIX}*"):
        shutil.rmtree(stale, ignore_errors=True)

    cfg = q.Config(project_root=svc.data, voice_name=body["voice"],
                   project_name=f"{LAB_PREFIX}{time.time_ns()}")
    if body.get("seed") is not None:
        cfg.seed = int(body["seed"])
    if not cfg.anchor_json.exists():
        raise ValueError(f"немає голосу «{cfg.voice_name}»")
    out = Path(body["out"])
    try:
        chunks, _ = do_plan(q, cfg, body["text"], save=False)
        studio = q.Studio(cfg, verbose=True, tts=svc.model())
        metas = generate_chunks(q, studio, cfg, chunks, int(body.get("retries", 2)),
                                {c.id: None for c in chunks})
        del studio

        check_cancel()
        fix_pauses(q, cfg, chunks, metas)
        check_cancel()
        emit("progress", stage="assemble", done=len(chunks), total=len(chunks), message="склеюю чанки")
        final = q.assemble(cfg, chunks, make_mp3=False)
        # Як у відео: межі слів — з вирівнювання, паузи між ними тихіші.
        words = q.word_times(cfg, chunks, save=False, sentences=False, verbose=False)["words"]
        ducked = q.duck_pauses(cfg, final, words)
        if ducked:
            log(f"паузи між словами тихіші на {cfg.duck_db:g} дБ: {ducked}")
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(final, out)
    finally:
        shutil.rmtree(cfg.proj_dir, ignore_errors=True)

    return {
        "path": str(out),
        "duration": round(sf.info(str(out)).duration, 2),
        "seed": cfg.seed,
        "chunks": [chunk_summary(m) for m in metas],
        "chunks_with_problems": [m["id"] for m in metas if m.get("problems")],
    }


@svc.op("synthesize")
def synthesize(body: dict) -> dict:
    import qwen3tts as q

    from . import takes as takes_mod

    cfg = make_config(body)
    retries = int(body.get("retries", 2))
    resume = not body.get("no_resume", False)
    regen = {int(i) for i in body.get("regen") or []}
    takes = max(1, min(int(body.get("takes") or 1), takes_mod.TAKES_MAX))
    # Обраний дубль: {чанк: номер дубля}.
    choose = {int(cid): int(k) for cid, k in (body.get("choose") or {}).items()}
    chunks, _ = do_plan(q, cfg, load_script(cfg, body), save=True)
    unknown = (regen | set(choose)) - {c.id for c in chunks}
    if unknown:
        raise ValueError(f"немає таких чанків у плані: {sorted(unknown)}")

    # Обраний дубль — на місце поточного чанка ДО перевірки готового: тоді він
    # просто «вже готовий», і склейка з таймінгами підхоплять саме його.
    for cid, k in sorted(choose.items()):
        takes_mod.choose(cfg, cid, k)
        log(f"чанк #{cid:04d}: обрано дубль {k}")

    kept = {c.id: kept_chunk(cfg, c, resume, regen) for c in chunks}
    # Генерувати нічого (обрали дубль, довставляють паузи) — модель не піднімаємо.
    studio = None
    if any(m is None for m in kept.values()):
        studio = q.Studio(cfg, verbose=True, tts=svc.model())
        anchor_source = body.get("anchor_source")
        if anchor_source is None and not cfg.anchor_json.exists():
            found = default_anchor_source(cfg)
            if found is None:
                raise ValueError(f"немає anchor для голосу «{cfg.voice_name}» і нічого в records/")
            anchor_source = str(found)
        studio.ensure_anchor(anchor_source)

    metas = generate_chunks(q, studio, cfg, chunks, retries, kept, regen, takes)

    # Модель більше не потрібна, а вирівнювач нижче сам вирішує cuda/cpu за вільною
    # VRAM: тримати 4 ГБ ваг заради нічого — значить зіпхнути wav2vec2 на CPU.
    # Наступна озвучка підніме її знову — для 1.7B це секунди, а не хвилини.
    if studio is not None:
        del studio
        svc.unload()

    check_cancel()
    runons = fix_pauses(q, cfg, chunks, metas)

    check_cancel()
    emit("progress", stage="assemble", done=0, total=2, message="склеюю чанки")
    final_wav = q.assemble(cfg, chunks)
    emit("artifact", key="wav", path=str(final_wav))

    mp3 = final_wav.with_suffix(".mp3")
    if mp3.exists():
        emit("artifact", key="mp3", path=str(mp3))
    timeline_csv = cfg.final_dir / "timeline.csv"
    if timeline_csv.exists():
        emit("artifact", key="timeline_csv", path=str(timeline_csv))

    check_cancel()
    emit("progress", stage="assemble", done=1, total=2, message="рахую тайминги слів")
    timing = q.word_times(cfg, chunks, sentences=not body.get("no_sentences", False), verbose=True)
    # Після таймінгів: довжина не міняється, мітки слів лишаються точними. Склейка
    # щоразу збирає фінал із чистих чанків, тож двічі паузи не приглушаться.
    ducked = q.duck_pauses(cfg, final_wav, timing["words"])
    if ducked:
        log(f"паузи між словами тихіші на {cfg.duck_db:g} дБ: {ducked}")
        if mp3.exists():
            from qwen3tts.audio import to_mp3

            to_mp3(final_wav, mp3, cfg.mp3_bitrate)
    toon = cfg.final_dir / f"{cfg.project_name}.toon"
    if toon.exists():
        emit("artifact", key="toon", path=str(toon))

    problems = [m["id"] for m in metas if m.get("problems")]
    return {
        "project": body["project"],
        "voice": cfg.voice_name,
        "wav": str(final_wav),
        "mp3": str(mp3) if mp3.exists() else None,
        "toon": str(toon) if toon.exists() else None,
        "timeline_csv": str(timeline_csv) if timeline_csv.exists() else None,
        "duration": timing.get("duration"),
        "sentences": len(timing.get("sentences") or []),
        "words": len(timing.get("words") or []),
        "chunks": [chunk_summary(m) for m in metas],
        "chunks_with_problems": problems,
        "runons_fixed": runons,
        # Чанки, у яких є з чого вибирати: усі дублі й котрий у склейці.
        "takes": takes_mod.summary(cfg, chunks),
    }
