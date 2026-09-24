import { and, desc, eq, isNotNull, isNull, lte } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import { abTests } from "./schema";

/**
 * Сховище A/B-тестів. Лише рядки — що з ними робити, вирішує застосунок.
 */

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

type Stored = typeof abTests.$inferSelect;

/** Пошкоджений JSON однієї колонки не має валити весь список. */
function parsed<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const rowOf = (stored: Stored): AbTestRow => ({
  videoId: stored.videoId,
  jobId: stored.jobId,
  channelId: stored.channelId,
  createdAt: stored.createdAt,
  thumbs: parsed<AbThumbRow[]>(stored.thumbsJson, []),
  titles: parsed<string[]>(stored.titlesJson, []),
  launchedAt: stored.launchedAt,
  checkedAt: stored.checkedAt,
  problem: stored.problem,
  decidedAt: stored.decidedAt,
  keptThumb: stored.keptThumb,
  keptTitle: stored.keptTitle,
});

/**
 * Набір для відео — новий або замість старого.
 *
 * Замість, а не поруч: ключ — відео, і другий набір для того самого відео
 * буває лише тоді, коли крок публікації пройшов ще раз після збою, вже маючи
 * id. Тоді правдивий той, що зібрано останнім.
 */
export function saveAbTest(row: AbTestRow): void {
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
  db.insert(abTests)
    .values(values)
    .onConflictDoUpdate({ target: abTests.videoId, set: values })
    .run();
}

export function abTestRow(videoId: string): AbTestRow | null {
  const stored = db.select().from(abTests).where(eq(abTests.videoId, videoId)).get();
  return stored ? rowOf(stored) : null;
}

/** Усі тести, найсвіжіші перші. */
export function abTestRows(): AbTestRow[] {
  return db.select().from(abTests).orderBy(desc(abTests.createdAt)).all().map(rowOf);
}

/**
 * Тести, чий час підбити підсумок уже настав: запущені, ще без підсумку, а
 * запуск був раніше за `launchedBefore`.
 */
export function abTestsLaunchedBefore(launchedBefore: number): AbTestRow[] {
  return db
    .select()
    .from(abTests)
    .where(
      and(
        isNotNull(abTests.launchedAt),
        isNull(abTests.decidedAt),
        lte(abTests.launchedAt, launchedBefore),
      ),
    )
    .all()
    .map(rowOf);
}

export type AbTestPatch = Partial<
  Pick<
    AbTestRow,
    "launchedAt" | "checkedAt" | "problem" | "decidedAt" | "keptThumb" | "keptTitle"
  >
>;

export function patchAbTest(videoId: string, patch: AbTestPatch): void {
  if (Object.keys(patch).length === 0) return;
  db.update(abTests).set(patch).where(eq(abTests.videoId, videoId)).run();
}
