import { legacyDb as db } from "../../../platform/database/connection";
import type { ChannelBrief, VideoFacts } from "../../publishing/public-api";

/**
 * Пам'ять спостереження за нішею.
 *
 * Тут немає нічого, крім читання й запису: усі рішення — що вважати вибухом,
 * що показувати першим — живуть у `score.ts`. Розділено це не з любові до
 * шарів, а тому що правила ранжування хочеться правити, дивлячись на дошку, і
 * робити це в тому ж файлі, де SQL, означало б ризикувати даними на кожній
 * спробі.
 */

export type ChannelRow = {
  id: string;
  title: string;
  handle: string | null;
  uploads: string;
  thumb: string | null;
  subs: number | null;
  enabled: number;
  added_at: number;
  checked_at: number | null;
  median: number | null;
  sample: number;
  error: string | null;
};

export type VideoRow = {
  id: string;
  channel_id: string;
  title: string;
  published_at: number;
  duration_sec: number;
  views: number;
  likes: number | null;
  comments: number | null;
  thumb: string | null;
  first_seen: number;
  seen_at: number;
  prev_views: number | null;
  prev_seen: number | null;
  hidden: number;
};

export type SweepRow = {
  id: number;
  started_at: number;
  finished_at: number | null;
  reason: string;
  channels: number;
  videos: number;
  fresh: number;
  units: number;
  error: string | null;
};

const CHANNEL_COLS =
  "id, title, handle, uploads, thumb, subs, enabled, added_at, checked_at, median, sample, error";

const VIDEO_COLS =
  "id, channel_id, title, published_at, duration_sec, views, likes, comments, thumb, " +
  "first_seen, seen_at, prev_views, prev_seen, hidden";

// ── канали ──────────────────────────────────────────────────────────────────

export const listChannels = (): ChannelRow[] =>
  db
    .query<ChannelRow, []>(
      `SELECT ${CHANNEL_COLS} FROM trend_channels ORDER BY title COLLATE NOCASE`,
    )
    .all();

export const getChannel = (id: string): ChannelRow | null =>
  db
    .query<ChannelRow, [string]>(`SELECT ${CHANNEL_COLS} FROM trend_channels WHERE id = ?`)
    .get(id);

/**
 * Додати канал до списку.
 *
 * Повторне додавання не скидає нічого зібраного: медіана, історія обходів і
 * прапорець «вимкнено» лишаються. Оновлюється тільки те, що канал міг про себе
 * змінити — назва, ручка, картинка, підписники.
 */
export function addChannel(brief: ChannelBrief, at: number = Date.now()) {
  db.query(
    `INSERT INTO trend_channels (id, title, handle, uploads, thumb, subs, added_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title   = excluded.title,
       handle  = excluded.handle,
       uploads = excluded.uploads,
       thumb   = excluded.thumb,
       subs    = excluded.subs`,
  ).run(brief.id, brief.title, brief.handle, brief.uploads, brief.thumb, brief.subs, at);
}

/** Разом із каналом ідуть і його відео — за це відповідає каскад у схемі. */
export const removeChannel = (id: string) =>
  db.query(`DELETE FROM trend_channels WHERE id = ?`).run(id);

export const setChannelEnabled = (id: string, enabled: boolean) =>
  db.query(`UPDATE trend_channels SET enabled = ? WHERE id = ?`).run(enabled ? 1 : 0, id);

/** Підсумок обходу одного каналу: нова медіана або причина, чому не вийшло. */
export function markChannel(
  id: string,
  patch: { median: number | null; sample: number; error: string | null; at: number },
) {
  db.query(
    `UPDATE trend_channels SET median = ?, sample = ?, error = ?, checked_at = ? WHERE id = ?`,
  ).run(patch.median, patch.sample, patch.error, patch.at, id);
}

// ── відео ───────────────────────────────────────────────────────────────────

/**
 * Скільки часу має пройти між обходами, щоб рахувати швидкість.
 *
 * Два обходи поспіль дали б різницю в кілька переглядів за хвилину — і
 * «швидкість», яка стрибає в тисячі разів від округлення. Тому попередній
 * замір зсувається тільки тоді, коли він уже достатньо старий, щоб різниця
 * щось означала.
 */
const VELOCITY_GAP_MS = 45 * 60_000;

/** Скільки нових відео побачили. Решта — оновлення вже відомих. */
export function upsertVideos(facts: VideoFacts[], at: number = Date.now()): number {
  if (facts.length === 0) return 0;

  const known = new Set(
    db
      .query<{ id: string }, []>(`SELECT id FROM trend_videos`)
      .all()
      .map((r) => r.id),
  );

  const shiftBefore = at - VELOCITY_GAP_MS;

  const write = db.query(
    `INSERT INTO trend_videos
       (id, channel_id, title, published_at, duration_sec, views, likes, comments, thumb,
        first_seen, seen_at, prev_views, prev_seen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
     ON CONFLICT(id) DO UPDATE SET
       title        = excluded.title,
       duration_sec = excluded.duration_sec,
       views        = excluded.views,
       likes        = excluded.likes,
       comments     = excluded.comments,
       thumb        = excluded.thumb,
       seen_at      = excluded.seen_at,
       prev_views   = CASE WHEN trend_videos.seen_at <= ?
                           THEN trend_videos.views ELSE trend_videos.prev_views END,
       prev_seen    = CASE WHEN trend_videos.seen_at <= ?
                           THEN trend_videos.seen_at ELSE trend_videos.prev_seen END`,
  );

  const all = db.transaction((rows: VideoFacts[]) => {
    for (const v of rows) {
      write.run(
        v.id,
        v.channelId,
        v.title,
        v.publishedAt,
        v.durationSec,
        v.views,
        v.likes,
        v.comments,
        v.thumb,
        at,
        at,
        shiftBefore,
        shiftBefore,
      );
    }
  });

  all(facts);

  return facts.reduce((n, v) => n + (known.has(v.id) ? 0 : 1), 0);
}

/** Усі відео каналу — з них рахується його медіана. */
export const channelVideos = (channelId: string): VideoRow[] =>
  db
    .query<VideoRow, [string]>(
      `SELECT ${VIDEO_COLS} FROM trend_videos WHERE channel_id = ? ORDER BY published_at DESC`,
    )
    .all(channelId);

/** Свіже — те, що вийшло після цієї миті. Саме воно й складає дошку. */
export const freshVideos = (since: number): VideoRow[] =>
  db
    .query<VideoRow, [number]>(
      `SELECT ${VIDEO_COLS} FROM trend_videos WHERE published_at >= ? ORDER BY published_at DESC`,
    )
    .all(since);

export const setHidden = (id: string, hidden: boolean) =>
  db.query(`UPDATE trend_videos SET hidden = ? WHERE id = ?`).run(hidden ? 1 : 0, id);

export const countVideos = (): number =>
  db.query<{ n: number }, []>(`SELECT COUNT(*) AS n FROM trend_videos`).get()?.n ?? 0;

/**
 * Викинути те, що вже не тримає жодної відповіді.
 *
 * Старі відео потрібні лише як база для медіани, а вона рахується по
 * п'ятдесятьох останніх завантаженнях. Усе, що випало і з вікна, і з цієї
 * п'ятдесятки, — просто вага в базі.
 */
export const pruneVideos = (before: number) =>
  db.query(`DELETE FROM trend_videos WHERE published_at < ? AND hidden = 0`).run(before);

// ── обходи ──────────────────────────────────────────────────────────────────

export function startSweep(reason: "hand" | "auto", at: number = Date.now()): number {
  const row = db
    .query<{ id: number }, [number, string]>(
      `INSERT INTO trend_sweeps (started_at, reason) VALUES (?, ?) RETURNING id`,
    )
    .get(at, reason);
  return row?.id ?? 0;
}

export function finishSweep(
  id: number,
  patch: { channels: number; videos: number; fresh: number; units: number; error: string | null },
) {
  db.query(
    `UPDATE trend_sweeps
        SET finished_at = ?, channels = ?, videos = ?, fresh = ?, units = ?, error = ?
      WHERE id = ?`,
  ).run(Date.now(), patch.channels, patch.videos, patch.fresh, patch.units, patch.error, id);
}

export const lastSweep = (): SweepRow | null =>
  db
    .query<SweepRow, []>(
      `SELECT id, started_at, finished_at, reason, channels, videos, fresh, units, error
         FROM trend_sweeps ORDER BY id DESC LIMIT 1`,
    )
    .get();

export const recentSweeps = (limit = 10): SweepRow[] =>
  db
    .query<SweepRow, [number]>(
      `SELECT id, started_at, finished_at, reason, channels, videos, fresh, units, error
         FROM trend_sweeps ORDER BY id DESC LIMIT ?`,
    )
    .all(limit);

/**
 * Обірвані обходи закриваємо на старті.
 *
 * Сервер могли вбити посеред обходу, і тоді в історії лишається рядок без
 * кінця — а панель по ньому вирішує, що обхід іде просто зараз, і не дає
 * запустити новий.
 */
export function closeInterruptedSweeps() {
  db.query(
    `UPDATE trend_sweeps SET finished_at = started_at, error = ?
      WHERE finished_at IS NULL`,
  ).run("обхід обірвався разом із сервером");
}
