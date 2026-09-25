import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import {
  trendChannels,
  trendFollows,
  trendHidden,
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
 * Чужі канали й їхні відео — спільний каталог: вони однакові, хто б на них не
 * дивився. Своє в кожного нашого каналу (`owner`) — список, за ким стежить,
 * приховане з дошки й журнал обходів.
 *
 * Типи рядків не описані руками, а виведені зі схеми: таблиця й код не можуть
 * розійтись, бо це те саме оголошення.
 */

export type ChannelRow = typeof trendChannels.$inferSelect;
export type VideoRow = typeof trendVideos.$inferSelect;
export type SweepRow = typeof trendSweeps.$inferSelect;

/** Канал зі списку нашого каналу: картка з каталогу плюс те, як за ним стежать. */
export type FollowedRow = ChannelRow & { enabled: number; followedAt: number };

/** Відео зі стрічки нашого каналу: рядок каталогу плюс «прибрано з дошки». */
export type OwnedVideoRow = VideoRow & { hidden: number };

// ── канали ──────────────────────────────────────────────────────────────────

/** `COLLATE NOCASE` — щоб «ai» і «AI» стояли поруч, а не двома купками. */
export const listFollowed = (owner: string): FollowedRow[] =>
  db
    .select({ channel: trendChannels, enabled: trendFollows.enabled, followedAt: trendFollows.addedAt })
    .from(trendFollows)
    .innerJoin(trendChannels, eq(trendChannels.id, trendFollows.channelId))
    .where(eq(trendFollows.owner, owner))
    .orderBy(sql`${trendChannels.title} COLLATE NOCASE`)
    .all()
    .map((r) => ({ ...r.channel, enabled: r.enabled, followedAt: r.followedAt }));

export const getChannel = (id: string): ChannelRow | null =>
  db.select().from(trendChannels).where(eq(trendChannels.id, id)).get() ?? null;

export const isFollowed = (owner: string, id: string): boolean =>
  db
    .select({ id: trendFollows.channelId })
    .from(trendFollows)
    .where(and(eq(trendFollows.owner, owner), eq(trendFollows.channelId, id)))
    .get() !== undefined;

/** Скільки наших каналів стежать за кожним із чужих. */
export const followedBy = (id: string): number =>
  db
    .select({ n: sql<number>`count(*)` })
    .from(trendFollows)
    .where(eq(trendFollows.channelId, id))
    .get()?.n ?? 0;

/**
 * Записати картку чужого каналу в каталог.
 *
 * Повторний запис не скидає нічого зібраного: медіана й історія лишаються.
 * Оновлюється тільки те, що канал міг про себе змінити — назва, ручка,
 * картинка, підписники.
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

/** Узяти канал у список. Уже взятий — лишається як був, разом із вимкненням. */
export function follow(owner: string, id: string, at: number = Date.now()) {
  db.insert(trendFollows)
    .values({ owner, channelId: id, enabled: 1, addedAt: at })
    .onConflictDoNothing()
    .run();
}

/**
 * Прибрати зі списку нашого каналу.
 *
 * Зі списку, а не з каталогу: за тим самим каналом може стежити й інший наш.
 * Коли не стежить уже ніхто, канал іде й із каталогу — разом зі своїми
 * відео, за це відповідає каскад у схемі.
 */
export function unfollow(owner: string, id: string) {
  db.transaction((tx) => {
    tx.delete(trendFollows)
      .where(and(eq(trendFollows.owner, owner), eq(trendFollows.channelId, id)))
      .run();
    const left = tx
      .select({ n: sql<number>`count(*)` })
      .from(trendFollows)
      .where(eq(trendFollows.channelId, id))
      .get()?.n ?? 0;
    if (left === 0) tx.delete(trendChannels).where(eq(trendChannels.id, id)).run();
  });
}

export const setFollowEnabled = (owner: string, id: string, enabled: boolean) =>
  db
    .update(trendFollows)
    .set({ enabled: enabled ? 1 : 0 })
    .where(and(eq(trendFollows.owner, owner), eq(trendFollows.channelId, id)))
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

/** Одне відео з каталогу — разом із каналом. `null` — такого ми не бачили. */
export function videoWithChannel(id: string): { video: VideoRow; channel: ChannelRow } | null {
  const row = db
    .select({ video: trendVideos, channel: trendChannels })
    .from(trendVideos)
    .innerJoin(trendChannels, eq(trendChannels.id, trendVideos.channelId))
    .where(eq(trendVideos.id, id))
    .get();
  return row ?? null;
}

/** Усі відео каналу — з них рахується його медіана. */
export const channelVideos = (channelId: string): VideoRow[] =>
  db
    .select()
    .from(trendVideos)
    .where(eq(trendVideos.channelId, channelId))
    .orderBy(desc(trendVideos.publishedAt))
    .all();

/**
 * Свіже в стрічці нашого каналу — відео тих, за ким він стежить.
 *
 * Разом із позначкою «прибрано»: вона в кожного каналу своя, і те, що
 * прибрали з дошки одного, не зникає з дошки іншого.
 */
export const freshVideos = (owner: string, since: number): OwnedVideoRow[] =>
  db
    .select({
      video: trendVideos,
      hidden: sql<number>`CASE WHEN ${trendHidden.videoId} IS NULL THEN 0 ELSE 1 END`,
    })
    .from(trendVideos)
    .innerJoin(
      trendFollows,
      and(eq(trendFollows.channelId, trendVideos.channelId), eq(trendFollows.owner, owner)),
    )
    .leftJoin(
      trendHidden,
      and(eq(trendHidden.videoId, trendVideos.id), eq(trendHidden.owner, owner)),
    )
    .where(gte(trendVideos.publishedAt, since))
    .orderBy(desc(trendVideos.publishedAt))
    .all()
    .map((r) => ({ ...r.video, hidden: r.hidden }));

export function setHidden(owner: string, id: string, hidden: boolean) {
  if (hidden) {
    db.insert(trendHidden).values({ owner, videoId: id }).onConflictDoNothing().run();
  } else {
    db.delete(trendHidden)
      .where(and(eq(trendHidden.owner, owner), eq(trendHidden.videoId, id)))
      .run();
  }
}

/**
 * Викинути те, що вже не тримає жодної відповіді.
 *
 * Старі відео потрібні лише як база для медіани, а вона рахується по
 * п'ятдесятьох останніх завантаженнях. Усе, що випало і з вікна, і з цієї
 * п'ятдесятки, — просто вага в базі. Прибране рукою лишається: інакше, знайшовшись
 * знову, воно повернулося б на дошку.
 */
export const pruneVideos = (before: number) =>
  db
    .delete(trendVideos)
    .where(
      and(
        lt(trendVideos.publishedAt, before),
        sql`NOT EXISTS (SELECT 1 FROM ${trendHidden} WHERE ${trendHidden.videoId} = ${trendVideos.id})`,
      ),
    )
    .run();

// ── обходи ──────────────────────────────────────────────────────────────────

export function startSweep(owner: string, reason: "hand" | "auto", at: number = Date.now()): number {
  const row = db
    .insert(trendSweeps)
    .values({ startedAt: at, reason, owner })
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

export const lastSweep = (owner: string): SweepRow | null =>
  db
    .select()
    .from(trendSweeps)
    .where(eq(trendSweeps.owner, owner))
    .orderBy(desc(trendSweeps.id))
    .limit(1)
    .get() ?? null;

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

// ── між каналами ────────────────────────────────────────────────────────────

/**
 * Узяти список іншого нашого каналу.
 *
 * Для каналу-сусіда в тій самій ніші складати список заново — це година
 * пошуку того, що вже знайдено. Береться лише список: приховане й журнал
 * обходів у кожного свої. Те, що вже в списку, лишається як було.
 */
export function copyFollows(from: string, to: string, at: number = Date.now()): number {
  return db.run(sql`
    INSERT OR IGNORE INTO ${trendFollows} (owner, channel_id, enabled, added_at)
    SELECT ${to}, channel_id, enabled, ${at} FROM ${trendFollows} WHERE owner = ${from}
  `).changes;
}

/**
 * Список, складений до появи каналів, — першому підключеному.
 *
 * Власник порожній означає рівно це: канал тоді був один і ще не підключений,
 * тож список складали для нього.
 */
export function adoptTrends(owner: string) {
  db.transaction((tx) => {
    tx.run(sql`UPDATE OR IGNORE ${trendFollows} SET owner = ${owner} WHERE owner = ''`);
    tx.run(sql`UPDATE OR IGNORE ${trendHidden} SET owner = ${owner} WHERE owner = ''`);
    tx.run(sql`UPDATE ${trendSweeps} SET owner = ${owner} WHERE owner = '' OR owner IS NULL`);
  });
}
