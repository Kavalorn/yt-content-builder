import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, gt } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { JobEvent, LogLevel } from "../../domain/job";
import { events } from "./schema";

@Injectable()
export class JobEventRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  add(jobId: string, stepKey: string | null, message: string, level: LogLevel = "info"): JobEvent {
    const ts = Date.now();
    const id = this.db.insert(events).values({ jobId, stepKey, ts, level, message }).returning({ id: events.id }).get()!.id;
    return { id, job_id: jobId, step_key: stepKey, ts, level, message };
  }

  /**
   * Хвіст, а не початок: за рендер набігають тисячі подій, і ліміт із голови
   * назавжди лишав би стрічку в минулому. Повертається в хронологічному порядку.
   */
  list(jobId: string, afterId = 0, limit = 2000): JobEvent[] {
    return this.db
      .select()
      .from(events)
      .where(and(eq(events.jobId, jobId), gt(events.id, afterId)))
      .orderBy(desc(events.id))
      .limit(limit)
      .all()
      .reverse()
      .map((r) => ({ id: r.id, job_id: r.jobId, step_key: r.stepKey, ts: r.ts, level: r.level as LogLevel, message: r.message }));
  }
}
