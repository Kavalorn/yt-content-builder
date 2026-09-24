import type { AnalyticsRange, AnalyticsVideo } from "@ycb/contracts";
import { videoStudioUrl, videoUrl } from "../../publishing/public-api";
import { overlap, youtubeDay } from "../domain/days";
import { launchScore, peersOf, type VideoDaily } from "../domain/launch";
import { watchAt, type RetentionPoint } from "../domain/retention";
import { growth, median, outlier, perDay } from "../domain/stats";
import { totalsOf, within, type DayStats, type ReachStats } from "../domain/totals";
import {
  channelVideoReach,
  channelVideoStats,
  retentionsOf,
  type Slice,
  type VideoDayStats,
  type VideoReach,
} from "../infrastructure/channel/deep-store";
import type { VideoDayRow, VideoRow } from "../infrastructure/channel/store";

/**
 * Відео каналу з усім, що про кожне відомо: лічильники, підсумки аналітики за
 * проміжок і за весь час, старт проти типового, утримання після вступу.
 *
 * Одне місце й для таблиці на сторінці аналітики, і для сторінки відео:
 * «старт ×1,8» у таблиці й на сторінці відео мусить бути тим самим числом.
 */

/** Відео, яке вже вийшло. Заплановане — у списку, але ні з чим не рівняється. */
export const released = (row: VideoRow, now: number): boolean =>
  row.publishedAt <= now && !(row.scheduledAt && row.scheduledAt > now);

const DAY_MS = 86_400_000;

/**
 * З якого віку відео йде в медіану темпу.
 *
 * Медіана — це «скільки набирає типове відео цього каналу», і рахувати її
 * разом зі вчорашнім означає занизити базу рівно на те, що воно ще не встигло
 * набрати.
 */
const MATURE_DAYS = 21;

/** Медіанний темп каналу за лічильниками — планка для відриву кожного відео. */
export function paceOf(rows: VideoRow[], now: number): number | null {
  const mature = rows.filter((r) => released(r, now) && now - r.publishedAt >= MATURE_DAYS * DAY_MS);
  return median(mature.map((r) => perDay(r.views, r.publishedAt, now)));
}

/** Усе, що про відео каналу зібрано, — згруповане за відео один раз. */
export type ChannelDeep = {
  stats: Map<string, DayStats[]>;
  reach: Map<string, ReachStats[]>;
  retention: Map<string, Slice<unknown>>;
};

export function channelDeep(channelId: string): ChannelDeep {
  return {
    stats: group(channelVideoStats(channelId)),
    reach: group(channelVideoReach(channelId)),
    retention: retentionsOf(channelId),
  };
}

function group<T extends VideoDayStats | VideoReach>(rows: T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const row of rows) {
    const list = out.get(row.videoId);
    if (list) list.push(row);
    else out.set(row.videoId, [row]);
  }
  return out;
}

export type VideosContext = {
  now: number;
  /** Останній день, за який у Google є числа. `null` — аналітики немає. */
  through: string | null;
  range: AnalyticsRange | null;
  /** Які дні покриває звіт про покази. */
  reachCover: { from: string | null; to: string | null };
  deep: ChannelDeep;
  /** Лічильники вчорашнього знімка — для «за добу». */
  yesterday: Map<string, VideoDayRow>;
  /** Медіанний темп каналу за лічильниками. */
  pace: number | null;
};

/** Перегляди відео по днях — для порівняння стартів. */
const dailyOf = (row: VideoRow, stats: DayStats[] | undefined): VideoDaily => ({
  id: row.id,
  publishDay: youtubeDay(row.publishedAt),
  views: new Map((stats ?? []).map((s) => [s.day, s.views])),
});

export function videosOf(rows: VideoRow[], ctx: VideosContext): AnalyticsVideo[] {
  const { now, through, range, deep } = ctx;
  const live = rows.filter((r) => released(r, now));
  const dailies = new Map(live.map((r) => [r.id, dailyOf(r, deep.stats.get(r.id))]));

  return rows.map((row) => {
    const stats = deep.stats.get(row.id) ?? [];
    const reach = deep.reach.get(row.id) ?? [];
    const has = through !== null && stats.length > 0;
    const published = youtubeDay(row.publishedAt);

    const totalsIn = (from: string, to: string) =>
      totalsOf(within(stats, from, to), {
        rows: within(reach, from, to),
        days: overlap({ from, to }, ctx.reachCover),
      });

    const daily = dailies.get(row.id);
    const points = deep.retention.get(row.id)?.rows as RetentionPoint[] | undefined;
    const speed = perDay(row.views, row.publishedAt, now);

    return {
      id: row.id,
      title: row.title,
      thumb: row.thumb,
      publishedAt: row.publishedAt,
      durationSec: row.durationSec,
      privacy: row.privacy,
      scheduledAt: row.scheduledAt && row.scheduledAt > now ? row.scheduledAt : null,
      views: row.views,
      likes: row.likes,
      comments: row.comments,
      perDay: speed,
      dayViews: growth(row.views, ctx.yesterday.get(row.id)?.views ?? null),
      outlier: outlier(speed, ctx.pace),
      period: has && range ? totalsIn(range.from, range.to) : null,
      lifetime: has ? totalsIn(published, through) : null,
      launch: has && daily ? launchScore(daily, peersOf(daily, [...dailies.values()]), through) : null,
      hold30: points?.length ? watchAt(points, 30, row.durationSec) : null,
      jobId: row.jobId,
      url: videoUrl(row.id),
      studioUrl: videoStudioUrl(row.id),
    } satisfies AnalyticsVideo;
  });
}
