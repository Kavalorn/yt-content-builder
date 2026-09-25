import { Inject, Injectable } from "@nestjs/common";
import { eq, sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { CallLogRepository, CallLogRow, CallRecord } from "../../domain/ports/call-log.port";
import { claudeCalls } from "./schema";

@Injectable()
export class DrizzleCallLogRepository implements CallLogRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  record(call: CallRecord): void {
    this.db
      .insert(claudeCalls)
      .values({ ...call, ts: Date.now() })
      .run();
  }

  /** Імена полів — як у таблиці: рядок їде в інтерфейс без перекладу. */
  listByJob(jobId: string): CallLogRow[] {
    return this.db
      .select({
        id: claudeCalls.id,
        job_id: claudeCalls.jobId,
        step_key: claudeCalls.stepKey,
        label: claudeCalls.label,
        session_id: claudeCalls.sessionId,
        resumed: claudeCalls.resumed,
        provider: claudeCalls.provider,
        model: claudeCalls.model,
        ts: claudeCalls.ts,
        duration_ms: claudeCalls.durationMs,
        cost_usd: claudeCalls.costUsd,
        num_turns: claudeCalls.numTurns,
        in_tokens: claudeCalls.inTokens,
        out_tokens: claudeCalls.outTokens,
        cache_write: claudeCalls.cacheWrite,
        cache_read: claudeCalls.cacheRead,
      })
      .from(claudeCalls)
      .where(eq(claudeCalls.jobId, jobId))
      .orderBy(claudeCalls.id)
      .all() as CallLogRow[];
  }

  hasSession(sessionId: string): boolean {
    const row = this.db
      .select({ n: sql<number>`count(*)` })
      .from(claudeCalls)
      .where(eq(claudeCalls.sessionId, sessionId))
      .get();
    return (row?.n ?? 0) > 0;
  }
}
