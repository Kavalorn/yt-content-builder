import { Injectable } from "@nestjs/common";
import { LimitedJobs, type FailedJob, type LimitState } from "../../../assistant/public-api";
import { enqueue } from "../../application/queue";
import { getState, listJobs, patchState } from "../persistence/jobs.repository";

@Injectable()
export class ProductionLimitedJobs extends LimitedJobs {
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
