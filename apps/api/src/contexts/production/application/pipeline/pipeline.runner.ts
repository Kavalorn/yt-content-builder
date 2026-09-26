import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { GATED_STEPS, STEP_LANE, STEP_TITLES, type Lane } from "../../../../platform/config";
import { LimitError, ModelLimitService } from "../../../assistant/public-api";
import type { JobStep } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { JournalService } from "../journal/journal.service";
import { JobQueue } from "../queue/job-queue.service";
import { NeedsInput, PipelineStep, Stop, type StepContext } from "./pipeline-step";
import { StepContextFactory } from "./step-context.factory";

/** Кроки конвеєра в порядку виконання. */
export const PIPELINE_STEPS = Symbol("PIPELINE_STEPS");

/** Ставиться і тут, і маршрутом зупинки, коли процесу під кроком уже немає. */
export const STOPPED_BY_HAND = "зупинено вручну";

export type RunOutcome = "done" | "waiting" | "failed" | "cancelled" | "handoff";

/**
 * Конечний автомат конвеєра по кроках ОДНІЄЇ смуги: дійшовши до чужого
 * кроку, повертає `handoff`, і черга ставить задачу в наступну смугу. Пауза —
 * або після роботи (режим `confirm`), або до неї (`NeedsInput`, дорогий крок
 * без дозволу на запуск).
 */
@Injectable()
export class PipelineRunner implements OnModuleInit {
  constructor(
    @Inject(PIPELINE_STEPS) private readonly steps: PipelineStep[],
    private readonly jobs: JobRepository,
    private readonly jobSteps: JobStepRepository,
    private readonly journal: JournalService,
    private readonly limits: ModelLimitService,
    private readonly contexts: StepContextFactory,
    private readonly queue: JobQueue,
  ) {}

  onModuleInit(): void {
    this.queue.bindWorker((jobId, signal, lane) => this.run(jobId, signal, lane));
  }

  async run(jobId: string, signal: AbortSignal, lane: Lane): Promise<RunOutcome> {
    // Тести: задача стає в чергу, але конвеєр не рушає — інакше справжній `claude` на кожен прогін.
    if (process.env.YCB_NO_PIPELINE === "1") return "waiting";

    this.setJob(jobId, "running");
    for (const step of this.steps) {
      if (signal.aborted) return this.finish(jobId, "cancelled");

      const record = this.jobSteps.get(jobId, step.key);
      if (!record) {
        this.journal.log(jobId, step.key, `крок «${step.key}» не заведено в цій задачі — пропускаю`, "warn");
        continue;
      }
      if (record.status === "done" || record.status === "skipped") continue;
      // Після пропуску зробленого й ДО паузи: крок, що чекає людину, стає в чергу своєї смуги.
      if (STEP_LANE[step.key] !== lane) return "handoff";
      if (record.status === "waiting" || record.status === "awaiting_input") return this.finish(jobId, "waiting");

      const outcome = await this.runStep(step, record, signal);
      if (outcome) return outcome;
    }

    this.jobs.setStatus(jobId, "done");
    this.journal.log(jobId, null, "усі кроки пройдені");
    this.journal.stateChanged(jobId);
    return "done";
  }

  /** `null` — крок пройдено, можна далі. */
  private async runStep(step: PipelineStep, record: JobStep, signal: AbortSignal): Promise<RunOutcome | null> {
    const jobId = record.job_id;
    const title = STEP_TITLES[step.key];
    const ctx = this.contexts.create(jobId, step.key, record.mode, signal);
    // Ручний перезапуск (`redo`) переважує диск.
    const alreadyDone = record.redo === 0 && (await step.isDone(ctx));

    // Питати про рендер після рендеру пізно — дорогий крок просить дозволу ДО роботи.
    if (!alreadyDone && GATED_STEPS.includes(step.key) && record.mode === "confirm" && record.started_ok === 0) {
      this.journal.log(jobId, step.key, `${title}: чекаю дозволу на запуск`);
      return this.pause(jobId, step, "awaiting_input");
    }

    this.jobSteps.setStatus(jobId, step.key, "running");
    this.journal.stateChanged(jobId);

    try {
      if (alreadyDone) this.journal.log(jobId, step.key, `${title}: артефакти вже на місці, пропускаю`);
      else {
        this.journal.log(jobId, step.key, `${title}: почав`);
        await step.run(ctx);
      }
      this.jobSteps.clearRedo(jobId, step.key);
      // Крок пройшов — минулий ліміт більше нічого не означає.
      this.limits.clear(jobId);
    } catch (err) {
      return this.failed(step, ctx, err);
    }

    // Підтвердження — лише в того, хто ще нічого не відповідав на цьому кроці.
    if (record.mode === "confirm" && record.interacted === 0) {
      this.journal.log(jobId, step.key, `${title}: чекаю підтвердження`);
      return this.pause(jobId, step, "waiting");
    }

    this.jobSteps.setStatus(jobId, step.key, "done");
    this.journal.log(jobId, step.key, `${title}: готово`);
    this.journal.stateChanged(jobId);
    return null;
  }

  private failed(step: PipelineStep, ctx: StepContext, err: unknown): RunOutcome {
    const { jobId, signal } = ctx;
    const title = STEP_TITLES[step.key];

    if (err instanceof NeedsInput) {
      this.journal.log(jobId, step.key, `${title}: ${err.message}`, "warn");
      return this.pause(jobId, step, "awaiting_input");
    }

    if (signal.aborted) {
      // Зупинили САМЕ ЦЕЙ крок — лишаємо помітку й кнопку «перезапустити»; задачу — крок у `pending`.
      if (Stop.stepOf(signal) === step.key) {
        this.journal.log(jobId, step.key, `${title}: ${STOPPED_BY_HAND}`, "warn");
        this.jobSteps.setStatus(jobId, step.key, "failed", STOPPED_BY_HAND);
      } else {
        this.jobSteps.setStatus(jobId, step.key, "pending");
      }
      return this.finish(jobId, "cancelled");
    }

    const message = (err as Error).message ?? String(err);
    // Ліміт моделі — пауза з міткою «коли пробувати далі», а не поломка.
    if (err instanceof LimitError || LimitError.matches(message)) {
      const when = new Date(this.limits.mark(jobId, message)).toLocaleTimeString("uk-UA");
      this.journal.log(
        jobId,
        step.key,
        this.limits.autoResume()
          ? `${title}: ліміт моделі — спробую далі після ${when}`
          : `${title}: ліміт моделі. Автопродовження вимкнене — увімкніть його в налаштуваннях`,
        "warn",
      );
    } else {
      this.journal.log(jobId, step.key, `${title}: помилка — ${message}`, "error");
    }

    this.jobSteps.setStatus(jobId, step.key, "failed", message);
    this.jobs.setStatus(jobId, "failed", message);
    this.journal.stateChanged(jobId);
    return "failed";
  }

  private pause(jobId: string, step: PipelineStep, status: "waiting" | "awaiting_input"): RunOutcome {
    this.jobSteps.setStatus(jobId, step.key, status);
    return this.finish(jobId, "waiting");
  }

  private finish(jobId: string, outcome: "waiting" | "cancelled"): RunOutcome {
    this.setJob(jobId, outcome);
    return outcome;
  }

  private setJob(jobId: string, status: "running" | "waiting" | "cancelled"): void {
    this.jobs.setStatus(jobId, status);
    this.journal.stateChanged(jobId);
  }
}
