import { Injectable } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";
import type { StepKey } from "../../../../platform/config";
import { publish, publishLive, publishStateChange } from "../../../production/public-api";
import type { JobJournal, JournalLevel } from "../../domain/ports/job-journal.port";

@Injectable()
export class ProductionJobJournal implements JobJournal {
  log(jobId: string, stepKey: StepKey | null, message: string, level: JournalLevel = "info"): void {
    publish(jobId, stepKey, message, level);
  }

  publishLive(jobId: string, call: LiveCall | null): void {
    publishLive(jobId, call);
  }

  stateChanged(jobId: string): void {
    publishStateChange(jobId);
  }
}
