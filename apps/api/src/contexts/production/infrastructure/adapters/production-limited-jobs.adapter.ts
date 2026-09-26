import { Injectable } from "@nestjs/common";
import { LimitedJobs, type FailedJob, type LimitState } from "../../../assistant/public-api";
import { JobQueue } from "../../application/queue/job-queue.service";
import { JobRepository } from "../persistence/job.repository";

@Injectable()
export class ProductionLimitedJobs extends LimitedJobs {
  constructor(
    private readonly jobs: JobRepository,
    private readonly queue: JobQueue,
  ) {
    super();
  }

  failed(): FailedJob[] {
    return this.jobs
      .list()
      .filter((job) => job.status === "failed")
      .map((job) => ({ id: job.id, title: job.title, createdAt: job.created_at }));
  }

  limitState(jobId: string): LimitState {
    return this.jobs.state(jobId);
  }

  patchLimitState(jobId: string, patch: LimitState): void {
    this.jobs.patchState(jobId, patch);
  }

  enqueue(jobId: string): void {
    this.queue.enqueue(jobId);
  }
}
