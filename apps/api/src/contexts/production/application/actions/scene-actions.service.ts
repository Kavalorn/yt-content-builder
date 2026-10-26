import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { STEP_TITLES } from "../../../../platform/config";
import { exists, writeFile } from "../../../../platform/files";
import { IMAGE_EXTS, IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import { ModelLimitService } from "../../../assistant/public-api";
import type { Job, JobState } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JobRequestError } from "../jobs/job-request.error";
import { JournalService } from "../journal/journal.service";
import { ProfileChoices } from "../profiles/profile-choices.service";
import { JobQueue } from "../queue/job-queue.service";

const FIX_MAX = 4000;

export type FixInput = {
  notes?: unknown;
  model?: unknown;
  provider?: unknown;
  effort?: unknown;
  /** У multipart «так» приїжджає рядком. */
  confirmPaid?: unknown;
};

/** Композиція сцен: прийняти як є або замовити правку словами (зі знімком екрана). */
@Injectable()
export class SceneActionsService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
    private readonly choices: ProfileChoices,
    private readonly limits: ModelLimitService,
  ) {}

  /**
   * Прийняття не оголошує крок готовим — лише забороняє виклики: збірка й
   * реєстрація так само перевіряються. Замовлена правка тут згорає — це протилежне прохання.
   */
  async accept(jobId: string): Promise<void> {
    const job = this.known(jobId);
    const step = this.steps.get(jobId, "scenes");
    if (!step) throw new JobRequestError("крок не заведено в цій задачі", 404);
    if (step.status === "running") throw new JobRequestError("крок саме працює — спершу зупиніть його", 409);
    if (step.status === "done") throw new JobRequestError("крок уже пройдено", 409);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — крок почнеться сам", 409);
    if (!(await this.hasComposition(job))) throw new JobRequestError("композиції ще немає — приймати нема чого", 409);

    const pending = this.jobs.state(jobId).scenesFix;
    if (pending) this.journal.log(jobId, "scenes", `знімаю замовлену правку: ${pending}`, "warn");
    this.jobs.patchState(jobId, {
      scenesAccepted: true,
      scenesFix: undefined,
      scenesFixShot: undefined,
      scenesFixProfile: undefined,
      scenesRepair: undefined,
    });
    // Рішення «без моделі» вже прийняте — мітка ліміту ні до чого.
    this.limits.clear(jobId);

    this.steps.setStatus(jobId, "scenes", "pending");
    this.journal.log(jobId, "scenes", `${STEP_TITLES.scenes}: приймаю як є — доводжу крок без моделі`);
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  /**
   * Правка йде на моделі кроку, якщо людина не обрала іншої: дрібна вона
   * лише за кількістю ходів. Після правки крок спиняється на перегляді, навіть на «авто».
   */
  async requestFix(jobId: string, input: FixInput, shotFile: Upload | null): Promise<void> {
    const job = this.known(jobId);
    if (!this.steps.get(jobId, "scenes")) throw new JobRequestError("крок не заведено в цій задачі", 404);
    if (this.queue.isRunning(jobId)) throw new JobRequestError("задача працює — дочекайтесь або зупиніть її", 409);

    const notes = typeof input?.notes === "string" ? input.notes.trim() : "";
    if (!notes) throw new JobRequestError("напишіть, що саме виправити");
    if (notes.length > FIX_MAX) throw new JobRequestError(`правка довша за ${FIX_MAX} символів — розбийте на кілька`);

    const profile = await this.fixProfile(input);
    if (shotFile) SceneActionsService.checkImage(shotFile, "знімок");
    if (!(await this.hasComposition(job))) {
      throw new JobRequestError("композиції ще немає — спершу пройдіть крок «Сцени Remotion»", 409);
    }

    const shot = shotFile && job.slug ? await this.saveShot(job, shotFile) : undefined;
    this.jobs.patchState(jobId, { scenesFix: notes, scenesFixShot: shot, scenesFixProfile: profile, scenesAccepted: undefined });
    this.steps.setMode(jobId, "scenes", "confirm");
    this.steps.resetFrom(jobId, "scenes");
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  /**
   * «Виправити» на збої кроку: помилку, з якою крок упав, отримує модель
   * кроку з промптом лагодження. Текст береться з журналу кроку тут, а не з
   * панелі: лагодять те, що справді сталося. Режим кроку не міняється —
   * людина просила полагодити, а не зупинитись на перегляді.
   */
  async requestRepair(jobId: string): Promise<void> {
    const job = this.known(jobId);
    const step = this.steps.get(jobId, "scenes");
    if (!step) throw new JobRequestError("крок не заведено в цій задачі", 404);
    if (this.queue.isRunning(jobId)) throw new JobRequestError("задача працює — дочекайтесь або зупиніть її", 409);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — крок почнеться сам", 409);
    if (step.status !== "failed" || !step.error) throw new JobRequestError("крок не падав — лагодити нема чого", 409);
    if (!(await this.hasComposition(job))) {
      throw new JobRequestError("композиції ще немає — лагодити нема чого, крок треба пройти заново", 409);
    }

    this.jobs.patchState(jobId, { scenesRepair: step.error, scenesAccepted: undefined });
    this.steps.resetFrom(jobId, "scenes");
    this.journal.log(jobId, "scenes", `${STEP_TITLES.scenes}: лагоджу за помилкою — модель отримає її текст`);
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  private async fixProfile(input: FixInput): Promise<JobState["scenesFixProfile"]> {
    const model = typeof input?.model === "string" ? input.model.trim() : "";
    if (!model) return undefined;
    const wanted = await this.choices.sanitize(
      { scenes: { provider: input.provider, model, effort: input.effort } },
      { confirmPaid: input.confirmPaid === true || input.confirmPaid === "true" },
    );
    if (!wanted.ok) throw new JobRequestError(wanted.error, wanted.status);
    const checked = wanted.value.scenes;
    return checked?.model ? { provider: checked.provider, model: checked.model, effort: checked.effort ?? null } : undefined;
  }

  /** Знімок — поруч із вихідним господарством відео, а не в `src/`: там живе лише те, що збирає Remotion. */
  private async saveShot(job: Job, file: Upload): Promise<string> {
    const dir = path.join(this.apps.ofJob(job).out, "fixes", job.slug!);
    const target = path.join(dir, `fix-${Date.now()}${path.extname(file.name).toLowerCase()}`);
    try {
      await mkdir(dir, { recursive: true });
      await writeFile(target, file.bytes);
      return target;
    } catch (error) {
      throw new JobRequestError(error instanceof Error ? error.message : String(error));
    }
  }

  private async hasComposition(job: Job): Promise<boolean> {
    return Boolean(job.slug && (await exists(path.join(this.apps.ofJob(job).src, job.slug, "Main.tsx"))));
  }

  private known(jobId: string): Job {
    const job = this.jobs.get(jobId);
    if (!job) throw new JobRequestError("немає такої задачі", 404);
    return job;
  }

  static checkImage(file: Upload, what: string): void {
    const ext = path.extname(file.name).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) throw new JobRequestError(`${what} має бути ${IMAGE_EXTS.join(", ")}`);
    if (file.size > IMAGE_MAX_BYTES) throw new JobRequestError(`${what} більший за 25 МБ`);
  }
}
