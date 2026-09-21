import { legacyDb as db } from "../../../platform/database/connection";

/**
 * Пам'ять стрічки джерел.
 *
 * Влаштовано навмисно так само, як пам'ять трендів: джерела з медіаною,
 * матеріали з попереднім заміром, історія обходів. Це не копіювання заради
 * симетрії — питання справді те саме. «Тисяча балів» на Hacker News і «сто
 * двадцять» на Lobsters означають одне: незвично багато для цього місця.
 */

export type SourceKind = "hn" | "lobsters" | "rss" | "github";

export type SourceRow = {
  id: string;
  kind: string;
  title: string;
  url: string;
  enabled: number;
  added_at: number;
  checked_at: number | null;
  median: number | null;
  sample: number;
  error: string | null;
};

export type StoryRow = {
  id: string;
  source_id: string;
  title: string;
  url: string;
  discussion: string | null;
  author: string | null;
  published_at: number;
  first_seen: number;
  seen_at: number;
  score: number | null;
  comments: number | null;
  prev_score: number | null;
  prev_seen: number | null;
  hidden: number;
};

export type NewsSweepRow = {
  id: number;
  started_at: number;
  finished_at: number | null;
  reason: string;
  sources: number;
  stories: number;
  fresh: number;
  error: string | null;
};

const SOURCE_COLS =
  "id, kind, title, url, enabled, added_at, checked_at, median, sample, error";

const STORY_COLS =
  "id, source_id, title, url, discussion, author, published_at, first_seen, seen_at, " +
  "score, comments, prev_score, prev_seen, hidden";

// ── джерела ─────────────────────────────────────────────────────────────────

export const listSources = (): SourceRow[] =>
  db
    .query<SourceRow, []>(`SELECT ${SOURCE_COLS} FROM news_sources ORDER BY added_at`)
    .all();

export const getSource = (id: string): SourceRow | null =>
  db.query<SourceRow, [string]>(`SELECT ${SOURCE_COLS} FROM news_sources WHERE id = ?`).get(id);

export function addSource(input: {
  id: string;
  kind: SourceKind;
  title: string;
  url?: string;
  at?: number;
}) {
  db.query(
    `INSERT INTO news_sources (id, kind, title, url, added_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET title = excluded.title, url = excluded.url`,
  ).run(input.id, input.kind, input.title, input.url ?? "", input.at ?? Date.now());
}

export const removeSource = (id: string) =>
  db.query(`DELETE FROM news_sources WHERE id = ?`).run(id);

export const setSourceEnabled = (id: string, enabled: boolean) =>
  db.query(`UPDATE news_sources SET enabled = ? WHERE id = ?`).run(enabled ? 1 : 0, id);

export function markSource(
  id: string,
  patch: { median: number | null; sample: number; error: string | null; at: number },
) {
  db.query(
    `UPDATE news_sources SET median = ?, sample = ?, error = ?, checked_at = ? WHERE id = ?`,
  ).run(patch.median, patch.sample, patch.error, patch.at, id);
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

  const known = new Set(
    db
      .query<{ id: string }, []>(`SELECT id FROM news_stories`)
      .all()
      .map((r) => r.id),
  );

  const shiftBefore = at - VELOCITY_GAP_MS;

  const write = db.query(
    `INSERT INTO news_stories
       (id, source_id, title, url, discussion, author, published_at,
        first_seen, seen_at, score, comments, prev_score, prev_seen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
     ON CONFLICT(id) DO UPDATE SET
       title      = excluded.title,
       url        = excluded.url,
       discussion = excluded.discussion,
       score      = excluded.score,
       comments   = excluded.comments,
       seen_at    = excluded.seen_at,
       prev_score = CASE WHEN news_stories.seen_at <= ?
                         THEN news_stories.score ELSE news_stories.prev_score END,
       prev_seen  = CASE WHEN news_stories.seen_at <= ?
                         THEN news_stories.seen_at ELSE news_stories.prev_seen END`,
  );

  const all = db.transaction((rows: Story[]) => {
    for (const s of rows) {
      write.run(
        s.id,
        s.sourceId,
        s.title,
        s.url,
        s.discussion,
        s.author,
        s.publishedAt,
        at,
        at,
        s.score,
        s.comments,
        shiftBefore,
        shiftBefore,
      );
    }
  });

  all(stories);

  return stories.reduce((n, s) => n + (known.has(s.id) ? 0 : 1), 0);
}

export const sourceStories = (sourceId: string): StoryRow[] =>
  db
    .query<StoryRow, [string]>(
      `SELECT ${STORY_COLS} FROM news_stories WHERE source_id = ? ORDER BY published_at DESC`,
    )
    .all(sourceId);

export const freshStories = (since: number): StoryRow[] =>
  db
    .query<StoryRow, [number]>(
      `SELECT ${STORY_COLS} FROM news_stories WHERE published_at >= ? ORDER BY published_at DESC`,
    )
    .all(since);

export const setStoryHidden = (id: string, hidden: boolean) =>
  db.query(`UPDATE news_stories SET hidden = ? WHERE id = ?`).run(hidden ? 1 : 0, id);

/** Новини старіють швидко: місяця досить, далі це вже не привід, а архів. */
export const pruneStories = (before: number) =>
  db.query(`DELETE FROM news_stories WHERE published_at < ? AND hidden = 0`).run(before);

// ── обходи ──────────────────────────────────────────────────────────────────

export function startNewsSweep(reason: "hand" | "auto", at: number = Date.now()): number {
  return (
    db
      .query<{ id: number }, [number, string]>(
        `INSERT INTO news_sweeps (started_at, reason) VALUES (?, ?) RETURNING id`,
      )
      .get(at, reason)?.id ?? 0
  );
}

export function finishNewsSweep(
  id: number,
  patch: { sources: number; stories: number; fresh: number; error: string | null },
) {
  db.query(
    `UPDATE news_sweeps SET finished_at = ?, sources = ?, stories = ?, fresh = ?, error = ?
      WHERE id = ?`,
  ).run(Date.now(), patch.sources, patch.stories, patch.fresh, patch.error, id);
}

export const lastNewsSweep = (): NewsSweepRow | null =>
  db
    .query<NewsSweepRow, []>(
      `SELECT id, started_at, finished_at, reason, sources, stories, fresh, error
         FROM news_sweeps ORDER BY id DESC LIMIT 1`,
    )
    .get();

export function closeInterruptedNewsSweeps() {
  db.query(`UPDATE news_sweeps SET finished_at = started_at, error = ? WHERE finished_at IS NULL`).run(
    "обхід обірвався разом із сервером",
  );
}
