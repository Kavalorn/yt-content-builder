import { Injectable } from "@nestjs/common";
import { MUSIC_MODES } from "@ycb/contracts";
import { GATED_STEPS, STEP_KEYS, STEP_TITLES, type StepKey, type StepMode } from "../../../../platform/config";
import { ModelLimitService } from "../../../assistant/public-api";
import type { JobStep, MusicMode } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { JobRequestError } from "../jobs/job-request.error";
import { ScheduledStarts } from "../jobs/scheduled-starts.service";
import { JournalService } from "../journal/journal.service";
import { STOPPED_BY_HAND } from "../pipeline/pipeline.runner";
import { JobQueue } from "../queue/job-queue.service";

export type Approval = { step: StepKey; musicTrack?: string; musicMode?: MusicMode; musicDurationSec?: number };

/** Керування кроками: підтвердити, перезапустити, спинити, продовжити, режим. */
@Injectable()
export class StepControlService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly queue: JobQueue,
    private readonly journal: JournalService,
    private readonly limits: ModelLimitService,
    private readonly starts: ScheduledStarts,
  ) {}

  /**
   * Дві різні згоди одним маршрутом: «запускай» дорогий крок, що ще нічого не
   * робив, і «бачив, іди далі». Якби перша ставила `interacted`, крок після
   * рендеру більше не спинявся б.
   */
  approve(jobId: string, body: Approval): void {
    const step = this.steps.get(jobId, body?.step);
    if (!step) throw new JobRequestError("немає такого кроку", 404);
    if (step.status !== "waiting" && step.status !== "awaiting_input") {
      throw new JobRequestError(`крок у стані «${step.status}», підтверджувати нічого`);
    }
    if (body.musicMode !== undefined && !MUSIC_MODES.includes(body.musicMode)) {
      throw new JobRequestError(`невідомий режим музики «${String(body.musicMode)}»`);
    }
    const state = this.jobs.state(jobId);
    // Текст фрагмента вже новий, а звук ще старий: далі музика й сцени пішли б за ним.
    const edited = Object.keys(state.voiceEdits ?? {});
    if (body.step === "voice" && edited.length) {
      throw new JobRequestError(
        `змінені фрагменти ще не переозвучені: ${edited.map((id) => `#${id}`).join(", ")} — перегенеруйте або поверніть текст`,
        409,
      );
    }
    // Закрита задача про монетизацію вже не нагадає, а API її сам не ввімкне.
    if (body.step === "publish" && StepControlService.monetizationPending(step)) {
      throw new JobRequestError("монетизацію не позначено — увімкніть її в Studio або оберіть «без монетизації»", 409);
    }

    if (body.musicMode) this.jobs.patch(jobId, { music_mode: body.musicMode });
    if (body.musicTrack) this.jobs.patch(jobId, { music_track: body.musicTrack });
    if (body.musicDurationSec !== undefined) this.jobs.patch(jobId, { music_duration_sec: body.musicDurationSec });

    const startGate =
      step.status === "awaiting_input" && GATED_STEPS.includes(body.step) && step.mode === "confirm" && step.started_ok === 0;
    if (startGate) {
      this.steps.setStarted(jobId, body.step);
      this.steps.setStatus(jobId, body.step, "pending");
    } else {
      this.steps.setInteracted(jobId, body.step);
      // Крок, що ще не працював, повертається в чергу з відповіддю людини.
      this.steps.setStatus(jobId, body.step, step.status === "awaiting_input" ? "pending" : "done");
    }
    this.queue.enqueue(jobId);
  }

  /**
   * Те саме, що бачить панель: блок монетизації просить позначки. За
   * артефактами, а не за станом — у відео, викладених до монетизації, блоку
   * немає, і закривати їх нічого не заважає.
   */
  private static monetizationPending(step: JobStep): boolean {
    try {
      const artifacts = JSON.parse(step.artifacts_json) as { monetize?: { wanted?: boolean; at?: number | null } | null };
      return Boolean(artifacts.monetize?.wanted && !artifacts.monetize.at);
    } catch {
      return false;
    }
  }

  /** «Переписати» — прохання покликати модель наново, тож прийняте як є знімається. */
  retry(jobId: string, from: StepKey = "script"): void {
    if (!STEP_KEYS.includes(from)) throw new JobRequestError("невідомий крок");
    // Неіснуючий id дійшов би до черги й упав би на зовнішньому ключі.
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    if (STEP_KEYS.indexOf(from) <= STEP_KEYS.indexOf("scenes")) this.jobs.patchState(jobId, { scenesAccepted: undefined });
    // Переозвучка цілком накриває замовлений дубль окремого чанка.
    if (STEP_KEYS.indexOf(from) <= STEP_KEYS.indexOf("voice")) this.jobs.patchState(jobId, { voiceRegen: undefined });
    // Новий сценарій — нові блоки: позначки правок і галочки фрагментів стосувались старого.
    if (from === "script") this.jobs.patchState(jobId, { voiceEdits: undefined, voiceMarked: undefined });
    // «Перезапустити» опис сцен — написати інший: вставлений руками стає заготовкою моделі чи поля.
    if (from === "storyboard" && this.jobs.state(jobId).sceneNotesManual) {
      this.jobs.patchState(jobId, { sceneNotesManual: undefined, sceneNotesOwn: true });
    }
    this.steps.resetFrom(jobId, from);
    this.queue.enqueue(jobId);
    this.journal.stateChanged(jobId);
  }

  cancel(jobId: string): void {
    if (this.jobs.get(jobId)?.status === "scheduled") this.starts.drop(jobId);
    this.queue.cancel(jobId);
  }

  /**
   * З того самого місця: `isDone` кожного кроку сам розбереться за файлами.
   * Запланована — не чекаючи своєї години.
   */
  resume(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) throw new JobRequestError("немає такої задачі", 404);
    if (job.status === "done") throw new JobRequestError("задача вже пройдена", 409);
    if (job.status === "scheduled") return this.starts.startNow(jobId);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — почнеться сама", 409);
    // Далі задачу веде людина: інакше вартовий ліміту підняв би її вдруге.
    this.limits.clear(jobId);
    this.journal.log(jobId, null, "продовжую з того місця, де спинились");
    this.queue.enqueue(jobId);
  }

  /** Процесу під кроком немає (сервер перезапустили посеред кроку) — прибираємо хвіст рядка. */
  stop(jobId: string, key: StepKey): void {
    if (!STEP_KEYS.includes(key)) throw new JobRequestError("невідомий крок");
    const step = this.steps.get(jobId, key);
    if (!step) throw new JobRequestError("немає такого кроку", 404);
    if (step.status !== "running") throw new JobRequestError(`крок у стані «${step.status}», зупиняти нічого`);
    if (this.queue.stopStep(jobId, key)) return;

    this.journal.log(jobId, key, `${STEP_TITLES[key]}: ${STOPPED_BY_HAND}`, "warn");
    this.steps.setStatus(jobId, key, "failed", STOPPED_BY_HAND);
    this.queue.cancel(jobId);
  }

  /** Лише знімає помітку про обрив; `redo` навмисно не чіпається. */
  resumeStep(jobId: string, key: StepKey): void {
    if (!STEP_KEYS.includes(key)) throw new JobRequestError("невідомий крок");
    if (!this.jobs.get(jobId)) throw new JobRequestError("немає такої задачі", 404);
    const step = this.steps.get(jobId, key);
    if (!step) throw new JobRequestError("немає такого кроку", 404);
    if (step.status !== "failed") throw new JobRequestError(`крок у стані «${step.status}», продовжувати нічого`);
    if (this.queue.inFlight(jobId)) throw new JobRequestError("задача вже в черзі — крок почнеться сам", 409);

    this.steps.setStatus(jobId, key, "pending");
    this.journal.log(jobId, key, `${STEP_TITLES[key]}: продовжую з цього місця`);
    this.queue.enqueue(jobId);
  }

  setMode(jobId: string, key: StepKey, mode: StepMode | undefined): void {
    if (!STEP_KEYS.includes(key)) throw new JobRequestError("невідомий крок");
    if (mode !== "auto" && mode !== "confirm") throw new JobRequestError("режим auto або confirm");
    this.steps.setMode(jobId, key, mode);
    this.journal.stateChanged(jobId);
  }
}
