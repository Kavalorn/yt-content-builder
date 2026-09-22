import { desc, eq, gte, lt, notInArray, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import { channelDays, channelVideos, videoDays } from "../persistence/schema";
import type { VideoFacts } from "../../../publishing/public-api";

/**
 * Пам'ять аналітики: що на каналі зараз і що було раніше.
 *
 * Самих рішень тут немає — ні що вважати вдалим відео, ні як рахувати темп: це
 * `domain/stats.ts`. Тут лише читання й запис, і рівно з тієї ж причини, з якої
 * так само зроблено в розвідці: правила ранжування правлять, дивлячись на
 * екран, і робити це у файлі із запитами означало б ризикувати даними на кожній
 * спробі.
 *
 * Типи рядків виведені зі схеми, а не описані руками: таблиця й код не можуть
 * розійтись, бо це те саме оголошення.
 */

export type VideoRow = typeof channelVideos.$inferSelect;
export type ChannelDayRow = typeof channelDays.$inferSelect;
export type VideoDayRow = typeof videoDays.$inferSelect;

// ── відео каналу ────────────────────────────────────────────────────────────

/** Усі відео каналу, новіші спершу — у тому ж порядку, у якому їх читають. */
export const listVideos = (): VideoRow[] =>
  db.select().from(channelVideos).orderBy(desc(channelVideos.publishedAt)).all();

/**
 * Записати те, що YouTube щойно розповів про відео.
 *
 * `first_seen` не чіпається: це мить, коли відео вперше потрапило нам на очі, і
 * переписувати її кожним обходом означало б стерти єдину позначку про те, як
 * давно ми за ним стежимо. Прив'язку до задачі теж не стираємо порожнечею —
 * її дає інший бік застосунку й не на кожному обході.
 */
export function saveVideos(facts: VideoFacts[], jobs: Map<string, string>, at: number) {
  for (const f of facts) {
    db.insert(channelVideos)
      .values({
        id: f.id,
        title: f.title,
        publishedAt: f.publishedAt,
        durationSec: f.durationSec,
        thumb: f.thumb,
        views: f.views,
        likes: f.likes,
        comments: f.comments,
        jobId: jobs.get(f.id) ?? null,
        firstSeen: at,
        seenAt: at,
      })
      .onConflictDoUpdate({
        target: channelVideos.id,
        set: {
          title: sql`excluded.title`,
          publishedAt: sql`excluded.published_at`,
          durationSec: sql`excluded.duration_sec`,
          thumb: sql`excluded.thumb`,
          views: sql`excluded.views`,
          likes: sql`excluded.likes`,
          comments: sql`excluded.comments`,
          jobId: sql`coalesce(excluded.job_id, ${channelVideos.jobId})`,
          seenAt: sql`excluded.seen_at`,
        },
      })
      .run();
  }
}

/**
 * Прибрати те, чого на каналі більше немає.
 *
 * Видалене відео інакше висіло б у списку вічно з останніми відомими числами —
 * і підсумок каналу розходився б із тим, що показує сам YouTube.
 */
export function dropMissing(alive: string[]) {
  // Порожній список означає «обхід нічого не приніс», а не «канал спорожнів»:
  // стерти за цим усе було б втратою історії через одну невдалу відповідь.
  if (alive.length === 0) return;
  db.delete(channelVideos).where(notInArray(channelVideos.id, alive)).run();
}

// ── історія ─────────────────────────────────────────────────────────────────

/**
 * Підсумки каналу за добу.
 *
 * Перезапис, а не ще один рядок: обхід може статись двічі на день, і два рядки
 * за одну дату зробили б криву залежною від того, о котрій відкрили сторінку.
 * Лишається останнє відоме за цю добу.
 */
export function saveChannelDay(row: typeof channelDays.$inferInsert) {
  db.insert(channelDays)
    .values(row)
    .onConflictDoUpdate({
      target: channelDays.day,
      set: {
        ts: sql`excluded.ts`,
        subs: sql`excluded.subs`,
        views: sql`excluded.views`,
        videoCount: sql`excluded.video_count`,
      },
    })
    .run();
}

/** Те саме для відео: один рядок на відео на добу. */
export function saveVideoDays(day: string, ts: number, facts: VideoFacts[]) {
  for (const f of facts) {
    db.insert(videoDays)
      .values({ videoId: f.id, day, ts, views: f.views, likes: f.likes, comments: f.comments })
      .onConflictDoUpdate({
        target: [videoDays.videoId, videoDays.day],
        set: {
          ts: sql`excluded.ts`,
          views: sql`excluded.views`,
          likes: sql`excluded.likes`,
          comments: sql`excluded.comments`,
        },
      })
      .run();
  }
}

/** Крива каналу: від найдавнішого дня до сьогодні, як її читає графік. */
export const channelHistory = (since: string): ChannelDayRow[] =>
  db.select().from(channelDays).where(gte(channelDays.day, since)).orderBy(channelDays.day).all();

/** Останній знімок каналу — з нього видно, наскільки свіжі числа на екрані. */
export const lastChannelDay = (): ChannelDayRow | null =>
  db.select().from(channelDays).orderBy(desc(channelDays.day)).limit(1).get() ?? null;

/** Числа відео за конкретну добу — за id. Порожня мапа, якщо тієї доби ще не було. */
export function videosOnDay(day: string): Map<string, VideoDayRow> {
  const rows = db.select().from(videoDays).where(eq(videoDays.day, day)).all();
  return new Map(rows.map((r) => [r.videoId, r]));
}

/**
 * Найдавніша доба, за яку є числа конкретного відео.
 *
 * Потрібна одному: чесно сказати, за який саме проміжок порахований приріст.
 * «+120 за добу» на відео, яке ми вперше побачили годину тому, — неправда.
 */
export const firstDayOf = (videoId: string): string | null =>
  db
    .select({ day: videoDays.day })
    .from(videoDays)
    .where(eq(videoDays.videoId, videoId))
    .orderBy(videoDays.day)
    .limit(1)
    .get()?.day ?? null;

/**
 * Прибрати історію, старішу за межу.
 *
 * Рядок на відео на добу — це дрібниця за місяць і кілька сотень тисяч за
 * роки. Графік такої глибини все одно не показує, а база тут лежить поруч із
 * відео на десятки гігабайтів і має лишатись тією, яку не шкода скопіювати.
 */
export function pruneDays(before: string) {
  db.delete(videoDays).where(lt(videoDays.day, before)).run();
  db.delete(channelDays).where(lt(channelDays.day, before)).run();
}

/** Прив'язки «відео → задача», які вже записані. Потрібні, щоб не шукати їх двічі. */
export function knownJobs(): Map<string, string> {
  const rows = db
    .select({ id: channelVideos.id, jobId: channelVideos.jobId })
    .from(channelVideos)
    .where(sql`${channelVideos.jobId} IS NOT NULL`)
    .all();
  return new Map(rows.map((r) => [r.id, r.jobId!]));
}

/** Скільки відео вже під наглядом — щоб відрізнити «порожньо» від «ще не ходили». */
export const videoCount = (): number =>
  db.select({ n: sql<number>`count(*)` }).from(channelVideos).get()?.n ?? 0;
