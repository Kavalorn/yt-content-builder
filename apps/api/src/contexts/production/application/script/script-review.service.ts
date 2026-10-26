import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists, readText, writeFile } from "../../../../platform/files";
import { ModelCallService, type CallContext, type ModelResult } from "../../../assistant/public-api";
import type { Job } from "../../domain/job";
import { ScriptReviewReply, type ScriptReview } from "../../domain/script-review";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";
import { ScriptReviewPrompt } from "../prompts/script-review";
import { ScriptEditService } from "./script-edit.service";
import { ScriptMeter } from "./script-meter";

const REVIEW_TIMEOUT_MS = 600_000;
/** Переписати — довше, ніж прочитати: модель видає весь текст наново. */
const FIX_TIMEOUT_MS = 900_000;
/** Текст до правки за оцінкою — поруч зі сценарієм: повернути його можна одним збереженням. */
const BEFORE_FIX = "script-en.before-fix.md";

/**
 * Оцінка сценарію як ролика для каналу — і переписування за вибраними
 * зауваженнями. Кнопками в картці кроку, а не кроком конвеєра: людина дивиться
 * на текст саме тут, поки крок чекає «далі».
 *
 * Модель — та, що пише сценарій у цій задачі: судити ремесло слабшою
 * означало б отримати слабші зауваження. Виклик іде з теки каналу — його
 * `CLAUDE.md` і є мірилом «для мого каналу».
 */
@Injectable()
export class ScriptReviewService {
  /** Задачі, над сценарієм яких модель уже працює: другий виклик лише спалив би ліміт. */
  private readonly busy = new Set<string>();

  constructor(
    private readonly calls: ModelCallService,
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
    private readonly edits: ScriptEditService,
    private readonly meter: ScriptMeter,
  ) {}

  /** Оцінити можна й пройдений сценарій: виправити — лише поки крок чекає. */
  async review(jobId: string): Promise<void> {
    const job = this.known(jobId);
    if (!this.steps.get(jobId, "script")) throw new JobRequestError("у задачі немає кроку сценарію", 404);
    const scriptPath = this.jobs.state(jobId).scriptPath;
    if (!scriptPath || !(await exists(scriptPath))) throw new JobRequestError("сценарію ще немає — оцінювати нічого", 409);

    const blocks = await this.meter.blocks(scriptPath);
    const res = await this.exclusive(job, "script-review", REVIEW_TIMEOUT_MS, "оцінюю сценарій", () =>
      ScriptReviewPrompt.review({ title: job.title, description: job.description, targetSec: job.target_sec, blocks }),
    );
    const parsed = ScriptReviewReply.parse(res.result);
    if (!parsed) throw new JobRequestError("модель не повернула оцінки — спробуйте ще раз");

    // Поки модель думала, крок могли переписати — тоді оцінка вже не про цей текст.
    const step = this.steps.get(jobId, "script");
    if (!step || step.status === "running" || step.status === "pending") {
      throw new JobRequestError("сценарій тим часом переписують — оцінка вже не про нього", 409);
    }
    const review: ScriptReview = { ...parsed, at: Date.now(), model: res.model };
    this.steps.setArtifacts(jobId, "script", { ...ScriptEditService.artifacts(step), review });
    this.journal.log(
      jobId,
      "script",
      `оцінка сценарію: ${review.score ?? "?"}/10, зауважень ${review.issues.length}${review.verdict ? ` — ${review.verdict}` : ""}`,
    );
    this.journal.stateChanged(jobId);
  }

  /**
   * Переписати за вибраними зауваженнями. Новий текст іде тим самим шляхом, що
   * й правка руками: у той самий файл і на той самий замір. Старий лягає поруч.
   */
  async fix(jobId: string, picked: unknown): Promise<void> {
    const job = this.known(jobId);
    const { step, scriptPath } = await this.edits.editable(jobId);
    const review = ScriptEditService.artifacts(step).review as ScriptReview | undefined;
    if (!review?.issues?.length) throw new JobRequestError("спершу оцініть сценарій", 409);
    const chosen = ScriptReviewReply.picked(picked, review);
    if (chosen.length === 0) throw new JobRequestError("виберіть, що виправити");

    const before = await readText(scriptPath);
    const blocks = await this.meter.blocks(scriptPath);
    const issues = chosen.map((i) => review.issues[i]!);
    const res = await this.exclusive(
      job,
      "script-fix",
      FIX_TIMEOUT_MS,
      `переписую сценарій за оцінкою: ${issues.map((x) => x.title).join("; ")}`,
      () => ScriptReviewPrompt.fix({ blocks, issues }),
    );
    const text = ScriptReviewReply.script(res.result);
    if (!text) throw new JobRequestError("модель не повернула виправленого тексту — сценарій лишився як був");

    const backup = path.join(path.dirname(scriptPath), BEFORE_FIX);
    await writeFile(backup, before);
    await this.edits.edit(jobId, text, {
      how: `за оцінкою (${chosen.length} з ${review.issues.length} зауважень)`,
      artifacts: { review: { ...review, fixedAt: Date.now(), fixed: chosen }, beforeFixPath: backup },
    });

    const after = (await this.meter.blocks(scriptPath)).length;
    if (after !== blocks.length && ScriptEditService.artifacts(step).sceneNotesPath) {
      this.journal.log(
        jobId,
        "script",
        `блоків було ${blocks.length}, стало ${after} — опис сцен писався під старий поділ, сцени зіставлять його за початком блоку`,
        "warn",
      );
    }
  }

  private async exclusive(
    job: Job,
    label: string,
    timeoutMs: number,
    start: string,
    prompt: () => string,
  ): Promise<ModelResult> {
    const jobId = job.id;
    if (this.busy.has(jobId)) throw new JobRequestError("модель уже працює над цим сценарієм — дочекайтесь", 409);
    this.busy.add(jobId);
    this.journal.log(jobId, "script", start);
    const ctx: CallContext = {
      jobId,
      key: "script",
      signal: AbortSignal.timeout(timeoutMs),
      cost: (usd: number) => this.jobs.addCost(jobId, "script", usd),
    };
    try {
      return await this.calls.call(ctx, label, null, {
        prompt: prompt(),
        profile: "script",
        needs: "text",
        tools: "none",
        // CLAUDE.md теки каналу — мірило: ніша, глядач і правила тексту.
        cwd: this.apps.ofJob(job).root,
        timeoutMs,
      });
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    } finally {
      this.busy.delete(jobId);
    }
  }

  private known(jobId: string): Job {
    const job = this.jobs.get(jobId);
    if (!job) throw new JobRequestError("немає такої задачі", 404);
    return job;
  }
}
