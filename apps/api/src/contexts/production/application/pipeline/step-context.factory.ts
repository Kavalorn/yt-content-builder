import { Injectable } from "@nestjs/common";
import type { StepKey, StepMode } from "../../../../platform/config";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import { JournalService } from "../journal/journal.service";
import type { StepContext } from "./pipeline-step";

/**
 * Remotion звітує про кожен кадр — тисячі подій за рендер. У стрічку йде не
 * частіше раза на дві секунди, плюс завжди останнє.
 */
const PROGRESS_INTERVAL_MS = 2000;

@Injectable()
export class StepContextFactory {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly journal: JournalService,
    private readonly apps: VideoAppDirectory,
  ) {}

  create(jobId: string, key: StepKey, mode: StepMode, signal: AbortSignal): StepContext {
    const job = this.jobs.get(jobId)!;
    const { jobs, steps, journal } = this;
    let lastProgressAt = 0;

    return {
      job,
      jobId,
      app: this.apps.ofJob(job),
      key,
      mode,
      signal,
      state: jobs.state(jobId),
      patch(patch) {
        this.state = jobs.patchState(jobId, patch);
      },
      log(message, level = "info") {
        journal.log(jobId, key, message, level);
      },
      progress(p) {
        const now = Date.now();
        const last = p.total > 0 && p.done >= p.total;
        if (!last && now - lastProgressAt < PROGRESS_INTERVAL_MS) return;
        lastProgressAt = now;
        journal.log(jobId, key, `▸ ${StepContextFactory.progressText(p)}`, "progress" as "info");
      },
      cost(usd) {
        jobs.addCost(jobId, key, usd);
      },
      setArtifacts(artifacts) {
        steps.setArtifacts(jobId, key, artifacts);
      },
    };
  }

  private static progressText(p: { done: number; total: number; etaSec?: number; message?: string }): string {
    const parts = [`${p.done}/${p.total}`];
    if (p.message) parts.push(p.message);
    if (p.etaSec !== undefined && p.etaSec > 0) parts.push(`лишилось ~${Math.round(p.etaSec / 60)} хв`);
    return parts.join(" · ");
  }
}
