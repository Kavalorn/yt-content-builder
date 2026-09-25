import type { LiveCall } from "@ycb/contracts";
import type { StepKey } from "../../../../platform/config";

export type JournalLevel = "info" | "warn" | "error" | "talk";

/** Журнал і жива стрічка задачі — належать виробництву. */
export abstract class JobJournal {
  abstract log(jobId: string, stepKey: StepKey | null, message: string, level?: JournalLevel): void;
  abstract publishLive(jobId: string, call: LiveCall | null): void;
  abstract stateChanged(jobId: string): void;
}
