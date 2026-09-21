import {
  All,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { AnyFilesInterceptor, FileInterceptor } from "@nestjs/platform-express";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import type { Request, Response } from "express";
import {
  EFFORT_LEVELS,
  GATED_STEPS,
  PROFILE_KEYS,
  PROFILE_TITLES,
  STEP_KEYS,
  STEP_TITLES,
  config,
  videoApp,
  type StepKey,
  type StepMode,
} from "../../../../platform/config";
import {
  addCost,
  addNote,
  clearProfile,
  createJob,
  deleteDraft,
  deleteJob,
  deleteNote,
  getDraft,
  getJob,
  getState,
  getStep,
  listDrafts,
  listEvents,
  listJobs,
  listProfiles,
  listSteps,
  patchJob,
  patchState,
  resetFrom,
  saveDraft,
  setProfile,
  setStepArtifacts,
  setStepInteracted,
  setStepMode,
  setStepStarted,
  setStepStatus,
  type JobNote,
  type JobState,
  type MusicMode,
  type ScriptMode,
  type ThumbMode,
} from "../../infrastructure/persistence/jobs.repository";
import { publish, publishStateChange, subscribe } from "../../application/journal";
import { callLog, clearLimit, getLive, MODELS, PRICED_AT } from "../../../assistant/public-api";
import { knownTracks, musicPool } from "../../../library/public-api";
import { bfile } from "../../../../platform/bunfile";
import { cancel, enqueue, inFlight, isRunning, stopStep } from "../../application/queue";
import { STOPPED_BY_HAND } from "../../application/pipeline/run";
import { ensureSlug } from "../../application/naming";
import { installCustomThumb, promotePick, thumbPaths } from "../../application/pipeline/thumb";
import {
  cardOf,
  cardPatch,
  cardProblems,
  sanitizeCard,
  sourcesOf,
  suggestCard,
} from "../../../publishing/public-api";
import { planPurge, purgeJob } from "../../application/purge";
import { parseRefs } from "../../domain/refs";
import { syncPublishedQuietly } from "../../../publishing/public-api";
import { rescheduleVideo, youtubeStatus } from "../../../publishing/public-api";
import { bwrite } from "../../../../platform/bunfile";
import { bad } from "../../../../platform/http/errors";
import { NOTE_SHOTS_MAX, draftLabels, jobPayload, jobSummary, sanitizeProfiles } from "./shared";
import { IMAGE_EXTS, IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import { qs, upload } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Те, що віддається після будь-якої дії над задачею. */
function payloadOf(jobId: string) {
  return jobPayload(jobId);
}

@Controller("api")
export class JobsController {
  /*
   * Незакінчені форми нового відео.
   *
   * Вміст чернетки сервер не розбирає: що в тій формі — знає форма. Виняток —
   * підпис у списку: рядок дат, у якому не видно, котра чернетка про що, не
   * вартий того, щоб його зберігати.
   */
  @Get("drafts")
  drafts() {
    return listDrafts();
  }

  @Post("drafts")
  @HttpCode(200)
  saveDraft(@Body() body: { id?: string | null; body?: unknown }) {
    if (!body?.body || typeof body.body !== "object" || Array.isArray(body.body)) {
      throw bad("чернетка має бути об'єктом");
    }

    const { title, hint } = draftLabels(body.body as Record<string, unknown>);
    // Порожню чернетку зберігати нема сенсу: у списку вона була б рядком без
    // жодної ознаки, за якою її можна впізнати й вирішити долю.
    if (!title && !hint) throw bad("у формі порожньо — нема чого зберігати");

    return saveDraft({ id: body.id ?? null, title, hint, body: body.body });
  }

  @Get("drafts/:id")
  draft(@Param("id") id: string) {
    const draft = getDraft(id);
    if (!draft) throw bad("чернетки немає", 404);

    const { body_json, ...row } = draft;
    return { ...row, body: JSON.parse(body_json) as unknown };
  }

  @Delete("drafts/:id")
  dropDraft(@Param("id") id: string) {
    if (!deleteDraft(id)) throw bad("чернетки немає", 404);
    return { ok: true };
  }

  /*
   * Перед відповіддю догоняємо канал: відкладені відео стають публічними без
   * нашої участі, і список — єдине місце, де цю зміну взагалі видно.
   */
  @Get("jobs")
  async jobs() {
    await syncPublishedQuietly();
    return listJobs().map(jobSummary);
  }

  @Post("jobs")
  @HttpCode(201)
  async create(
    @Body()
    body: {
      title?: string;
      description?: string;
      targetSec?: number;
      voice?: string;
      musicMode?: MusicMode;
      musicTrack?: string | null;
      musicTracks?: string[];
      musicDurationSec?: number | null;
      refs?: string[];
      scriptMode?: ScriptMode;
      scriptText?: string;
      thumbMode?: ThumbMode;
      modes?: Record<string, StepMode>;
      profiles?: unknown;
    },
  ) {
    if (!body?.title?.trim()) throw bad("потрібна назва");
    const targetSec = Number(body.targetSec);
    if (!Number.isFinite(targetSec) || targetSec < 30) {
      throw bad("тривалість має бути не менше 30 секунд");
    }

    const profiles = sanitizeProfiles(body.profiles);
    if (!profiles.ok) throw bad(profiles.error);

    // Ручний режим — це обіцянка дати текст: без нього крок став би на першій
    // же секунді, вже після того, як задача пішла в чергу.
    const scriptMode: ScriptMode = body.scriptMode === "manual" ? "manual" : "write";
    const scriptText = (body.scriptText ?? "").trim();
    if (scriptMode === "manual" && !scriptText) {
      throw bad("у ручному режимі потрібен текст сценарію");
    }

    // Одруківка в посиланні має спинити створення, а не тихо зникнути.
    const refs = parseRefs(body.refs);
    if (!refs.ok) throw bad(refs.error);

    const modes = { ...config.defaultStepModes };
    for (const key of STEP_KEYS) {
      const mode = body.modes?.[key];
      if (mode === "auto" || mode === "confirm") modes[key] = mode;
    }

    // Ручний текст уже погоджений тим, хто його вставив: пауза «подивіться, що
    // вийшло» тут показувала б людині її ж абзаци.
    if (scriptMode === "manual") modes.script = "auto";

    // Пул звіряється з каталогом: у базу має лягти лише те, що справді лежить
    // на диску, — далі цей шлях піде просто в ffmpeg.
    const pool = body.musicTracks
      ? await knownTracks(body.musicTracks)
      : await knownTracks(musicPool());

    const job = createJob({
      id: crypto.randomUUID(),
      title: body.title.trim(),
      description: (body.description ?? "").trim(),
      targetSec: Math.round(targetSec),
      voice: body.voice || config.tts.voice,
      musicMode: body.musicMode ?? "pick",
      musicTrack: body.musicTrack ?? null,
      musicPool: pool,
      musicDurationSec: body.musicDurationSec ?? null,
      // Опис і джерела при ручному тексті не питаються у формі.
      refs: scriptMode === "manual" ? [] : refs.value,
      scriptMode,
      scriptText,
      // Мініатюру вручну обіцяти нема чим: файл приносять уже на кроці.
      thumbMode: body.thumbMode === "manual" ? "manual" : "krea",
      modes,
      profiles: profiles.value,
    });

    enqueue(job.id);
    return payloadOf(job.id);
  }

  @Get("jobs/:id")
  async job(@Param("id") id: string) {
    // Та сама причина, що й у списку: картка показує приватність, і вона могла
    // змінитись на каналі, поки ми на неї не дивились.
    await syncPublishedQuietly();
    const payload = payloadOf(id);
    if (!payload) throw bad("немає такої задачі", 404);
    return payload;
  }

  /**
   * `?purge=1` прибирає й файли. Поки задача в роботі, це заборонено: крок
   * рендеру пише в ті самі теки, і видалення з-під нього дало б наполовину
   * стертий результат замість чистого.
   */
  @Delete("jobs/:id")
  async remove(@Param("id") id: string, @Req() req: Request) {
    const job = getJob(id);
    if (!job) throw bad("немає такої задачі", 404);

    const purge = qs(req).get("purge") === "1";
    if (purge && isRunning(id)) throw bad("задача працює — спершу зупиніть її", 409);

    cancel(id);
    const result = purge ? await purgeJob(job) : null;
    deleteJob(id);

    return { ok: true, purge: result };
  }

  /** Що саме зникне з диска — щоб питання «Ви впевнені?» було предметним. */
  @All("jobs/:id/purge")
  async purgePlan(@Param("id") id: string) {
    const job = getJob(id);
    if (!job) throw bad("немає такої задачі", 404);
    return { ...(await planPurge(job)), running: isRunning(job.id) };
  }

  /**
   * Що модель робить прямо зараз. Потрібен окремо від SSE: вкладка може
   * відкритись посеред годинного виклику, і тоді потоку ще нічого не було.
   */
  @All("jobs/:id/live")
  live(@Param("id") id: string, @Res() res: Response) {
    if (!getJob(id)) throw bad("немає такої задачі", 404);
    // Через `@Res`, бо Nest на `null` відповів би порожнім тілом, а вкладка
    // читає саме `null` — «зараз нічого не рахується».
    res.json(getLive(id));
  }

  @Get("jobs/:id/profiles")
  profiles(@Param("id") id: string) {
    if (!getJob(id)) throw bad("немає такої задачі", 404);
    return {
      profiles: listProfiles(id),
      titles: PROFILE_TITLES,
      efforts: EFFORT_LEVELS,
      models: MODELS,
      pricedAt: PRICED_AT,
    };
  }

  @Patch("jobs/:id/profiles")
  setProfiles(
    @Param("id") jobId: string,
    @Body() body: { model?: string; effort?: string | null; reset?: boolean },
  ) {
    if (!getJob(jobId)) throw bad("немає такої задачі", 404);

    // Вибір робиться один раз на все відео, тож одне значення лягає на всі види
    // викликів. Окремо по видах нікому не потрібно.
    if (body?.effort !== undefined && body.effort !== null) {
      if (!EFFORT_LEVELS.includes(body.effort as never)) {
        throw bad(`рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`);
      }
    }

    for (const key of PROFILE_KEYS) {
      if (body?.reset) {
        clearProfile(jobId, key);
        continue;
      }
      const patch: { model?: string; effort?: string | null } = {};
      if (typeof body?.model === "string" && body.model.trim()) patch.model = body.model.trim();
      if (body?.effort !== undefined) patch.effort = body.effort;
      if (Object.keys(patch).length) setProfile(jobId, key, patch);
    }

    publishStateChange(jobId);
    return { profiles: listProfiles(jobId) };
  }

  @All("jobs/:id/calls")
  calls(@Param("id") id: string) {
    if (!getJob(id)) throw bad("немає такої задачі", 404);
    return callLog.list(id);
  }

  /**
   * Жива стрічка подій задачі.
   *
   * Пишеться в сокет руками, а не через `@Sse`: формат кадрів — частина
   * договору з вкладкою. Номер стоїть лише в подій, від яких має сенс
   * продовжувати; пінг і знімки живого виклику номера не мають.
   */
  @All("jobs/:id/events")
  events(@Param("id") jobId: string, @Req() req: Request, @Res() res: Response) {
    if (!getJob(jobId)) {
      res.status(404).json({ error: "немає такої задачі" });
      return;
    }

    /*
     * Звідки продовжити стрічку.
     *
     * `Last-Event-ID` браузер шле сам, коли EventSource перепідключається після
     * обриву, — але тільки якщо ми нумерували події.
     */
    const resume = Number(req.headers["last-event-id"] ?? 0);
    const after = resume || Number(qs(req).get("after") ?? 0);

    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      // Проксі перед сервером не має накопичувати стрічку в буфері: подія, яка
      // прийде через півгодини, має долетіти зараз, а не разом із наступною.
      "x-accel-buffering": "no",
    });
    res.flushHeaders();

    const send = (event: unknown) => {
      const id = (event as { id?: number }).id;
      const line = id !== undefined && id > 0 ? `id: ${id}\n` : "";
      try {
        res.write(`${line}data: ${JSON.stringify(event)}\n\n`);
      } catch {
        unsubscribe();
      }
    };

    /*
     * Спершу історія з бази, потім жива стрічка: вкладка може відкритись
     * посеред двогодинного кроку, і склеювати одне з одним має сервер.
     *
     * Історія йде ОДНИМ кадром, а не двома тисячами окремих. Кожен кадр у
     * браузері — це подія `message`, тобто своя задача в циклі, свій
     * перемальовий журналу і свій примусовий перерахунок висоти заради
     * прокрутки донизу.
     *
     * Номер кадру — номер ОСТАННЬОЇ події в пачці: саме з нього продовжиться
     * стрічка після обриву.
     */
    const backlog = listEvents(jobId, after);
    const last = backlog[backlog.length - 1];
    if (last) send({ id: last.id, level: "backlog", message: JSON.stringify(backlog) });

    let unsubscribe = subscribe(jobId, send);

    const ping = setInterval(() => send({ level: "ping", id: -1 }), 25_000);
    const close = () => {
      clearInterval(ping);
      unsubscribe();
      res.end();
    };
    req.on("close", close);
    req.on("aborted", close);
  }

  @Post("jobs/:id/approve")
  @HttpCode(200)
  approve(
    @Param("id") jobId: string,
    @Body()
    body: {
      step: StepKey;
      musicTrack?: string;
      musicMode?: MusicMode;
      musicDurationSec?: number;
    },
  ) {
    const step = getStep(jobId, body?.step);
    if (!step) throw bad("немає такого кроку", 404);
    if (step.status !== "waiting" && step.status !== "awaiting_input") {
      throw bad(`крок у стані «${step.status}», підтверджувати нічого`);
    }

    if (body.musicMode) patchJob(jobId, { music_mode: body.musicMode });
    if (body.musicTrack) patchJob(jobId, { music_track: body.musicTrack });
    if (body.musicDurationSec !== undefined) {
      patchJob(jobId, { music_duration_sec: body.musicDurationSec });
    }

    /*
     * Дві різні згоди приходять одним маршрутом, і плутати їх не можна.
     *
     * «Запускай» — це дозвіл на роботу дорогого кроку, який ще нічого не робив.
     * «Бачив, іди далі» — згода з тим, що вийшло. Якби перша виставляла
     * `interacted`, крок після рендеру більше не спинявся б.
     */
    const startGate =
      step.status === "awaiting_input" &&
      GATED_STEPS.includes(body.step) &&
      step.mode === "confirm" &&
      step.started_ok === 0;

    if (startGate) {
      setStepStarted(jobId, body.step);
      setStepStatus(jobId, body.step, "pending");
    } else if (step.status === "awaiting_input") {
      // Крок ще не працював — повертаємо його в чергу з відповіддю людини.
      setStepInteracted(jobId, body.step);
      setStepStatus(jobId, body.step, "pending");
    } else {
      setStepInteracted(jobId, body.step);
      setStepStatus(jobId, body.step, "done");
    }

    enqueue(jobId);
    return payloadOf(jobId);
  }

  @Post("jobs/:id/retry")
  @HttpCode(200)
  retry(@Param("id") jobId: string, @Body() body: { step?: StepKey }) {
    const from = body?.step ?? "script";
    if (!STEP_KEYS.includes(from)) throw bad("невідомий крок");
    // Без цієї перевірки неіснуючий id доходив до черги, а та писала подію на
    // порожній job_id — і сервер падав на зовнішньому ключі.
    if (!getJob(jobId)) throw bad("немає такої задачі", 404);

    // «Переписати» — це і є прохання покликати модель наново, тож прийняте як є
    // тут знімається.
    if (STEP_KEYS.indexOf(from) <= STEP_KEYS.indexOf("scenes")) {
      patchState(jobId, { scenesAccepted: undefined });
    }

    resetFrom(jobId, from);
    enqueue(jobId);
    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  /**
   * Прийняти композицію як є.
   *
   * Прийняття не оголошує крок готовим. Воно лише забороняє виклики: крок так
   * само перевіряє збірку й знімає кадри, і композиція, яка не збирається,
   * готовою не стане.
   */
  @Post("jobs/:id/scenes/accept")
  @HttpCode(200)
  async acceptScenes(@Param("id") jobId: string) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);

    const step = getStep(jobId, "scenes");
    if (!step) throw bad("крок не заведено в цій задачі", 404);
    if (step.status === "running") throw bad("крок саме працює — спершу зупиніть його", 409);
    if (step.status === "done") throw bad("крок уже пройдено", 409);
    if (inFlight(jobId)) throw bad("задача вже в черзі — крок почнеться сам", 409);

    // Та сама перевірка, що й у правці: поки композиції немає, приймати нема
    // чого, а крок із таким прийняттям одразу б і впав.
    const main = job.slug ? path.join(videoApp.src, job.slug, "Main.tsx") : null;
    if (!main || !(await bfile(main).exists())) {
      throw bad("композиції ще немає — приймати нема чого", 409);
    }

    /*
     * Замовлена правка тут і згорає: правка — це прохання покликати модель,
     * прийняття — протилежне, і лишити обидва означало б лишити в стані
     * невидиму міну.
     */
    const pending = getState(jobId).scenesFix;
    if (pending) publish(jobId, "scenes", `знімаю замовлену правку: ${pending}`, "warn");

    patchState(jobId, {
      scenesAccepted: true,
      scenesFix: undefined,
      scenesFixShot: undefined,
      scenesFixProfile: undefined,
    });
    // Мітка ліміту більше ні до чого: рішення вже прийняте, і воно «без моделі».
    clearLimit(jobId);

    setStepStatus(jobId, "scenes", "pending");
    publish(jobId, "scenes", `${STEP_TITLES.scenes}: приймаю як є — доводжу крок без моделі`);
    enqueue(jobId);
    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  /**
   * Правка композиції словами.
   *
   * Приймає і JSON, і multipart: у другому разі до слів додали знімок екрана.
   * Показати пальцем коротше, ніж описати словами, — і саме тому це той самий
   * маршрут: правка і знімок до неї безглузді поодинці.
   */
  @Post("jobs/:id/scenes")
  @HttpCode(200)
  @UseInterceptors(AnyFilesInterceptor())
  async fixScenes(
    @Param("id") jobId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);
    if (!getStep(jobId, "scenes")) throw bad("крок не заведено в цій задачі", 404);
    if (isRunning(jobId)) throw bad("задача працює — дочекайтесь або зупиніть її", 409);

    const raw = body?.notes;
    const notes = typeof raw === "string" ? raw.trim() : "";
    if (!notes) throw bad("напишіть, що саме виправити");
    if (notes.length > 4000) throw bad("правка довша за 4000 символів — розбийте на кілька");

    /*
     * Модель для цієї правки.
     *
     * Порожньо — правка йде на моделі кроку. Колись конвеєр сам зсував правку на
     * дешевшу модель, бо виклик дрібний. Але дрібний він лише за кількістю
     * ходів — руки він запускає в ту саму композицію.
     */
    const model = body?.model;
    const effort = body?.effort;
    let profile: { model: string; effort: string | null } | undefined;

    if (typeof model === "string" && model.trim()) {
      const level = typeof effort === "string" ? effort.trim() : "";
      if (level && !EFFORT_LEVELS.includes(level as never)) {
        throw bad(`глибина має бути однією з: ${EFFORT_LEVELS.join(", ")}`);
      }
      profile = { model: model.trim(), effort: level || null };
    }

    const file = upload(files.find((f) => f.fieldname === "shot"));
    if (file) {
      const ext = path.extname(file.name).toLowerCase();
      if (!IMAGE_EXTS.includes(ext)) throw bad(`знімок має бути ${IMAGE_EXTS.join(", ")}`);
      if (file.size > IMAGE_MAX_BYTES) throw bad("знімок більший за 25 МБ");
    }

    // Та сама перевірка, за якою крок вирішує, будувати чи правити.
    const main = job.slug ? path.join(videoApp.src, job.slug, "Main.tsx") : null;
    if (!main || !(await bfile(main).exists())) {
      throw bad("композиції ще немає — спершу пройдіть крок «Сцени Remotion»", 409);
    }

    /*
     * Знімок лягає поруч із рештою вихідного господарства відео, а не в `src/`:
     * у теці композиції живе тільки те, що збирає Remotion.
     */
    let shot: string | undefined;
    if (file && job.slug) {
      const dir = path.join(videoApp.out, "fixes", job.slug);
      const target = path.join(dir, `fix-${Date.now()}${path.extname(file.name).toLowerCase()}`);
      try {
        await mkdir(dir, { recursive: true });
        await bwrite(target, file.bytes);
        shot = target;
      } catch (error) {
        throw bad(message(error));
      }
    }

    // Просити правку — це просити виклик, тож прийняте як є знімається.
    patchState(jobId, {
      scenesFix: notes,
      scenesFixShot: shot,
      scenesFixProfile: profile,
      scenesAccepted: undefined,
    });

    /*
     * Після правки крок спиняється на кадрах — навіть якщо стояв на «авто»:
     * просити правку означає збиратись подивитись на результат.
     */
    setStepMode(jobId, "scenes", "confirm");
    resetFrom(jobId, "scenes");
    enqueue(jobId);
    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  /**
   * Правка мініатюри.
   *
   * Дій рівно три, і ділить їх ціна. `save` — промпт, довжина серії й вибір
   * кадру. `generate` — п'ять хвилин відеокарти, тож іде через чергу. `clear`
   * викидає серію зі стану, лишаючи файли на диску.
   */
  @Post("jobs/:id/thumb")
  @HttpCode(200)
  async thumb(
    @Param("id") jobId: string,
    @Body()
    body: {
      prompt?: string;
      count?: number;
      pick?: number;
      mode?: ThumbMode;
      action?: "save" | "generate" | "clear";
    },
  ) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);
    if (!getStep(jobId, "thumb")) throw bad("крок не заведено в цій задачі", 404);

    const action = body?.action ?? "save";
    const mode: ThumbMode =
      body?.mode === "manual" || body?.mode === "krea" ? body.mode : job.thumb_mode;

    // Генерації в ручному режимі не існує — і мовчки міняти режим під нею не
    // можна: людина просила саме те, що просила.
    if (mode === "manual" && action === "generate") {
      throw bad("мініатюра в ручному режимі — моделі в ньому немає");
    }

    // Скидати крок під задачею, яка саме працює, означало б переписати рядки
    // з-під прогону.
    if (action !== "save" && isRunning(jobId)) {
      throw bad("задача працює — дочекайтесь або зупиніть її", 409);
    }

    const state = getState(jobId);
    const patch: JobState = {};

    if (body.prompt !== undefined) {
      const prompt = body.prompt.trim();
      if (prompt.length > 2000) throw bad("промпт довший за 2000 символів");
      patch.thumbPrompt = prompt;
    }

    if (body.count !== undefined) {
      if (!Number.isInteger(body.count) || body.count < 1 || body.count > 24) {
        throw bad("кадрів у серії має бути від 1 до 24");
      }
      patch.thumbCount = body.count;
    }

    if (body.pick !== undefined) {
      const total = state.thumbCandidates?.length ?? 0;
      if (!Number.isInteger(body.pick) || body.pick < 0 || body.pick >= total) {
        throw bad("немає такого кандидата");
      }
      patch.thumbPick = body.pick;
    }

    if (action === "clear") {
      patch.thumbCandidates = [];
      patch.thumbPick = 0;
    }

    const next = patchState(jobId, patch);

    /*
     * Зміна режиму — це відповідь на «картинка вже намальована, генерувати нема
     * чого» або, навпаки, «намалюй». Тому вона не просто пише прапорець, а й
     * знімає крок із мілини.
     */
    const switched = mode !== job.thumb_mode;
    if (switched) {
      patchJob(jobId, { thumb_mode: mode });
      publish(
        jobId,
        "thumb",
        mode === "manual"
          ? "мініатюра переходить у ручний режим — моделі на цьому кроці більше немає"
          : "мініатюру знову малює модель",
      );
    }

    if (action === "generate") {
      const prompt = (next.thumbPrompt ?? "").trim();
      if (!prompt) throw bad("порожній промпт — моделі нема що малювати");
      // Своя картинка й генерація — це два різні відповіді на одне питання.
      patchState(jobId, { thumbCustom: false });
      resetFrom(jobId, "thumb");
      enqueue(jobId);
    } else if (switched) {
      const stuck = getStep(jobId, "thumb");
      if (stuck && (stuck.status === "awaiting_input" || stuck.status === "failed")) {
        setStepStarted(jobId, "thumb", false);
        setStepStatus(jobId, "thumb", "pending");
        enqueue(jobId);
      }
    } else if (patch.thumbPick !== undefined && next.thumbCandidates?.[patch.thumbPick]) {
      // Кадри вже на диску: підміна обраного — це копія файлу.
      const chosen = next.thumbCandidates[patch.thumbPick]!;
      try {
        const { png, jpg } = await promotePick(thumbPaths(ensureSlug(job)).outDir, chosen);
        patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: false });
      } catch (error) {
        throw bad(message(error));
      }
    }

    // Панель малює артефакти кроку, а не стан, тож їх треба оновити разом.
    const step = getStep(jobId, "thumb");
    if (step) {
      const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
      const fresh = getState(jobId);
      setStepArtifacts(jobId, "thumb", {
        ...artifacts,
        prompt: fresh.thumbPrompt ?? "",
        candidates: fresh.thumbCandidates ?? [],
        pick: fresh.thumbPick ?? 0,
        path: fresh.thumbPath ?? null,
        jpg: fresh.thumbJpg ?? null,
        custom: fresh.thumbCustom ?? false,
        dir: job.slug ? thumbPaths(job.slug).outDir : null,
      });
    }

    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  /**
   * Своя мініатюра: файл із комп'ютера замість намальованої.
   *
   * Черги цей маршрут не чекає: картинка ні від чого в конвеєрі не залежить.
   * Заборона лишається одна — коли працює САМ крок мініатюри.
   */
  @Post("jobs/:id/thumb/upload")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async uploadThumb(@Param("id") jobId: string, @UploadedFile() uploaded?: Express.Multer.File) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);

    /*
     * Ім'я теки заводимо самі, якщо його ще немає: обкладинка буває намальована
     * ще до того, як написано текст.
     */
    const slug = ensureSlug(job);

    const step = getStep(jobId, "thumb");
    if (step?.status === "running") {
      throw bad("крок мініатюри саме працює — дочекайтесь або зупиніть його", 409);
    }

    const file: Upload | null = upload(uploaded);
    if (!file) throw bad("потрібен файл у полі file");

    const ext = path.extname(file.name).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) throw bad(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
    if (file.size > IMAGE_MAX_BYTES) throw bad("файл більший за 25 МБ");

    const paths = thumbPaths(slug);
    // Оригінал лягає поруч: із нього перескладають, якщо зіпсували кадр.
    const source = path.join(paths.outDir, `upload${ext}`);

    try {
      await mkdir(paths.outDir, { recursive: true });
      await bwrite(source, file.bytes);
      const { png, jpg } = await installCustomThumb(paths.outDir, source);
      patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: true });
    } catch (error) {
      throw bad(message(error));
    }

    if (step) {
      const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
      const fresh = getState(jobId);
      setStepArtifacts(jobId, "thumb", {
        ...artifacts,
        custom: true,
        source,
        path: fresh.thumbPath ?? null,
        jpg: fresh.thumbJpg ?? null,
      });

      // Принесена картинка і є відповіддю людини на цьому кроці.
      setStepInteracted(jobId, "thumb");

      /*
       * А от стан рухаємо лише в того кроку, який уже стоїть і чекає: перевести
       * `pending` зараз у `waiting` означало б спинити задачу на озвучці.
       */
      if (step.status === "awaiting_input" || step.status === "failed") {
        setStepStatus(jobId, "thumb", "waiting");
      }
    }

    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  /**
   * Замітки до задачі.
   *
   * Приймає і JSON (сам текст), і multipart (текст із картинками) — тим самим
   * маршрутом і з тієї ж причини, що й правка сцен.
   */
  @Post("jobs/:id/notes")
  @HttpCode(200)
  @UseInterceptors(AnyFilesInterceptor())
  async note(
    @Param("id") jobId: string,
    @Body() body: { text?: unknown },
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    if (!getJob(jobId)) throw bad("немає такої задачі", 404);

    const raw = body?.text;
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > 4000) throw bad("замітка довша за 4000 символів");

    const picked = files
      .filter((f) => f.fieldname === "shot")
      .map((f) => upload(f))
      .filter((f): f is Upload => f !== null);

    if (picked.length > NOTE_SHOTS_MAX) {
      throw bad(`за раз можна додати ${NOTE_SHOTS_MAX} картинок`);
    }
    // Порожня замітка без картинок — це натиснута кнопка й нічого більше.
    if (!text && picked.length === 0) throw bad("напишіть замітку або додайте картинку");

    for (const file of picked) {
      const ext = path.extname(file.name).toLowerCase();
      if (!IMAGE_EXTS.includes(ext)) throw bad(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
      if (file.size > IMAGE_MAX_BYTES) throw bad(`${file.name}: більша за 25 МБ`);
    }

    /*
     * Тека названа за ідентифікатором задачі, а не за slug: slug з'являється аж
     * на кроці сценарію, а замітку лишають і до нього.
     */
    const dir = path.join(videoApp.out, "notes", jobId);
    const shots: string[] = [];

    try {
      if (picked.length) await mkdir(dir, { recursive: true });
      for (const [i, file] of picked.entries()) {
        const ext = path.extname(file.name).toLowerCase();
        const target = path.join(dir, `note-${Date.now()}-${i + 1}${ext}`);
        await bwrite(target, file.bytes);
        shots.push(target);
      }
    } catch (error) {
      throw bad(message(error));
    }

    addNote(jobId, text, shots);
    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  /**
   * Прибрати замітку разом із її картинками.
   *
   * Файли стираються, а не лишаються на диску, як у решти прибирань: знімок до
   * замітки більше ніде не використовується.
   */
  @Delete("jobs/:id/notes/:noteId")
  async dropNote(@Param("id") jobId: string, @Param("noteId") noteId: string) {
    if (!getJob(jobId)) throw bad("немає такої задачі", 404);

    const removed: JobNote | null = deleteNote(jobId, noteId);
    if (!removed) throw bad("немає такої замітки", 404);

    for (const shot of removed.shots) {
      // Файл міг зникнути й раніше — це не привід не прибрати рядок.
      await unlink(shot).catch(() => {});
    }

    publishStateChange(jobId);
    return payloadOf(jobId);
  }

  @Post("jobs/:id/cancel")
  @HttpCode(200)
  cancel(@Param("id") id: string, @Res() res: Response) {
    cancel(id);
    // Задачі може вже не бути — тоді у відповіді стоїть `null`, як і раніше.
    res.json(payloadOf(id));
  }

  /**
   * Продовжити зупинену задачу — з того самого місця.
   *
   * Тут не скидається нічого. Задача просто стає в чергу, а далі `isDone`
   * кожного кроку сам розбирається за файлами, що доробити, а що пропустити.
   */
  @Post("jobs/:id/resume")
  @HttpCode(200)
  resume(@Param("id") jobId: string) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);
    if (job.status === "done") throw bad("задача вже пройдена", 409);
    // Слот один: те, що вже в роботі або в черзі, дійде саме.
    if (inFlight(jobId)) throw bad("задача вже в черзі — почнеться сама", 409);

    /*
     * Мітку ліміту знімаємо: далі задачу веде людина. Інакше вартовий підняв би
     * її ще раз через годину, і два прогони боролись би за один слот.
     */
    clearLimit(jobId);

    publish(jobId, null, "продовжую з того місця, де спинились");
    enqueue(jobId);
    return payloadOf(jobId);
  }

  /**
   * Обірвати крок, який працює просто зараз.
   *
   * Задача однаково виходить із черги: слот на сервері один, тож обірваний
   * крок — це обірваний прогін, і продовжується він натисканням.
   */
  @Post("jobs/:id/steps/:key/stop")
  @HttpCode(200)
  stopStep(@Param("id") jobId: string, @Param("key") rawKey: string) {
    const key = rawKey as StepKey;
    if (!STEP_KEYS.includes(key)) throw bad("невідомий крок");

    const step = getStep(jobId, key);
    if (!step) throw bad("немає такого кроку", 404);
    if (step.status !== "running") throw bad(`крок у стані «${step.status}», зупиняти нічого`);

    /*
     * Черга сказала, що вбивати нічого. Отже, рядок у `running` лишився від
     * процесу, якого вже немає — сервер перезапустили посеред кроку.
     */
    if (!stopStep(jobId, key)) {
      publish(jobId, key, `${STEP_TITLES[key]}: ${STOPPED_BY_HAND}`, "warn");
      setStepStatus(jobId, key, "failed", STOPPED_BY_HAND);
      cancel(jobId);
    }

    return payloadOf(jobId);
  }

  /**
   * Повернутись до кроку, на якому спинились, — з того самого місця.
   *
   * Маршрут нічого не скидає, а лише знімає з кроку помітку про обрив. `redo`
   * не чіпається навмисно: далі `isDone` кожного кроку сам розбереться за
   * файлами, що доробити, а що пропустити.
   */
  @Post("jobs/:id/steps/:key/resume")
  @HttpCode(200)
  resumeStep(@Param("id") jobId: string, @Param("key") rawKey: string) {
    const key = rawKey as StepKey;
    if (!STEP_KEYS.includes(key)) throw bad("невідомий крок");
    if (!getJob(jobId)) throw bad("немає такої задачі", 404);

    const step = getStep(jobId, key);
    if (!step) throw bad("немає такого кроку", 404);
    if (step.status !== "failed") throw bad(`крок у стані «${step.status}», продовжувати нічого`);
    // Слот один: задача, що вже в роботі або в черзі, дійде сюди сама.
    if (inFlight(jobId)) throw bad("задача вже в черзі — крок почнеться сам", 409);

    setStepStatus(jobId, key, "pending");
    publish(jobId, key, `${STEP_TITLES[key]}: продовжую з цього місця`);
    enqueue(jobId);
    return payloadOf(jobId);
  }

  @Patch("jobs/:id/steps/:key")
  setMode(
    @Param("id") jobId: string,
    @Param("key") rawKey: string,
    @Body() body: { mode?: StepMode },
    @Res() res: Response,
  ) {
    const key = rawKey as StepKey;
    if (!STEP_KEYS.includes(key)) throw bad("невідомий крок");
    if (body?.mode !== "auto" && body?.mode !== "confirm") throw bad("режим auto або confirm");

    setStepMode(jobId, key, body.mode);
    publishStateChange(jobId);
    res.json(payloadOf(jobId));
  }

  /**
   * Картка відео перед публікацією.
   *
   * `publish` — єдина дія, після якої щось незворотно поїде на канал, і вона
   * лише виставляє одноразовий дозвіл; вантажить сам крок, у черзі, з
   * прогресом і можливістю зупинити.
   */
  @Post("jobs/:id/publish")
  @HttpCode(200)
  async publishCard(
    @Param("id") jobId: string,
    @Body()
    body: {
      title?: string;
      description?: string;
      tags?: string[] | string;
      privacy?: string;
      publishAt?: string | null;
      categoryId?: string;
      madeForKids?: boolean;
      action?: "save" | "describe" | "retitle" | "publish" | "again" | "reschedule";
    },
  ) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);

    const step = getStep(jobId, "publish");
    if (!step) throw bad("крок не заведено в цій задачі", 404);

    const action = body?.action ?? "save";

    if (action !== "save" && isRunning(jobId)) {
      throw bad("задача працює — дочекайтесь або зупиніть її", 409);
    }

    const state = getState(jobId);
    const sane = sanitizeCard(body, cardOf(job, state));
    if (!sane.ok) throw bad(sane.error);

    const patch: JobState = cardPatch(sane.value);

    /*
     * Опис і назви розділені навмисно.
     *
     * Опис із розділами модель пише краще за людину, і його підставляють
     * одразу. Назву — ні: її видно в стрічці поруч із мініатюрою, вона коштує
     * переглядів, і підмінювати її мовчки не можна.
     */
    if (action === "describe" || action === "retitle") {
      /*
       * Джерела могли не доїхати до стану: задачі, які пройшли крок сценарію
       * раніше, мають його або у файлі, або у збереженому ручному тексті.
       */
      if (!state.scriptSources?.length) {
        const found = await sourcesOf(job, state);
        if (found.length) {
          patch.scriptSources = found;
          state.scriptSources = found;
        }
      }

      if (!state.timelineCsv && !state.acts?.length) {
        throw bad("таймкодів ще немає — опис із розділами пишеться після кроку «Озвучка»", 409);
      }

      try {
        const ideas = await suggestCard(
          {
            jobId,
            key: "publish",
            signal: AbortSignal.timeout(600_000),
            cost: (usd: number) => addCost(jobId, "publish", usd),
          },
          { job, state, card: sane.value },
        );
        patch.publishTitleIdeas = ideas.titles;
        if (action === "describe") {
          if (ideas.description) patch.publishDescription = ideas.description;
          if (ideas.tags.length) patch.publishTags = ideas.tags;
        }
      } catch (error) {
        throw bad(message(error));
      }
    }

    if (action === "publish") {
      if (state.publishVideoId) throw bad("це відео вже на каналі", 409);
      if (step.status === "running") throw bad("крок саме працює", 409);
      if (!state.renderPath) throw bad("немає готового відео — крок 6 не завершився");

      const status = await youtubeStatus();
      if (!status.connected) throw bad("канал не підключено", 409);

      patch.publishConfirmed = true;
    }

    /*
     * Перенесення виходу — єдина дія, що змінює вже викладене. Спершу Google,
     * потім база: якщо канал відмовить, у себе не має лишитись дати, якої на
     * каналі немає.
     */
    if (action === "reschedule") {
      if (!state.publishVideoId) throw bad("відео ще не на каналі — переносити нічого", 409);
      if (!sane.value.publishAt) throw bad("вкажіть новий час виходу");

      try {
        const moved = await rescheduleVideo(state.publishVideoId, sane.value.publishAt);
        patch.publishAt = moved.publishAt;
        patch.publishStatus = moved.privacyStatus;
      } catch (error) {
        throw bad(message(error));
      }
    }

    if (action === "again") {
      // Слід публікації стирається повністю: інакше `isDone` вважав би крок
      // зробленим і панель більше ніколи не показала б перевірку.
      patch.publishVideoId = undefined;
      patch.publishUrl = undefined;
      patch.publishedAt = undefined;
      patch.publishStatus = undefined;
      patch.publishThumbOk = undefined;
      patch.publishConfirmed = false;
    }

    patchState(jobId, patch);

    // Панель малює артефакти кроку, а не стан, тож їх треба оновити разом.
    const fresh = getState(jobId);
    const card = cardOf(job, fresh);
    const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;

    if (action === "again") {
      // Панель відрізняє «вже на каналі» від «ще ні» саме за цими полями.
      for (const key of [
        "videoId",
        "url",
        "studioUrl",
        "publishedAt",
        "privacyStatus",
        "scheduledAt",
        "uploadStatus",
        "thumbOk",
      ]) {
        delete artifacts[key];
      }
    }

    // Панель показує дату виходу з артефактів кроку, а не зі стану.
    if (action === "reschedule") artifacts.scheduledAt = fresh.publishAt ?? null;

    setStepArtifacts(jobId, "publish", {
      ...artifacts,
      card,
      titleIdeas: fresh.publishTitleIdeas ?? [],
      problems: cardProblems(card),
    });

    if (action === "publish") {
      // `interacted` тут навмисно не чіпаємо: у режимі «підтвердити» крок має
      // спинитись ще раз ПІСЛЯ вивантаження.
      setStepStatus(jobId, "publish", "pending");
      enqueue(jobId);
    } else if (action === "again") {
      resetFrom(jobId, "publish");
      enqueue(jobId);
    }

    publishStateChange(jobId);
    return payloadOf(jobId);
  }
}
