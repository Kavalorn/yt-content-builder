import type { LimitState } from "../limits/limit-schedule";

export type FailedJob = { id: string; title: string; createdAt: number };

/** Мінімум про задачі, потрібний, щоб продовжити їх після ліміту. */
export abstract class LimitedJobs {
  abstract failed(): FailedJob[];
  abstract limitState(jobId: string): LimitState;
  abstract patchLimitState(jobId: string, patch: LimitState): void;
  abstract enqueue(jobId: string): void;
}
