import { Injectable } from "@nestjs/common";
import type { Job, JobState, JobStep } from "../../domain/job";
import { JobRepository } from "../../infrastructure/persistence/job.repository";
import { JobStepRepository } from "../../infrastructure/persistence/job-step.repository";
import { EstimateService } from "../estimate.service";
import { JobQueue } from "../queue/job-queue.service";
import { JobViews } from "./job-views.service";

type PulseView = ReturnType<QueuePulse["view"]>;

/**
 * Уся черга одним знімком: хто працює, хто за ним і коли це скінчиться. Слот
 * один, тож черга справді додається; задачі, що чекають людину, у суму не
 * входять — вони тримають не слот, а увагу. Час рахує вкладка: назовні — мітка.
 */
@Injectable()
export class QueuePulse {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
    private readonly estimates: EstimateService,
    private readonly queue: JobQueue,
  ) {}

  pulse() {
    const now = Date.now();
    const jobs = new Map(this.jobs.list().map((job) => [job.id, job]));
    let ahead = 0;
    const stack = (view: PulseView) => {
      const startsInSec = ahead;
      ahead += view.leftSec ?? 0;
      return { ...view, startsInSec, etaAt: view.leftSec === null ? null : now + ahead * 1000 };
    };

    const runningId = this.queue.currentJob();
    const runningJob = runningId ? jobs.get(runningId) : undefined;
    const running = runningJob ? stack(this.view(runningJob, now)) : null;
    const queue = this.queue
      .queued()
      .map((id) => jobs.get(id))
      .filter((job): job is Job => job !== undefined)
      .map((job) => stack(this.view(job, now)));

    const inQueue = new Set([runningId, ...queue.map((v) => v.id)]);
    const blocked = [...jobs.values()]
      .filter((job) => job.status === "waiting" && !inQueue.has(job.id))
      .map((job) => ({ ...this.view(job, now), startsInSec: null, etaAt: null }));

    const idle = running === null && queue.length === 0;
    return {
      now,
      running,
      queue,
      blocked,
      totalLeftSec: idle ? null : ahead,
      etaAt: idle ? null : now + ahead * 1000,
    };
  }

  private view(job: Job, now: number) {
    const state = JSON.parse(job.state_json) as JobState;
    const steps = this.steps.list(job.id);
    const est = this.estimates.forJob(job, state, JobViews.done(steps));
    const busy = QueuePulse.busyStep(steps);
    const stat = busy ? est.steps.find((s) => s.key === busy.key) : undefined;
    // `worked_ms` — минулі заходи; поточний — від мітки.
    const ranMs = busy === null ? 0 : busy.worked_ms + (busy.status === "running" && busy.started_at ? now - busy.started_at : 0);
    // Крок, що переріс медіану, — «ось-ось», а не «мало б скінчитись годину тому».
    const leftSec = est.leftSec === null ? null : Math.max(0, Math.round(est.leftSec - ranMs / 1000));

    return {
      id: job.id,
      title: job.title,
      status: job.status,
      queue: this.queue.slotOf(job.id),
      step: busy
        ? {
            key: busy.key,
            status: busy.status,
            startedAt: busy.status === "running" ? busy.started_at : null,
            workedMs: busy.worked_ms,
            ranMs,
            expectedSec: stat?.estimateSec ?? null,
            runs: stat?.runs ?? 0,
          }
        : null,
      leftSec,
      needsYou: busy ? busy.status === "waiting" || busy.status === "awaiting_input" : false,
    };
  }

  /** Робота важливіша за паузу на людині, обидві — за впалий крок; останнім — перший незроблений. */
  private static busyStep(steps: JobStep[]): JobStep | null {
    return (
      steps.find((s) => s.status === "running") ??
      steps.find((s) => s.status === "waiting" || s.status === "awaiting_input") ??
      steps.find((s) => s.status === "failed") ??
      steps.find((s) => s.status === "pending") ??
      null
    );
  }
}
