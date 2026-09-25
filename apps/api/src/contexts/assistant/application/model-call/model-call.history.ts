import { Injectable } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";
import { CallLogRepository, type CallLogRow } from "../../domain/ports/call-log.port";
import { LiveCallRegistry } from "./live-call.registry";

/** Що модель робить у задачі зараз і що вже зробила — для картки задачі. */
@Injectable()
export class ModelCallHistory {
  constructor(
    private readonly liveCalls: LiveCallRegistry,
    private readonly callLog: CallLogRepository,
  ) {}

  live(jobId: string): LiveCall | null {
    return this.liveCalls.get(jobId);
  }

  calls(jobId: string): CallLogRow[] {
    return this.callLog.listByJob(jobId);
  }
}
