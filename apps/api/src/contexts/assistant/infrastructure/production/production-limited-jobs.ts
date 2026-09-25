import { Injectable } from "@nestjs/common";
import { enqueue, getState, listJobs, patchState } from "../../../production/public-api";
import type { LimitState } from "../../domain/limits/limit-schedule";
import type { FailedJob, LimitedJobs } from "../../domain/ports/limited-jobs.port";

@Injectable()
export class ProductionLimitedJobs implements LimitedJobs {
  failed(): FailedJob[] {
    return listJobs()
      .filter((job) => job.status === "failed")
      .map((job) => ({ id: job.id, title: job.title, createdAt: job.created_at }));
  }

  limitState(jobId: string): LimitState {
    return getState(jobId);
  }

  patchLimitState(jobId: string, patch: LimitState): void {
    patchState(jobId, patch);
  }

  enqueue(jobId: string): void {
    enqueue(jobId);
  }
}
