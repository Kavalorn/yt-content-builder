import { eq, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import { claudeCalls } from "./schema";
import type { CallLog, CallRecord, CallRow } from "../../domain/ports/call-log.port";

/**
 * Книга викликів у таблиці `claude_calls`.
 *
 * Назви полів назовні — такі, як у базі (`job_id`, `cost_usd`), бо цей рядок
 * їде в інтерфейс без перекладу: панель «куди пішли токени» читає саме ці
 * імена. Перейменувати їх — окрема робота, і робити її мимохідь, разом із
 * переїздом у контекст, не варто.
 */
export class DrizzleCallLogRepository implements CallLog {
  record(call: CallRecord): void {
    db.insert(claudeCalls)
      .values({
        jobId: call.jobId,
        stepKey: call.stepKey,
        label: call.label,
        sessionId: call.sessionId,
        provider: call.provider,
        model: call.model,
        ts: Date.now(),
        durationMs: call.durationMs,
        costUsd: call.costUsd,
        numTurns: call.numTurns,
        inTokens: call.inTokens,
        outTokens: call.outTokens,
        cacheWrite: call.cacheWrite,
        cacheRead: call.cacheRead,
      })
      .run();
  }

  list(jobId: string): CallRow[] {
    // Порядок полів — як у таблиці: цей об'єкт лягає у відповідь як є.
    return db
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
      .all() as unknown as CallRow[];
  }

  knowsSession(sessionId: string): boolean {
    const row = db
      .select({ n: sql<number>`count(*)` })
      .from(claudeCalls)
      .where(eq(claudeCalls.sessionId, sessionId))
      .get();
    return (row?.n ?? 0) > 0;
  }
}
