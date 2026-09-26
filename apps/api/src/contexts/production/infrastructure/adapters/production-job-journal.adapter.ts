import { Injectable } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";
import type { StepKey } from "../../../../platform/config";
import { JobJournal, type JournalLevel } from "../../../assistant/public-api";
import { JournalService } from "../../application/journal/journal.service";

@Injectable()
export class ProductionJobJournal extends JobJournal {
  constructor(private readonly journal: JournalService) {
    super();
  }

  log(jobId: string, stepKey: StepKey | null, message: string, level: JournalLevel = "info"): void {
    this.journal.log(jobId, stepKey, message, level);
  }

  publishLive(jobId: string, call: LiveCall | null): void {
    this.journal.live(jobId, call);
  }

  stateChanged(jobId: string): void {
    this.journal.stateChanged(jobId);
  }
}
