import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import {
  trendChannels,
  trendSweeps,
  trendVideos,
} from "../persistence/schema";
import type { ChannelBrief, VideoFacts } from "../../../publishing/public-api";

/**
 * Пам'ять спостереження за нішею.
 *
 * Тут немає нічого, крім читання й запису: усі рішення — що вважати вибухом,
 * що показувати першим — живуть у `score.ts`. Розділено це не з любові до
 * шарів, а тому що правила ранжування хочеться правити, дивлячись на дошку, і
 * робити це в тому ж файлі, де запити, означало б ризикувати даними на кожній
 * спробі.
 *
 * Типи рядків не описані руками, а виведені зі схеми: таблиця й код не можуть
 * розійтись, бо це те саме оголошення.
 */

export type ChannelRow = typeof trendChannels.$inferSelect;
export type VideoRow = typeof trendVideos.$inferSelect;
export type SweepRow = typeof trendSweeps.$inferSelect;

// ── канали ──────────────────────────────────────────────────────────────────

/** `COLLATE NOCASE` — щоб «ai» і «AI» стояли поруч, а не двома купками. */
export const listChannels = (): ChannelRow[] =>
  db.select().from(trendChannels).orderBy(sql`${trendChannels.title} COLLATE NOCASE`).all();

export const getChannel = (id: string): ChannelRow | null =>
  db.select().from(trendChannels).where(eq(trendChannels.id, id)).get() ?? null;

/**
 * Додати канал до списку.
 *
 * Повторне додавання не скидає нічого зібраного: медіана, історія обходів і
 * прапорець «вимкнено» лишаються. Оновлюється тільки те, що канал міг про себе
 * змінити — назва, ручка, картинка, підписники.
 */
export function addChannel(brief: ChannelBrief, at: number = Date.now()) {
  db.insert(trendChannels)
    .values({
      id: brief.id,
      title: brief.title,
      handle: brief.handle,
      uploads: brief.uploads,
      thumb: brief.thumb,
      subs: brief.subs,
      addedAt: at,
    })
    .onConflictDoUpdate({
      target: trendChannels.id,
      set: {
        title: sql`excluded.title`,
        handle: sql`excluded.handle`,
        uploads: sql`excluded.uploads`,
        thumb: sql`excluded.thumb`,
        subs: sql`excluded.subs`,
      },
    })
    .run();
}

/** Разом із каналом ідуть і його відео — за це відповідає каскад у схемі. */
export const removeChannel = (id: string) =>
  db.delete(trendChannels).where(eq(trendChannels.id, id)).run();

export const setChannelEnabled = (id: string, enabled: boolean) =>
  db
    .update(trendChannels)
    .set({ enabled: enabled ? 1 : 0 })
    .where(eq(trendChannels.id, id))
    .run();

/** Підсумок обходу одного каналу: нова медіана або причина, чому не вийшло. */
export function markChannel(
  id: string,
  patch: { median: number | null; sample: number; error: string | null; at: number },
) {
  db.update(trendChannels)
    .set({ median: patch.median, sample: patch.sample, error: patch.error, checkedAt: patch.at })
    .where(eq(trendChannels.id, id))
    .run();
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

  const known = new Set(db.select({ id: trendVideos.id }).from(trendVideos).all().map((r) => r.id));
  const shiftBefore = at - VELOCITY_GAP_MS;

  db.transaction((tx) => {
    for (const v of facts) {
      tx.insert(trendVideos)
        .values({
          id: v.id,
          channelId: v.channelId,
          title: v.title,
          publishedAt: v.publishedAt,
          durationSec: v.durationSec,
          views: v.views,
          likes: v.likes,
          comments: v.comments,
          thumb: v.thumb,
          firstSeen: at,
          seenAt: at,
          prevViews: null,
          prevSeen: null,
        })
        .onConflictDoUpdate({
          target: trendVideos.id,
          set: {
            title: sql`excluded.title`,
            durationSec: sql`excluded.duration_sec`,
            views: sql`excluded.views`,
            likes: sql`excluded.likes`,
            comments: sql`excluded.comments`,
            thumb: sql`excluded.thumb`,
            seenAt: sql`excluded.seen_at`,
            // Попередній замір зсувається лише тоді, коли він уже достатньо
            // старий: інакше «швидкість» рахувалася б із різниці двох сусідніх
            // обходів і стрибала б у тисячі разів від округлення.
            prevViews: sql`CASE WHEN ${trendVideos.seenAt} <= ${shiftBefore} THEN ${trendVideos.views} ELSE ${trendVideos.prevViews} END`,
            prevSeen: sql`CASE WHEN ${trendVideos.seenAt} <= ${shiftBefore} THEN ${trendVideos.seenAt} ELSE ${trendVideos.prevSeen} END`,
          },
        })
        .run();
    }
  });

  return facts.reduce((n, v) => n + (known.has(v.id) ? 0 : 1), 0);
}

/** Усі відео каналу — з них рахується його медіана. */
export const channelVideos = (channelId: string): VideoRow[] =>
  db
    .select()
    .from(trendVideos)
    .where(eq(trendVideos.channelId, channelId))
    .orderBy(desc(trendVideos.publishedAt))
    .all();

/** Свіже — те, що вийшло після цієї миті. Саме воно й складає дошку. */
export const freshVideos = (since: number): VideoRow[] =>
  db
    .select()
    .from(trendVideos)
    .where(gte(trendVideos.publishedAt, since))
    .orderBy(desc(trendVideos.publishedAt))
    .all();

export const setHidden = (id: string, hidden: boolean) =>
  db
    .update(trendVideos)
    .set({ hidden: hidden ? 1 : 0 })
    .where(eq(trendVideos.id, id))
    .run();

export const countVideos = (): number =>
  db.select({ n: sql<number>`count(*)` }).from(trendVideos).get()?.n ?? 0;

/**
 * Викинути те, що вже не тримає жодної відповіді.
 *
 * Старі відео потрібні лише як база для медіани, а вона рахується по
 * п'ятдесятьох останніх завантаженнях. Усе, що випало і з вікна, і з цієї
 * п'ятдесятки, — просто вага в базі.
 */
export const pruneVideos = (before: number) =>
  db
    .delete(trendVideos)
    .where(and(lt(trendVideos.publishedAt, before), eq(trendVideos.hidden, 0)))
    .run();

// ── обходи ──────────────────────────────────────────────────────────────────

export function startSweep(reason: "hand" | "auto", at: number = Date.now()): number {
  const row = db
    .insert(trendSweeps)
    .values({ startedAt: at, reason })
    .returning({ id: trendSweeps.id })
    .get();
  return row?.id ?? 0;
}

export function finishSweep(
  id: number,
  patch: { channels: number; videos: number; fresh: number; units: number; error: string | null },
) {
  db.update(trendSweeps)
    .set({
      finishedAt: Date.now(),
      channels: patch.channels,
      videos: patch.videos,
      fresh: patch.fresh,
      units: patch.units,
      error: patch.error,
    })
    .where(eq(trendSweeps.id, id))
    .run();
}

export const lastSweep = (): SweepRow | null =>
  db.select().from(trendSweeps).orderBy(desc(trendSweeps.id)).limit(1).get() ?? null;

export const recentSweeps = (limit = 10): SweepRow[] =>
  db.select().from(trendSweeps).orderBy(desc(trendSweeps.id)).limit(limit).all();

/**
 * Обірвані обходи закриваємо на старті.
 *
 * Сервер могли вбити посеред обходу, і тоді в історії лишається рядок без
 * кінця — а панель по ньому вирішує, що обхід іде просто зараз, і не дає
 * запустити новий.
 */
export function closeInterruptedSweeps() {
  db.update(trendSweeps)
    .set({ finishedAt: sql`${trendSweeps.startedAt}`, error: "обхід обірвався разом із сервером" })
    .where(sql`${trendSweeps.finishedAt} IS NULL`)
    .run();
}
