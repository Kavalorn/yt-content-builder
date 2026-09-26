import { Injectable } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";
import type { StepKey } from "../../../../platform/config";
import { JobJournal, type JournalLevel } from "../../../assistant/public-api";
import { publish, publishLive, publishStateChange } from "../../application/journal";

@Injectable()
export class ProductionJobJournal extends JobJournal {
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
