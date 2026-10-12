import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { writeFile } from "../../../../platform/files";
import { IMAGE_EXTS, IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import { ThumbTemplateService } from "../../../library/public-api";
import { AbTestRules, CardRules } from "../../../publishing/public-api";
import type { ThumbImage } from "@ycb/contracts";
import type { Job, JobState, ThumbMode } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JobNamingService } from "../job-naming.service";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";
import { JobQueue } from "../queue/job-queue.service";
import { ThumbFiles } from "../thumb/thumb-files";

/** Стільки ж, скільки крок малює за прогін: кожен кадр — платний запит. */
const SERIES_MAX = 8;
const TEST_ROOM = AbTestRules.MAX_VARIANTS - 1;
/** Рядок напису має читатись у стрічці; довше — уже абзац, а не напис. */
const LINE_MAX = 100;
const EXTRA_MAX = 2000;
/** Своїх картинок на кадр: решту місць у ліміті моделі лишаємо шаблону й бібліотеці. */
const IMAGES_MAX = 6;
const IMAGE_NOTE_MAX = 500;

export type ThumbEdit = {
  count?: number;
  pick?: number;
  /** Кадри для A/B-тесту поруч з обраним — B і C, шляхами. */
  test?: string[];
  mode?: ThumbMode;
  /** Шаблон мініатюри (id); `null` — без свого, крок візьме шаблон за замовчуванням. */
  template?: string | null;
  /** Свій рядок напису; `null` чи порожньо — напис складає модель за шаблоном. */
  top?: string | null;
  bottom?: string | null;
  /** Дописка в кінець промпту; порожньо — прибрати. */
  extra?: string | null;
  /** Свої картинки: примітки, порядок, прибрати. Нові — лише входом `image`. */
  images?: ThumbImage[];
  action?: "save" | "generate" | "clear";
};

/**
 * Правка мініатюри. Дій три, і ділить їх ціна: `save` — шаблон, напис,
 * дописка, свої картинки, серія, вибір і тест; `generate` — платні кадри моделі, тож через
 * чергу; `clear` — серія геть зі стану, файли лишаються. Своя картинка —
 * окремими входами.
 *
 * З ручного режиму генерують, називаючи режим `model` у тому ж запиті: крок
 * перемикається на модель, бо інакше намальоване не було б кому обирати.
 */
@Injectable()
export class ThumbActionsService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
    private readonly naming: JobNamingService,
    private readonly files: ThumbFiles,
    private readonly templates: ThumbTemplateService,
  ) {}

  async edit(jobId: string, body: ThumbEdit): Promise<void> {
    const job = this.known(jobId);
    if (!this.steps.get(jobId, "thumb")) throw new JobRequestError("крок не заведено в цій задачі", 404);

    const action = body?.action ?? "save";
    const mode: ThumbMode = body?.mode === "manual" || body?.mode === "model" ? body.mode : job.thumb_mode;
    // Мовчки міняти режим під генерацією не можна: людина просила те, що просила.
    if (mode === "manual" && action === "generate") throw new JobRequestError("мініатюра в ручному режимі — моделі в ньому немає");
    if (action !== "save" && this.queue.isRunning(jobId)) {
      throw new JobRequestError("задача працює — дочекайтесь або зупиніть її", 409);
    }

    const state = this.jobs.state(jobId);
    const patch = ThumbActionsService.patchOf(body, state, action);
    if (body.template !== undefined) {
      if (body.template && !this.templates.get(body.template)) throw new JobRequestError("такого шаблону мініатюри немає");
      patch.thumbTemplate = body.template || null;
    }
    // Малює лише шаблон — свій або за замовчуванням; без жодного малювати нема
    // чим. Перевірка до запису: відмова не має лишити крок перемкнутим на модель.
    const own = "thumbTemplate" in patch ? patch.thumbTemplate : state.thumbTemplate;
    if (action === "generate" && !this.templates.get(own ?? this.templates.defaultId(job.channel_id))) {
      throw new JobRequestError("у каналу немає шаблону мініатюри — оберіть його тут або на сторінці «Мініатюри»");
    }
    const next = this.jobs.patchState(jobId, patch);
    const switched = mode !== job.thumb_mode;
    if (switched) this.switchMode(jobId, mode);

    if (action === "generate") {
      this.jobs.patchState(jobId, { thumbCustom: false });
      this.steps.resetFrom(jobId, "thumb");
      this.queue.enqueue(jobId);
    } else if (switched) {
      this.unstick(jobId);
    } else if (patch.thumbPick !== undefined && next.thumbCandidates?.[patch.thumbPick]) {
      await this.promote(job, next.thumbCandidates[patch.thumbPick]!);
    }

    this.refreshArtifacts(jobId);
    this.journal.stateChanged(jobId);
  }

  /** Обкладинку малюють і до тексту — ім'я теки заводимо самі. Крок рухаємо лише той, що вже чекає. */
  async uploadMain(jobId: string, file: Upload | null): Promise<void> {
    const job = this.known(jobId);
    const slug = this.naming.ensureSlug(job);
    const step = this.steps.get(jobId, "thumb");
    if (step?.status === "running") throw new JobRequestError("крок мініатюри саме працює — дочекайтесь або зупиніть його", 409);
    const ext = ThumbActionsService.checkUpload(file);

    const paths = ThumbFiles.paths(this.apps.ofJob(job), slug);
    // Оригінал поруч: із нього перескладають, якщо зіпсували кадр.
    const source = path.join(paths.outDir, `upload${ext}`);
    await ThumbActionsService.guard(async () => {
      await mkdir(paths.outDir, { recursive: true });
      await writeFile(source, file!.bytes);
      const { png, jpg } = await this.files.installCustom(paths.outDir, source);
      this.jobs.patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: true });
    });

    if (step) {
      const fresh = this.jobs.state(jobId);
      this.steps.setArtifacts(jobId, "thumb", {
        ...ThumbActionsService.artifacts(step.artifacts_json),
        custom: true,
        source,
        path: fresh.thumbPath ?? null,
        jpg: fresh.thumbJpg ?? null,
      });
      // Принесена картинка і є відповіддю людини на цьому кроці.
      this.steps.setInteracted(jobId, "thumb");
      // `pending` у `waiting` не переводимо: це спинило б задачу на озвучці.
      if (step.status === "awaiting_input" || step.status === "failed") this.steps.setStatus(jobId, "thumb", "waiting");
    }
    this.journal.stateChanged(jobId);
  }

  /** Варіант B чи C — поруч із головною, а не замість; крок від цього не рухається. */
  async uploadVariant(jobId: string, file: Upload | null): Promise<void> {
    const job = this.known(jobId);
    const slug = this.naming.ensureSlug(job);
    const step = this.steps.get(jobId, "thumb");
    if (step?.status === "running") throw new JobRequestError("крок мініатюри саме працює — дочекайтесь або зупиніть його", 409);
    this.assertRoom(jobId);
    const ext = ThumbActionsService.checkUpload(file);

    const paths = ThumbFiles.paths(this.apps.ofJob(job), slug);
    const source = path.join(paths.outDir, `variant-${randomUUID().slice(0, 8)}-src${ext}`);
    const png = await ThumbActionsService.guard(async () => {
      await mkdir(paths.outDir, { recursive: true });
      await writeFile(source, file!.bytes);
      return this.files.installVariant(source);
    });

    // Поки картинка складалась, могла доїхати інша — місце перевіряється ще раз.
    const test = this.assertRoom(jobId);
    this.jobs.patchState(jobId, { thumbTest: [...test, png] });
    if (step) this.steps.setArtifacts(jobId, "thumb", { ...ThumbActionsService.artifacts(step.artifacts_json), test: [...test, png] });
    this.journal.stateChanged(jobId);
  }

  /**
   * Своя картинка для кадру — референсом поруч із шаблонними. Крок від цього
   * не рухається: картинка діє з наступного прогону.
   */
  async uploadImage(jobId: string, file: Upload | null): Promise<void> {
    const job = this.known(jobId);
    const slug = this.naming.ensureSlug(job);
    ThumbActionsService.assertImageRoom(this.jobs.state(jobId));
    const ext = ThumbActionsService.checkUpload(file);

    const dir = ThumbFiles.imagesDir(ThumbFiles.paths(this.apps.ofJob(job), slug).outDir);
    const target = path.join(dir, `${randomUUID().slice(0, 8)}${ext}`);
    await ThumbActionsService.guard(async () => {
      await mkdir(dir, { recursive: true });
      await writeFile(target, file!.bytes);
    });

    // Поки файл писався, могла доїхати інша — місце перевіряється ще раз.
    const images = ThumbActionsService.assertImageRoom(this.jobs.state(jobId));
    this.jobs.patchState(jobId, { thumbImages: [...images, { path: target, note: "" }] });
    this.journal.stateChanged(jobId);
  }

  /** Панель малює артефакти кроку, а не стан, — після кожної правки мініатюри їх оновлюємо разом. */
  refreshArtifacts(jobId: string): void {
    const step = this.steps.get(jobId, "thumb");
    const job = this.jobs.get(jobId);
    if (!step || !job) return;
    const fresh = this.jobs.state(jobId);
    this.steps.setArtifacts(jobId, "thumb", {
      ...ThumbActionsService.artifacts(step.artifacts_json),
      candidates: fresh.thumbCandidates ?? [],
      pick: fresh.thumbPick ?? 0,
      test: fresh.thumbTest ?? [],
      path: fresh.thumbPath ?? null,
      jpg: fresh.thumbJpg ?? null,
      custom: fresh.thumbCustom ?? false,
      dir: job.slug ? ThumbFiles.paths(this.apps.ofJob(job), job.slug).outDir : null,
    });
  }

  /** Зміна режиму знімає крок із мілини: «уже намальовано» або навпаки «намалюй». */
  private switchMode(jobId: string, mode: ThumbMode): void {
    this.jobs.patch(jobId, { thumb_mode: mode });
    this.journal.log(
      jobId,
      "thumb",
      mode === "manual" ? "мініатюра переходить у ручний режим — моделі на цьому кроці більше немає" : "мініатюру знову малює модель",
    );
  }

  private unstick(jobId: string): void {
    const stuck = this.steps.get(jobId, "thumb");
    if (!stuck || (stuck.status !== "awaiting_input" && stuck.status !== "failed")) return;
    this.steps.setStarted(jobId, "thumb", false);
    this.steps.setStatus(jobId, "thumb", "pending");
    this.queue.enqueue(jobId);
  }

  /** Кадри вже на диску: підміна обраного — це копія файлу. */
  private async promote(job: Job, chosen: string): Promise<void> {
    await ThumbActionsService.guard(async () => {
      const { png, jpg } = await this.files.promote(ThumbFiles.paths(this.apps.ofJob(job), this.naming.ensureSlug(job)).outDir, chosen);
      this.jobs.patchState(job.id, { thumbPath: png, thumbJpg: jpg, thumbCustom: false });
    });
  }

  private assertRoom(jobId: string): string[] {
    const test = this.jobs.state(jobId).thumbTest ?? [];
    if (test.length >= TEST_ROOM) {
      throw new JobRequestError(`поруч із головною тест бере ще ${TEST_ROOM} — спершу приберіть один із варіантів`, 409);
    }
    return test;
  }

  private known(jobId: string): Job {
    const job = this.jobs.get(jobId);
    if (!job) throw new JobRequestError("немає такої задачі", 404);
    return job;
  }

  private static patchOf(body: ThumbEdit, state: JobState, action: NonNullable<ThumbEdit["action"]>): JobState {
    const patch: JobState = {};
    if (body.count !== undefined) {
      if (!Number.isInteger(body.count) || body.count < 1 || body.count > SERIES_MAX) {
        throw new JobRequestError(`кадрів у серії має бути від 1 до ${SERIES_MAX}`);
      }
      patch.thumbCount = body.count;
    }
    if (body.top !== undefined) patch.thumbTop = ThumbActionsService.lineOf(body.top, "верхній рядок");
    if (body.bottom !== undefined) patch.thumbBottom = ThumbActionsService.lineOf(body.bottom, "нижній рядок");
    if (body.extra !== undefined) patch.thumbExtra = ThumbActionsService.textOf(body.extra, EXTRA_MAX, "дописка до промпту");
    if (body.images !== undefined) patch.thumbImages = ThumbActionsService.imagesOf(body.images, state);
    if (body.pick !== undefined) {
      const total = state.thumbCandidates?.length ?? 0;
      if (!Number.isInteger(body.pick) || body.pick < 0 || body.pick >= total) throw new JobRequestError("немає такого кандидата");
      patch.thumbPick = body.pick;
    }

    // Головний кадр — A: щойно обраний кадр серії або обраний, коли своєї картинки немає.
    const test = state.thumbTest ?? [];
    const main =
      patch.thumbPick !== undefined || !state.thumbCustom
        ? (state.thumbCandidates?.[patch.thumbPick ?? state.thumbPick ?? 0] ?? null)
        : null;
    if (body.test !== undefined) patch.thumbTest = ThumbActionsService.testOf(body.test, state, main);
    // A і B — різні картинки: щойно обраний головним іде з тесту разом із назвою.
    if (patch.thumbPick !== undefined && main) {
      const current = patch.thumbTest ?? test;
      if (current.includes(main)) patch.thumbTest = current.filter((file) => file !== main);
    }
    if (action === "clear") {
      const series = state.thumbCandidates ?? [];
      patch.thumbCandidates = [];
      patch.thumbPick = 0;
      // Завантажені варіанти серії не належать — лишаються.
      patch.thumbTest = (patch.thumbTest ?? test).filter((f) => !series.includes(f));
    }
    // Назви B і C стоять під своїми картинками й ідуть разом із ними.
    if (patch.thumbTest !== undefined) {
      patch.publishTitleTest = CardRules.titlesFollow(test, patch.thumbTest, state.publishTitleTest ?? []);
    }
    return patch;
  }

  /** Лише вже завантажені: новий шлях сюди не пролізе, файл кладе тільки `uploadImage`. */
  private static imagesOf(raw: unknown, state: JobState): ThumbImage[] | undefined {
    if (!Array.isArray(raw)) throw new JobRequestError("свої картинки — список {path, note}");
    const known = new Set((state.thumbImages ?? []).map((image) => image.path));
    const out: ThumbImage[] = [];
    for (const item of raw as unknown[]) {
      const { path: file, note } = (item ?? {}) as Partial<ThumbImage>;
      if (typeof file !== "string" || !known.has(file)) throw new JobRequestError("такої картинки в задачі немає");
      if (out.some((image) => image.path === file)) continue;
      out.push({ path: file, note: ThumbActionsService.textOf(note ?? "", IMAGE_NOTE_MAX, "примітка до картинки") ?? "" });
    }
    return out.length ? out : undefined;
  }

  private static assertImageRoom(state: JobState): ThumbImage[] {
    const images = state.thumbImages ?? [];
    if (images.length >= IMAGES_MAX) throw new JobRequestError(`своїх картинок — не більше ${IMAGES_MAX}`, 409);
    return images;
  }

  /** Лише з серії чи вже завантажених варіантів: шлях — це файл на диску. */
  private static testOf(raw: unknown, state: JobState, main: string | null): string[] {
    if (!Array.isArray(raw) || raw.some((file) => typeof file !== "string")) {
      throw new JobRequestError("кадри для A/B-тесту — список шляхів");
    }
    const known = new Set([...(state.thumbCandidates ?? []), ...(state.thumbTest ?? [])]);
    const picked = [...new Set(raw as string[])];
    if (picked.some((file) => !known.has(file))) {
      throw new JobRequestError("такого кадру немає ні в серії, ні серед завантажених варіантів");
    }
    if (main && picked.includes(main)) throw new JobRequestError("обраний кадр і так іде в тест — як A");
    if (picked.length > TEST_ROOM) throw new JobRequestError(`поруч з обраним тест бере не більше ${TEST_ROOM} кадрів`);
    return picked;
  }

  /** Порожньо — прибрати з задачі: `undefined` не доживає до JSON стану. */
  private static textOf(raw: unknown, max: number, what: string): string | undefined {
    if (raw === null) return undefined;
    if (typeof raw !== "string") throw new JobRequestError(`${what} — це текст`);
    const text = raw.trim();
    if (text.length > max) throw new JobRequestError(`${what} довший за ${max} знаків`);
    return text || undefined;
  }

  /** Рядок напису — один рядок: переноси й подвійні пробіли моделі нічого не кажуть. */
  private static lineOf(raw: unknown, what: string): string | undefined {
    return ThumbActionsService.textOf(typeof raw === "string" ? raw.replace(/\s+/g, " ") : raw, LINE_MAX, what);
  }

  private static checkUpload(file: Upload | null): string {
    if (!file) throw new JobRequestError("потрібен файл у полі file");
    const ext = path.extname(file.name).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) throw new JobRequestError(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
    if (file.size > IMAGE_MAX_BYTES) throw new JobRequestError("файл більший за 25 МБ");
    return ext;
  }

  private static artifacts(json: string): Record<string, unknown> {
    return JSON.parse(json) as Record<string, unknown>;
  }

  /** Збій файлів — текстом людині, а не 500. */
  private static async guard<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof JobRequestError) throw error;
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
  }
}
