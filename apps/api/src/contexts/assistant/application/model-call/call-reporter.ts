import { Injectable } from "@nestjs/common";
import { JobJournal } from "../../domain/ports/job-journal.port";
import { AssistantPreferences } from "../preferences/assistant-preferences";
import { CallReport, type CallReportStart } from "./call-report";
import { LiveCallRegistry } from "./live-call.registry";

@Injectable()
export class CallReporter {
  constructor(
    private readonly liveCalls: LiveCallRegistry,
    private readonly journal: JobJournal,
    private readonly preferences: AssistantPreferences,
  ) {}

  open(start: CallReportStart): CallReport {
    const report = new CallReport(this.liveCalls, this.journal, this.preferences, start);
    report.opened();
    return report;
  }
}
