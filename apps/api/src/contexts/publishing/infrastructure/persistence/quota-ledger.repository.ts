import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, isNull, lt, sql, type SQL } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { EXHAUSTED, QUOTA_COSTS, QuotaDay, type QuotaOp } from "../../domain/quota";
import { youtubeQuota } from "./schema";

export type QuotaCharge = {
  /** `null` — спільний проєкт. */
  project?: string | null;
  jobId?: string | null;
  /** Лишається й після видалення задачі. */
  note?: string | null;
  /** Інша, ніж «зараз», буває лише при догоні вже відомих витрат. */
  at?: number;
};

export type QuotaRow = typeof youtubeQuota.$inferSelect;

/** Книга витрат квоти — кожне власне звернення з ціною, по проєктах. */
@Injectable()
export class QuotaLedger {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Списується після відповіді Google: відмова через саму квоту нічого не коштує. */
  charge(op: QuotaOp, spend: QuotaCharge = {}): number {
    const cost = QUOTA_COSTS[op];
    const ts = spend.at ?? Date.now();
    this.db
      .insert(youtubeQuota)
      .values({ ts, day: QuotaDay.of(ts), op, cost, jobId: spend.jobId ?? null, note: spend.note ?? null, project: spend.project ?? null })
      .run();
    return cost;
  }

  /** Наш підрахунок відстав від дійсності — далі «вичерпано» за фактом. */
  markExhausted(note?: string | null, project: string | null = null): void {
    this.db
      .insert(youtubeQuota)
      .values({ ts: Date.now(), day: QuotaDay.of(), op: EXHAUSTED, cost: 0, jobId: null, note: note ?? null, project })
      .run();
  }

  entries(project: string | null, day: string, limit: number): QuotaRow[] {
    return this.db
      .select()
      .from(youtubeQuota)
      .where(and(QuotaLedger.ofProject(project), eq(youtubeQuota.day, day)))
      .orderBy(desc(youtubeQuota.id))
      .limit(limit)
      .all();
  }

  spent(project: string | null, day: string): number {
    return (
      this.db
        .select({ total: sql<number | null>`sum(${youtubeQuota.cost})` })
        .from(youtubeQuota)
        .where(and(QuotaLedger.ofProject(project), eq(youtubeQuota.day, day)))
        .get()?.total ?? 0
    );
  }

  exhausted(project: string | null, day: string): boolean {
    return Boolean(
      this.db
        .select({ n: sql<number>`count(*)` })
        .from(youtubeQuota)
        .where(and(QuotaLedger.ofProject(project), eq(youtubeQuota.day, day), eq(youtubeQuota.op, EXHAUSTED)))
        .get()?.n,
    );
  }

  history(project: string | null, before: string, days: number): { day: string; spent: number }[] {
    return this.db
      .select({ day: youtubeQuota.day, spent: sql<number>`sum(${youtubeQuota.cost})` })
      .from(youtubeQuota)
      .where(and(QuotaLedger.ofProject(project), lt(youtubeQuota.day, before)))
      .groupBy(youtubeQuota.day)
      .orderBy(desc(youtubeQuota.day))
      .limit(days)
      .all();
  }

  transaction(work: () => void): void {
    this.db.transaction(work);
  }

  /** Спільний — це записи без проєкту. */
  private static ofProject(project: string | null): SQL {
    return project === null ? isNull(youtubeQuota.project) : eq(youtubeQuota.project, project);
  }
}
