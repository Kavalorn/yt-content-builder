import {
  Body,
  Controller,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { AnyFilesInterceptor, FileInterceptor } from "@nestjs/platform-express";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { Response } from "express";
import {
  EFFORT_LEVELS,
  GATED_STEPS,
  STEP_KEYS,
  STEP_TITLES,
  appRel,
  type StepKey,
  type StepMode,
} from "../../../../platform/config";
import {
  addCost,
  getJob,
  getState,
  getStep,
  patchJob,
  patchState,
  resetFrom,
  setStepArtifacts,
  setStepInteracted,
  setStepMode,
  setStepStarted,
  setStepStatus,
  type JobState,
  type MusicMode,
  type ThumbMode,
} from "../../infrastructure/persistence/jobs.repository";
import { publish, publishStateChange } from "../../application/journal";
import { ModelLimitService } from "../../../assistant/public-api";
import { exists, writeFile } from "../../../../platform/files";
import { cancel, enqueue, inFlight, isRunning, stopStep } from "../../application/queue";
import { STOPPED_BY_HAND } from "../../application/pipeline/run";
import { ensureSlug } from "../../application/naming";
import { editScript, ScriptEditError } from "../../application/script-edit";
import { appOfJob } from "../../application/video-apps";
import {
  installCustomThumb,
  installVariant,
  promotePick,
  swapWithMain,
  thumbPaths,
} from "../../application/pipeline/thumb";
import { AbTestError, AbTestRules, CardRules, CardService, Description, PublishingBridge } from "../../../publishing/public-api";
import { bad } from "../../../../platform/http/errors";
import { jobPayload, message } from "./shared";
import { sanitizeProfiles } from "./profiles";
import { IMAGE_EXTS, IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import { upload } from "../../../../platform/http/request";

/**
 * Дії над кроками задачі: підтвердити, перезапустити, спинити, опублікувати.
 *
 * Читання задачі — в сусідньому контролері, а тут усе, що рухає конвеєр. Поділ
 * не формальний: у читанні помилка показує застарілий екран, а тут — займає
 * відеокарту або відправляє відео на канал.
 */
@Controller("api")
export class StepsController {
  constructor(private readonly limits: ModelLimitService) {}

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
    return jobPayload(jobId);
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
    return jobPayload(jobId);
  }

  /**
   * Сценарій, виправлений руками в картці кроку, — у файл і на замір.
   *
   * Лише поки крок чекає «далі»: коли озвучка вже пішла, новий текст розійшовся
   * б із начитаним. Модель не кличеться — переписує вона тільки за «Переписати».
   */
  @Put("jobs/:id/script")
  @HttpCode(200)
  async editScript(@Param("id") jobId: string, @Body() body: { text?: unknown } | undefined) {
    try {
      await editScript(jobId, body?.text);
    } catch (error) {
      throw bad(message(error), error instanceof ScriptEditError ? error.status : 500);
    }
    return jobPayload(jobId);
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
    const main = job.slug ? path.join(appOfJob(job).src, job.slug, "Main.tsx") : null;
    if (!main || !(await exists(main))) {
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
    this.limits.clear(jobId);

    setStepStatus(jobId, "scenes", "pending");
    publish(jobId, "scenes", `${STEP_TITLES.scenes}: приймаю як є — доводжу крок без моделі`);
    enqueue(jobId);
    publishStateChange(jobId);
    return jobPayload(jobId);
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
    const model = typeof body?.model === "string" ? body.model.trim() : "";
    let profile: JobState["scenesFixProfile"];

    if (model) {
      // Та сама перевірка, що й у панелі вибору: модель мусить існувати, вміти
      // потрібне кроку сцен, а платна — приїхати з підтвердженням. Тіло тут
      // multipart, тож «так» приїжджає рядком.
      const wanted = await sanitizeProfiles(
        { scenes: { provider: body.provider, model, effort: body.effort } },
        { confirmPaid: body.confirmPaid === true || body.confirmPaid === "true" },
      );
      if (!wanted.ok) throw bad(wanted.error, wanted.status);
      const checked = wanted.value.scenes;
      if (checked?.model) {
        profile = { provider: checked.provider, model: checked.model, effort: checked.effort ?? null };
      }
    }

    const file = upload(files.find((f) => f.fieldname === "shot"));
    if (file) {
      const ext = path.extname(file.name).toLowerCase();
      if (!IMAGE_EXTS.includes(ext)) throw bad(`знімок має бути ${IMAGE_EXTS.join(", ")}`);
      if (file.size > IMAGE_MAX_BYTES) throw bad("знімок більший за 25 МБ");
    }

    // Та сама перевірка, за якою крок вирішує, будувати чи правити.
    const main = job.slug ? path.join(appOfJob(job).src, job.slug, "Main.tsx") : null;
    if (!main || !(await exists(main))) {
      throw bad("композиції ще немає — спершу пройдіть крок «Сцени Remotion»", 409);
    }

    /*
     * Знімок лягає поруч із рештою вихідного господарства відео, а не в `src/`:
     * у теці композиції живе тільки те, що збирає Remotion.
     */
    let shot: string | undefined;
    if (file && job.slug) {
      const dir = path.join(appOfJob(job).out, "fixes", job.slug);
      const target = path.join(dir, `fix-${Date.now()}${path.extname(file.name).toLowerCase()}`);
      try {
        await mkdir(dir, { recursive: true });
        await writeFile(target, file.bytes);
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
    return jobPayload(jobId);
  }

  /**
   * Правка мініатюри.
   *
   * Дій рівно три, і ділить їх ціна. `save` — промпт, довжина серії, вибір
   * кадру й кадри для A/B-тесту. `generate` — п'ять хвилин відеокарти, тож іде
   * через чергу. `clear` викидає серію зі стану, лишаючи файли на диску.
   *
   * Обміну варіанта з головною тут немає навмисно: варіант тесту — це картинка
   * разом із назвою, і міняють їх цілим там, де видно обидві, — у картці
   * публікації (дія `promote`).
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
      /** Кадри серії для A/B-тесту поруч з обраним — B і C, шляхами. */
      test?: string[];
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

    /*
     * Головний кадр — A. Кадр серії, коли його щойно обрали або коли своєї
     * картинки немає; своя картинка — сама по собі A, і тоді в тест можна брати
     * будь-які кадри серії.
     */
    const test = state.thumbTest ?? [];
    const main =
      patch.thumbPick !== undefined || !state.thumbCustom
        ? (state.thumbCandidates?.[patch.thumbPick ?? state.thumbPick ?? 0] ?? null)
        : null;

    if (body.test !== undefined) patch.thumbTest = thumbTestOf(body.test, state, main);

    // Кадр із тесту, щойно обраний головним, у тесті бути вже не може: A і B —
    // різні картинки. Він іде з тесту разом зі своєю назвою.
    if (patch.thumbPick !== undefined && main) {
      const current = patch.thumbTest ?? test;
      if (current.includes(main)) patch.thumbTest = current.filter((file) => file !== main);
    }

    if (action === "clear") {
      patch.thumbCandidates = [];
      patch.thumbPick = 0;
      // Кадри тесту із серії йдуть разом із нею — інакше висіли б посиланнями в
      // нікуди. Завантажені варіанти лишаються: серії вони не належать.
      const series = state.thumbCandidates ?? [];
      patch.thumbTest = (patch.thumbTest ?? test).filter((f) => !series.includes(f));
    }

    // Назви B і C у картці стоять під своїми картинками, тож прибрана чи
    // переставлена картинка забирає свою назву з собою.
    if (patch.thumbTest !== undefined) {
      patch.publishTitleTest = CardRules.titlesFollow(test, patch.thumbTest, state.publishTitleTest ?? []);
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
        const { png, jpg } = await promotePick(thumbPaths(appOfJob(job), ensureSlug(job)).outDir, chosen);
        patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: false });
      } catch (error) {
        throw bad(message(error));
      }
    }

    refreshThumbArtifacts(jobId);
    publishStateChange(jobId);
    return jobPayload(jobId);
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

    const paths = thumbPaths(appOfJob(job), slug);
    // Оригінал лягає поруч: із нього перескладають, якщо зіпсували кадр.
    const source = path.join(paths.outDir, `upload${ext}`);

    try {
      await mkdir(paths.outDir, { recursive: true });
      await writeFile(source, file.bytes);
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
    return jobPayload(jobId);
  }

  /**
   * Своя картинка як варіант B чи C для A/B-тесту.
   *
   * Той самий вхід, що й «вставити свою картинку», тільки картинка лягає не
   * замість головної, а поруч: у ручному режимі серії кадрів немає, і інакше
   * варіантам для тесту не було б звідки взятись. Прибирають варіант так само,
   * як кадр серії, — списком `test` у маршруті мініатюри.
   *
   * Крок від цього не рухається: варіант — не відповідь на його питання, а
   * запас для тесту після публікації.
   */
  @Post("jobs/:id/thumb/variant")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async uploadVariant(@Param("id") jobId: string, @UploadedFile() uploaded?: Express.Multer.File) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);

    const slug = ensureSlug(job);
    const step = getStep(jobId, "thumb");
    if (step?.status === "running") {
      throw bad("крок мініатюри саме працює — дочекайтесь або зупиніть його", 409);
    }

    const room = AbTestRules.MAX_VARIANTS - 1;
    const full = `поруч із головною тест бере ще ${room} — спершу приберіть один із варіантів`;
    if ((getState(jobId).thumbTest ?? []).length >= room) throw bad(full, 409);

    const file: Upload | null = upload(uploaded);
    if (!file) throw bad("потрібен файл у полі file");

    const ext = path.extname(file.name).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) throw bad(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
    if (file.size > IMAGE_MAX_BYTES) throw bad("файл більший за 25 МБ");

    const paths = thumbPaths(appOfJob(job), slug);
    // Оригінал лягає поруч, як і в головної, — із нього перескладають.
    const source = path.join(paths.outDir, `variant-${randomUUID().slice(0, 8)}-src${ext}`);

    let png: string;
    try {
      await mkdir(paths.outDir, { recursive: true });
      await writeFile(source, file.bytes);
      png = await installVariant(source);
    } catch (error) {
      throw bad(message(error));
    }

    // Поки картинка складалась, могла доїхати інша — місце перевіряється ще раз.
    const test = getState(jobId).thumbTest ?? [];
    if (test.length >= room) throw bad(full, 409);
    patchState(jobId, { thumbTest: [...test, png] });

    if (step) {
      const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
      setStepArtifacts(jobId, "thumb", { ...artifacts, test: [...test, png] });
    }

    publishStateChange(jobId);
    return jobPayload(jobId);
  }

  @Post("jobs/:id/cancel")
  @HttpCode(200)
  cancel(@Param("id") id: string, @Res() res: Response) {
    cancel(id);
    // Задачі може вже не бути — тоді у відповіді стоїть `null`, як і раніше.
    res.json(jobPayload(id));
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
    this.limits.clear(jobId);

    publish(jobId, null, "продовжую з того місця, де спинились");
    enqueue(jobId);
    return jobPayload(jobId);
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

    return jobPayload(jobId);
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
    return jobPayload(jobId);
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
    res.json(jobPayload(jobId));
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
      /** Назви B і C для A/B-тесту в Studio. */
      titleTest?: string[];
      /** Канал, на який перевести відео, — для дії `channel`. */
      channel?: string;
      /** Котрий варіант тесту стає головним — для дії `promote`: 0 — B, 1 — C. */
      variant?: number;
      action?:
        | "save"
        | "describe"
        | "retitle"
        | "publish"
        | "again"
        | "reschedule"
        | "channel"
        | "promote";
    },
  ) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);

    const step = getStep(jobId, "publish");
    if (!step) throw bad("крок не заведено в цій задачі", 404);

    const action = body?.action ?? "save";

    // Канал задачі можна міняти й посеред рендеру — він потрібен лише в кінці.
    // Не можна лише тоді, коли відео саме вантажиться: це перевіряє сама дія.
    // Обмін варіанта з головною — теж лише файли й картка, і його перевіряє сам.
    if (action !== "save" && action !== "channel" && action !== "promote" && isRunning(jobId)) {
      throw bad("задача працює — дочекайтесь або зупиніть її", 409);
    }

    const state = getState(jobId);
    const sane = CardRules.sanitize(body, PublishingBridge.cards.of(job, state), PublishingBridge.cards.contactFor(job));
    if (!sane.ok) throw bad(sane.error);

    const patch: JobState = CardService.patch(sane.value);

    /*
     * Варіант тесту стає головним: картинка — головною мініатюрою, назва —
     * головною назвою, а колишні A — на його місце. Варіант — це один кейс, і
     * міняють його цілим, тут, де видно й картинку, і назву.
     *
     * Назва «як у A» лишається такою: у цього варіанта своєї назви немає, тож
     * міняються самі картинки. Головну назву тут переписує людина власною
     * кнопкою — це не підміна мовчки.
     */
    if (action === "promote") {
      if (state.publishVideoId) throw bad("відео вже на каналі — головну міняють до публікації", 409);
      if (step.status === "running" || getStep(jobId, "thumb")?.status === "running") {
        throw bad("мініатюра чи публікація саме працює — дочекайтесь", 409);
      }

      const test = state.thumbTest ?? [];
      const at = body.variant;
      if (typeof at !== "number" || !Number.isInteger(at) || at < 0 || at >= test.length) {
        throw bad("немає такого варіанта в тесті");
      }

      try {
        const outDir = thumbPaths(appOfJob(job), ensureSlug(job)).outDir;
        Object.assign(patch, await swapWithMain(outDir, state, test[at]!));
      } catch (error) {
        throw bad(message(error));
      }

      const own = (sane.value.titleTest[at] ?? "").trim();
      if (own) {
        patch.publishTitle = own;
        patch.publishTitleTest = sane.value.titleTest.map((t, i) => (i === at ? sane.value.title : t));
      }
    }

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
        const found = await PublishingBridge.sections.sources(job, state);
        if (found.length) {
          patch.scriptSources = found;
          state.scriptSources = found;
        }
      }

      if (!state.timelineCsv && !state.acts?.length) {
        throw bad("таймкодів ще немає — опис із розділами пишеться після кроку «Озвучка»", 409);
      }

      try {
        const ideas = await PublishingBridge.suggester.suggest(
          {
            jobId,
            key: "publish",
            signal: AbortSignal.timeout(600_000),
            cost: (usd: number) => addCost(jobId, "publish", usd),
          },
          { job, state, card: sane.value },
        );
        patch.publishTitleIdeas = ideas.titles;
        // Назви B і C для тесту — з тих самих ідей, поки людина їх не вписала, і
        // лише під картинки, що вже є в тесті. Головну назву модель не чіпає; ці
        // на канал через API не їдуть.
        patch.publishTitleTest = CardRules.titleTestFromIdeas(
          sane.value,
          ideas.titles,
          (state.thumbTest ?? []).length,
        );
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

      // Канал задачі, а не обраний: саме його назву людина бачила над кнопкою.
      const channel = PublishingBridge.channels.channelOf(job.channel_id);
      if (!channel) throw bad("канал не підключено", 409);
      if (channel.state !== "ok") {
        throw bad(
          channel.state === "off"
            ? `«${channel.title}» від'єднано — підключіть канал знову в налаштуваннях`
            : `«${channel.title}»: ${channel.problem ?? "згода не діє"}`,
          409,
        );
      }

      // Задача без каналу прив'язується в мить згоди: інакше між кнопкою й
      // вивантаженням перемикач міг би відправити відео не туди, куди погодились.
      if (job.channel_id !== channel.id) patchJob(jobId, { channel_id: channel.id });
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

      const channel = PublishingBridge.channels.channelOf(job.channel_id);
      if (!channel) throw bad("канал не підключено", 409);

      try {
        const moved = await PublishingBridge.videos.reschedule(state.publishVideoId, sane.value.publishAt, channel.id);
        patch.publishAt = moved.publishAt;
        patch.publishStatus = moved.privacyStatus;
      } catch (error) {
        throw bad(message(error));
      }
    }

    /*
     * Перевести відео на інший канал — поки воно ще не поїхало.
     *
     * Разом із каналом міняється й пошта в описі: відео каналу Б з діловою
     * поштою каналу А — це листи не тій людині. Після вивантаження переводити
     * нічого: відео вже на своєму каналі, і переїхати звідти воно не може.
     */
    if (action === "channel") {
      if (state.publishVideoId) {
        throw bad("відео вже на каналі — перевести його на інший не можна", 409);
      }
      if (step.status === "running") throw bad("відео саме вантажиться — канал уже не змінити", 409);
      const target = PublishingBridge.channels.find(body.channel);
      if (!target) throw bad("такого каналу немає серед підключених");

      patch.publishDescription = Description.swapContact(sane.value.description, target.contactEmail);

      /*
       * Аппа їде слідом за каналом, лише поки у відео ще нема жодного файла.
       *
       * Сценарій, сцени й рендер лежать в аппі, у якій їх зробили: переведи
       * задачу посеред роботи на чужу — і наступний крок шукав би свої файли не
       * там. А от відео, у якого ще нічого не зроблено, має робитись у стилі
       * того каналу, куди поїде, — саме заради цього його й переводять заздалегідь.
       */
      const untouched = state.videoNo === undefined && !state.scriptPath && !state.thumbPath;
      const targetApp = target.app ? appRel(target.app) : null;
      if (untouched && targetApp && targetApp !== job.video_app) {
        patchJob(jobId, { channel_id: target.id, video_app: targetApp });
      } else {
        patchJob(jobId, { channel_id: target.id });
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

    // Обмін переклав файли мініатюри — її крок має показати нову головну.
    if (action === "promote") refreshThumbArtifacts(jobId);

    // Панель малює артефакти кроку, а не стан, тож їх треба оновити разом.
    // Задачу перечитуємо: канал міг щойно змінитись, а з ним — пошта в описі.
    const fresh = getState(jobId);
    const card = PublishingBridge.cards.of(getJob(jobId) ?? job, fresh);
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
      problems: CardRules.problems(card),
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
    return jobPayload(jobId);
  }

  /**
   * A/B-тест викладеного відео.
   *
   * Сам тест людина запускає в YouTube Studio: API для нього немає. Тут три
   * дії навколо нього. `launch` — «запустив»: без цієї позначки підсумок не
   * записується, бо звідси не видно, чи тест узагалі йшов. `settle` — «тест
   * уже скінчився»: подивитись, що лишилось на відео, не чекаючи двох тижнів.
   * `reset` — прибрати позначку й підсумок.
   */
  @Post("jobs/:id/ab")
  @HttpCode(200)
  async abTest(
    @Param("id") jobId: string,
    @Body() body: { action?: "launch" | "settle" | "reset" },
  ) {
    const job = getJob(jobId);
    if (!job) throw bad("немає такої задачі", 404);

    const action = body?.action;
    if (action !== "launch" && action !== "settle" && action !== "reset") {
      throw bad("дія: launch, settle або reset");
    }

    const videoId = getState(jobId).publishVideoId;
    if (!videoId) throw bad("відео ще не на каналі — тестувати нічого", 409);

    // Це кнопка, і причину відмови людина має прочитати — хай то згода каналу,
    // мережа чи картинка, яку не вдалось розібрати.
    try {
      if (action === "launch") PublishingBridge.abTests.launch(videoId);
      else if (action === "settle") await PublishingBridge.abTests.settleNow(videoId, AbortSignal.timeout(60_000));
      else PublishingBridge.abTests.reset(videoId);
    } catch (error) {
      throw bad(message(error), error instanceof AbTestError ? error.status : 400);
    }

    publishStateChange(jobId);
    return jobPayload(jobId);
  }
}

/**
 * Артефакти кроку мініатюри — зі свіжого стану.
 *
 * Панель малює артефакти кроку, а не стан, тож після кожної правки мініатюри
 * — на її кроці чи обміном у картці публікації — їх треба оновити разом.
 */
function refreshThumbArtifacts(jobId: string): void {
  const step = getStep(jobId, "thumb");
  const job = getJob(jobId);
  if (!step || !job) return;

  const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
  const fresh = getState(jobId);
  setStepArtifacts(jobId, "thumb", {
    ...artifacts,
    prompt: fresh.thumbPrompt ?? "",
    candidates: fresh.thumbCandidates ?? [],
    pick: fresh.thumbPick ?? 0,
    test: fresh.thumbTest ?? [],
    path: fresh.thumbPath ?? null,
    jpg: fresh.thumbJpg ?? null,
    custom: fresh.thumbCustom ?? false,
    dir: job.slug ? thumbPaths(appOfJob(job), job.slug).outDir : null,
  });
}

/**
 * Кадри для A/B-тесту з форми.
 *
 * Лише з серії цієї задачі або з уже завантажених варіантів: шлях — це файл на
 * диску, і приймати будь-який означало б дати панелі показати будь-що. Нові
 * свої картинки додаються не сюди, а маршрутом `thumb/variant`. Головний кадр
 * (`main`) — сам по собі A, тож у B чи C він не йде; `null` — головна картинка
 * своя, не з серії.
 */
function thumbTestOf(raw: unknown, state: JobState, main: string | null): string[] {
  if (!Array.isArray(raw) || raw.some((file) => typeof file !== "string")) {
    throw bad("кадри для A/B-тесту — список шляхів");
  }

  const known = new Set([...(state.thumbCandidates ?? []), ...(state.thumbTest ?? [])]);
  const picked = [...new Set(raw as string[])];

  if (picked.some((file) => !known.has(file))) {
    throw bad("такого кадру немає ні в серії, ні серед завантажених варіантів");
  }
  if (main && picked.includes(main)) throw bad("обраний кадр і так іде в тест — як A");
  if (picked.length > AbTestRules.MAX_VARIANTS - 1) {
    throw bad(`поруч з обраним тест бере не більше ${AbTestRules.MAX_VARIANTS - 1} кадрів`);
  }

  return picked;
}
