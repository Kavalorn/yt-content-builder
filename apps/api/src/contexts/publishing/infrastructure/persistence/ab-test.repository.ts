import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, isNotNull, isNull, lte } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { abTests } from "./schema";

export type AbThumbRow = { path: string; print: string | null };

export type AbTestRow = {
  videoId: string;
  jobId: string;
  channelId: string;
  createdAt: number;
  thumbs: AbThumbRow[];
  titles: string[];
  launchedAt: number | null;
  checkedAt: number | null;
  problem: string | null;
  decidedAt: number | null;
  keptThumb: number | null;
  keptTitle: number | null;
};

export type AbTestPatch = Partial<
  Pick<AbTestRow, "thumbs" | "titles" | "launchedAt" | "checkedAt" | "problem" | "decidedAt" | "keptThumb" | "keptTitle">
>;

type Stored = typeof abTests.$inferSelect;

@Injectable()
export class AbTestRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Ключ — відео: другий набір буває лише після повтору кроку, і правдивий останній. */
  save(row: AbTestRow): void {
    const values = {
      videoId: row.videoId,
      jobId: row.jobId,
      channelId: row.channelId,
      createdAt: row.createdAt,
      thumbsJson: JSON.stringify(row.thumbs),
      titlesJson: JSON.stringify(row.titles),
      launchedAt: row.launchedAt,
      checkedAt: row.checkedAt,
      problem: row.problem,
      decidedAt: row.decidedAt,
      keptThumb: row.keptThumb,
      keptTitle: row.keptTitle,
    };
    this.db.insert(abTests).values(values).onConflictDoUpdate({ target: abTests.videoId, set: values }).run();
  }

  get(videoId: string): AbTestRow | null {
    const stored = this.db.select().from(abTests).where(eq(abTests.videoId, videoId)).get();
    return stored ? AbTestRepository.rowOf(stored) : null;
  }

  /** Найсвіжіші перші. */
  list(): AbTestRow[] {
    return this.db.select().from(abTests).orderBy(desc(abTests.createdAt)).all().map(AbTestRepository.rowOf);
  }

  /** Запущені, ще без підсумку, запуск раніше за `launchedBefore`. */
  launchedBefore(launchedBefore: number): AbTestRow[] {
    return this.db
      .select()
      .from(abTests)
      .where(and(isNotNull(abTests.launchedAt), isNull(abTests.decidedAt), lte(abTests.launchedAt, launchedBefore)))
      .all()
      .map(AbTestRepository.rowOf);
  }

  patch(videoId: string, patch: AbTestPatch): void {
    const { thumbs, titles, ...rest } = patch;
    const values = {
      ...rest,
      ...(thumbs && { thumbsJson: JSON.stringify(thumbs) }),
      ...(titles && { titlesJson: JSON.stringify(titles) }),
    };
    if (Object.keys(values).length === 0) return;
    this.db.update(abTests).set(values).where(eq(abTests.videoId, videoId)).run();
  }

  private static rowOf(stored: Stored): AbTestRow {
    return {
      videoId: stored.videoId,
      jobId: stored.jobId,
      channelId: stored.channelId,
      createdAt: stored.createdAt,
      thumbs: AbTestRepository.parsed<AbThumbRow[]>(stored.thumbsJson, []),
      titles: AbTestRepository.parsed<string[]>(stored.titlesJson, []),
      launchedAt: stored.launchedAt,
      checkedAt: stored.checkedAt,
      problem: stored.problem,
      decidedAt: stored.decidedAt,
      keptThumb: stored.keptThumb,
      keptTitle: stored.keptTitle,
    };
  }

  /** Пошкоджений JSON однієї колонки не має валити весь список. */
  private static parsed<T>(raw: string, fallback: T): T {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
}
