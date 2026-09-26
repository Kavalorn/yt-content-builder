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
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { AnyFilesInterceptor } from "@nestjs/platform-express";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import type { Request, Response } from "express";
import {
  PROFILE_KEYS,
  STEP_KEYS,
  appRel,
  config,
  type ProfileKey,
  type StepMode,
} from "../../../../platform/config";
import {
  addNote,
  clearProfile,
  createJob,
  deleteJob,
  deleteNote,
  getJob,
  listEvents,
  listJobs,
  listProfiles,
  setProfile,
  type JobNote,
  type MusicMode,
  type ScriptMode,
  type ThumbMode,
} from "../../infrastructure/persistence/jobs.repository";
import { publishStateChange, subscribe } from "../../application/journal";
import { ModelCallHistory } from "../../../assistant/public-api";
import { MusicPoolService } from "../../../library/public-api";
import { writeFile } from "../../../../platform/files";
import { cancel, enqueue, isRunning } from "../../application/queue";
import { planPurge, purgeJob } from "../../application/purge";
import { appOfJob, appProblem } from "../../application/video-apps";
import { RemotionStudio } from "../../../media/public-api";
import { parseRefs } from "../../domain/refs";
import { PublishingBridge } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";
import { NOTE_SHOTS_MAX, jobPayload, jobSummary, message } from "./shared";
import { profilesPayload, sanitizeProfiles, spreadProfiles } from "./profiles";
import { IMAGE_EXTS, IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import { qs, upload } from "../../../../platform/http/request";

/**
 * Задача: список, створення, картка, видалення, профілі моделей і замітки.
 *
 * Усе, що рухає конвеєр, живе в `steps.controller`, а незакінчені форми — у
 * `drafts.controller`. Разом це було одним файлом на тисячу двісті рядків, де
 * «показати список» і «відправити відео на канал» стояли поруч.
 */
@Controller("api")
export class JobsController {
  constructor(
    private readonly modelCalls: ModelCallHistory,
    private readonly remotionStudio: RemotionStudio,
    private readonly musicPool: MusicPoolService,
  ) {}

  /*
   * Перед відповіддю догоняємо канал: відкладені відео стають публічними без
   * нашої участі, і список — єдине місце, де цю зміну взагалі видно.
   *
   * `?channel=` — відео одного каналу. Задачі без каналу й задачі каналу,
   * якого вже немає в списку, ідуть за обраним: заховати їх зовсім означало б
   * загубити відео, а показувати під кожним каналом — множити їх. Без
   * параметра — усі.
   */
  @Get("jobs")
  async jobs(@Req() req: Request) {
    await PublishingBridge.sync.syncQuietly();
    const channel = qs(req).get("channel");
    const all = listJobs();
    if (!channel) return all.map(jobSummary);

    const status = await PublishingBridge.channels.status();
    const known = new Set(status.channels.map((c) => c.id));
    const mine = (id: string | null) =>
      id === channel || (channel === status.active && (!id || !known.has(id)));
    return all.filter((job) => mine(job.channel_id)).map(jobSummary);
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
      /** Людина бачила ціну платної моделі й погодилась. */
      confirmPaid?: boolean;
      /** Для якого каналу відео. Без нього — для обраного. */
      channel?: string | null;
    },
  ) {
    if (!body?.title?.trim()) throw bad("потрібна назва");

    /*
     * Канал фіксується в мить створення, і саме той, що бачила форма: між
     * відкриттям форми й кнопкою людина могла перемкнутись у сусідній вкладці,
     * і тоді «обраний» на сервері вже не той, під яким відео задумували.
     */
    const channel = body.channel ? PublishingBridge.channels.find(body.channel) : (await PublishingBridge.channels.status()).channel;
    if (body.channel && !channel) throw bad("такого каналу немає серед підключених");

    /*
     * Відео робиться в аппі свого каналу — і записується в задачу вже зараз:
     * сцени, озвучка й рендер ляжуть саме туди, хай канал потім і переїде на
     * іншу аппу. Каналу без аппи відео не заводимо: будувати його в чужій —
     * рівно те, заради чого канали й розділяли.
     */
    if (channel && !channel.app) {
      throw bad(
        `у каналу «${channel.title}» ще немає відео-аппи — оберіть або створіть її в налаштуваннях каналу`,
        409,
      );
    }
    const appProblemText = channel?.app ? appProblem(channel.app) : null;
    if (appProblemText) throw bad(`відео-аппа каналу «${channel!.title}»: ${appProblemText}`, 409);
    const targetSec = Number(body.targetSec);
    if (!Number.isFinite(targetSec) || targetSec < 30) {
      throw bad("тривалість має бути не менше 30 секунд");
    }

    const profiles = await sanitizeProfiles(body.profiles, { confirmPaid: body.confirmPaid === true });
    if (!profiles.ok) throw bad(profiles.error, profiles.status);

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
      ? await this.musicPool.known(body.musicTracks)
      : await this.musicPool.known(this.musicPool.pool());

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
      channelId: channel?.id ?? null,
      videoApp: channel?.app ? appRel(channel.app) : null,
    });

    enqueue(job.id);
    return jobPayload(job.id);
  }

  /**
   * Remotion Studio для відео задачі.
   *
   * Тут, а не в контексті медіа: Studio бачить лише ту аппу, з якої його
   * підняли, а яка аппа в задачі, знає виробництво. Інша аппа, ніж та, де
   * Studio зараз, — він перепідіймається.
   */
  @Post("jobs/:id/studio")
  @HttpCode(200)
  async studio(@Param("id") id: string) {
    const job = getJob(id);
    if (!job) throw bad("немає такої задачі", 404);
    try {
      return { running: true, url: await this.remotionStudio.start(appOfJob(job), job.slug ?? undefined) };
    } catch (error) {
      throw bad(message(error), 409);
    }
  }

  @Get("jobs/:id")
  async job(@Param("id") id: string) {
    // Та сама причина, що й у списку: картка показує приватність, і вона могла
    // змінитись на каналі, поки ми на неї не дивились.
    await PublishingBridge.sync.syncQuietly();
    const payload = jobPayload(id);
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
    res.json(this.modelCalls.live(id));
  }

  @Get("jobs/:id/profiles")
  profiles(@Param("id") id: string) {
    if (!getJob(id)) throw bad("немає такої задачі", 404);
    return profilesPayload(listProfiles(id));
  }

  /**
   * Змінити вибір моделі вже створеній задачі.
   *
   * Приймає дві форми. Окремо по видах виклику — так тепер говорить панель:
   * сценарій може йти на підписці, а картка публікації на безкоштовній моделі.
   * І одним значенням на всі — так говорить вкладка правки композиції, де
   * вибирають одну модель на цю правку.
   */
  @Patch("jobs/:id/profiles")
  async setProfiles(
    @Param("id") jobId: string,
    @Body()
    body: {
      provider?: string;
      model?: string;
      effort?: string | null;
      reset?: boolean;
      confirmPaid?: boolean;
    } & Record<string, unknown>,
  ) {
    if (!getJob(jobId)) throw bad("немає такої задачі", 404);

    if (body?.reset) {
      for (const key of PROFILE_KEYS) clearProfile(jobId, key);
      publishStateChange(jobId);
      return { profiles: listProfiles(jobId) };
    }

    const wanted = await sanitizeProfiles(spreadProfiles(body ?? {}), {
      confirmPaid: body?.confirmPaid === true,
    });
    if (!wanted.ok) throw bad(wanted.error, wanted.status);

    for (const [key, patch] of Object.entries(wanted.value)) {
      setProfile(jobId, key as ProfileKey, patch);
    }

    publishStateChange(jobId);
    return { profiles: listProfiles(jobId) };
  }

  @All("jobs/:id/calls")
  calls(@Param("id") id: string) {
    if (!getJob(id)) throw bad("немає такої задачі", 404);
    return this.modelCalls.calls(id);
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
    const dir = path.join(appOfJob(getJob(jobId)!).out, "notes", jobId);
    const shots: string[] = [];

    try {
      if (picked.length) await mkdir(dir, { recursive: true });
      for (const [i, file] of picked.entries()) {
        const ext = path.extname(file.name).toLowerCase();
        const target = path.join(dir, `note-${Date.now()}-${i + 1}${ext}`);
        await writeFile(target, file.bytes);
        shots.push(target);
      }
    } catch (error) {
      throw bad(message(error));
    }

    addNote(jobId, text, shots);
    publishStateChange(jobId);
    return jobPayload(jobId);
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
    return jobPayload(jobId);
  }
}
