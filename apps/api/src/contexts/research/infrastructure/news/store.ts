import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import {
  newsSources,
  newsStories,
  newsSweeps,
} from "../persistence/schema";

/**
 * Пам'ять стрічки джерел.
 *
 * Влаштовано навмисно так само, як пам'ять трендів: джерела з медіаною,
 * матеріали з попереднім заміром, історія обходів. Це не копіювання заради
 * симетрії — питання справді те саме. «Тисяча балів» на Hacker News і «сто
 * двадцять» на Lobsters означають одне: незвично багато для цього місця.
 */

export type SourceKind = "hn" | "lobsters" | "rss" | "github";

export type SourceRow = typeof newsSources.$inferSelect;
export type StoryRow = typeof newsStories.$inferSelect;
export type NewsSweepRow = typeof newsSweeps.$inferSelect;

// ── джерела ─────────────────────────────────────────────────────────────────

export const listSources = (): SourceRow[] =>
  db.select().from(newsSources).orderBy(newsSources.addedAt).all();

export const getSource = (id: string): SourceRow | null =>
  db.select().from(newsSources).where(eq(newsSources.id, id)).get() ?? null;

export function addSource(input: {
  id: string;
  kind: SourceKind;
  title: string;
  url?: string;
  at?: number;
}) {
  db.insert(newsSources)
    .values({
      id: input.id,
      kind: input.kind,
      title: input.title,
      url: input.url ?? "",
      addedAt: input.at ?? Date.now(),
    })
    .onConflictDoUpdate({
      target: newsSources.id,
      set: { title: sql`excluded.title`, url: sql`excluded.url` },
    })
    .run();
}

export const removeSource = (id: string) =>
  db.delete(newsSources).where(eq(newsSources.id, id)).run();

export const setSourceEnabled = (id: string, enabled: boolean) =>
  db
    .update(newsSources)
    .set({ enabled: enabled ? 1 : 0 })
    .where(eq(newsSources.id, id))
    .run();

export function markSource(
  id: string,
  patch: { median: number | null; sample: number; error: string | null; at: number },
) {
  db.update(newsSources)
    .set({ median: patch.median, sample: patch.sample, error: patch.error, checkedAt: patch.at })
    .where(eq(newsSources.id, id))
    .run();
}

// ── матеріали ───────────────────────────────────────────────────────────────

export type Story = {
  id: string;
  sourceId: string;
  title: string;
  url: string;
  discussion: string | null;
  author: string | null;
  publishedAt: number;
  score: number | null;
  comments: number | null;
};

/**
 * Скільки має пройти між замірами, щоб рахувати швидкість.
 *
 * Менше, ніж у відео: новина живе години, а не тижні, і чекати сорок п'ять
 * хвилин означало б проґавити саме той період, коли вона розганяється.
 */
const VELOCITY_GAP_MS = 20 * 60_000;

/** Скільки з них ми бачимо вперше. */
export function upsertStories(stories: Story[], at: number = Date.now()): number {
  if (stories.length === 0) return 0;

  const known = new Set(db.select({ id: newsStories.id }).from(newsStories).all().map((r) => r.id));
  const shiftBefore = at - VELOCITY_GAP_MS;

  db.transaction((tx) => {
    for (const s of stories) {
      tx.insert(newsStories)
        .values({
          id: s.id,
          sourceId: s.sourceId,
          title: s.title,
          url: s.url,
          discussion: s.discussion,
          author: s.author,
          publishedAt: s.publishedAt,
          firstSeen: at,
          seenAt: at,
          score: s.score,
          comments: s.comments,
          prevScore: null,
          prevSeen: null,
        })
        .onConflictDoUpdate({
          target: newsStories.id,
          set: {
            title: sql`excluded.title`,
            url: sql`excluded.url`,
            discussion: sql`excluded.discussion`,
            score: sql`excluded.score`,
            comments: sql`excluded.comments`,
            seenAt: sql`excluded.seen_at`,
            // Попередній замір зсувається лише тоді, коли він достатньо старий:
            // два обходи поспіль дали б «швидкість» із похибки округлення.
            prevScore: sql`CASE WHEN ${newsStories.seenAt} <= ${shiftBefore} THEN ${newsStories.score} ELSE ${newsStories.prevScore} END`,
            prevSeen: sql`CASE WHEN ${newsStories.seenAt} <= ${shiftBefore} THEN ${newsStories.seenAt} ELSE ${newsStories.prevSeen} END`,
          },
        })
        .run();
    }
  });

  return stories.reduce((n, s) => n + (known.has(s.id) ? 0 : 1), 0);
}

export const sourceStories = (sourceId: string): StoryRow[] =>
  db
    .select()
    .from(newsStories)
    .where(eq(newsStories.sourceId, sourceId))
    .orderBy(desc(newsStories.publishedAt))
    .all();

export const freshStories = (since: number): StoryRow[] =>
  db
    .select()
    .from(newsStories)
    .where(gte(newsStories.publishedAt, since))
    .orderBy(desc(newsStories.publishedAt))
    .all();

export const setStoryHidden = (id: string, hidden: boolean) =>
  db
    .update(newsStories)
    .set({ hidden: hidden ? 1 : 0 })
    .where(eq(newsStories.id, id))
    .run();

/** Новини старіють швидко: місяця досить, далі це вже не привід, а архів. */
export const pruneStories = (before: number) =>
  db
    .delete(newsStories)
    .where(and(lt(newsStories.publishedAt, before), eq(newsStories.hidden, 0)))
    .run();

// ── обходи ──────────────────────────────────────────────────────────────────

export function startNewsSweep(reason: "hand" | "auto", at: number = Date.now()): number {
  return (
    db
      .insert(newsSweeps)
      .values({ startedAt: at, reason })
      .returning({ id: newsSweeps.id })
      .get()?.id ?? 0
  );
}

export function finishNewsSweep(
  id: number,
  patch: { sources: number; stories: number; fresh: number; error: string | null },
) {
  db.update(newsSweeps)
    .set({
      finishedAt: Date.now(),
      sources: patch.sources,
      stories: patch.stories,
      fresh: patch.fresh,
      error: patch.error,
    })
    .where(eq(newsSweeps.id, id))
    .run();
}

export const lastNewsSweep = (): NewsSweepRow | null =>
  db.select().from(newsSweeps).orderBy(desc(newsSweeps.id)).limit(1).get() ?? null;

export function closeInterruptedNewsSweeps() {
  db.update(newsSweeps)
    .set({ finishedAt: sql`${newsSweeps.startedAt}`, error: "обхід обірвався разом із сервером" })
    .where(sql`${newsSweeps.finishedAt} IS NULL`)
    .run();
}
