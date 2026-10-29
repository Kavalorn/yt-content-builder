import type { AnalyticsRange, AnalyticsVideo } from "@ycb/contracts";
import { YouTubeUrls } from "../../publishing/public-api";
import { AnalyticsDays } from "../domain/days";
import { LaunchComparison, type VideoDaily } from "../domain/launch";
import { RetentionCurve, type RetentionPoint } from "../domain/retention";
import { ViewStats } from "../domain/stats";
import { PeriodTotals, type DayStats, type ReachStats, type RevenueStats } from "../domain/totals";
import type { Slice } from "../infrastructure/channel/channel-analytics.repository";
import type { VideoDayRow, VideoRow } from "../infrastructure/channel/channel-video.repository";

const DAY_MS = 86_400_000;
/** Вчорашнє відео занизило б медіану «скільки набирає типове відео» на те, що ще не встигло набрати. */
const MATURE_DAYS = 21;

/** Усе, що про відео каналу зібрано, — згруповане за відео один раз. */
export type ChannelDeep = {
  stats: Map<string, DayStats[]>;
  reach: Map<string, ReachStats[]>;
  revenue: Map<string, RevenueStats[]>;
  retention: Map<string, Slice<unknown>>;
};

export type VideoTableContext = {
  now: number;
  /** Останній день, за який у Google є числа; `null` — аналітики немає. */
  through: string | null;
  range: AnalyticsRange | null;
  reachCover: { from: string | null; to: string | null };
  /** Які дні покрили звіти про дохід — одні на канал і всі його відео. */
  revenueCover: { from: string | null; to: string | null };
  deep: ChannelDeep;
  /** Лічильники вчорашнього знімка — для «за добу». */
  yesterday: Map<string, VideoDayRow>;
  /** Медіанний темп каналу за лічильниками. */
  pace: number | null;
};

/**
 * Відео каналу з усім, що про кожне відомо. Одне місце для таблиці й сторінки
 * відео: «старт ×1,8» там і тут мусить бути тим самим числом.
 */
export class VideoTable {
  /** Заплановане відео — у списку, але ні з чим не рівняється. */
  static released(row: VideoRow, now: number): boolean {
    return row.publishedAt <= now && !(row.scheduledAt && row.scheduledAt > now);
  }

  /** Медіанний темп каналу — планка для відриву кожного відео. */
  static pace(rows: VideoRow[], now: number): number | null {
    const mature = rows.filter((r) => VideoTable.released(r, now) && now - r.publishedAt >= MATURE_DAYS * DAY_MS);
    return ViewStats.median(mature.map((r) => ViewStats.perDay(r.views, r.publishedAt, now)));
  }

  static daily(row: VideoRow, stats: DayStats[] | undefined): VideoDaily {
    return {
      id: row.id,
      publishDay: AnalyticsDays.ofYoutube(row.publishedAt),
      views: new Map((stats ?? []).map((s) => [s.day, s.views])),
    };
  }

  static build(rows: VideoRow[], ctx: VideoTableContext): AnalyticsVideo[] {
    const { now, through, range, deep } = ctx;
    const dailies = new Map(
      rows.filter((r) => VideoTable.released(r, now)).map((r) => [r.id, VideoTable.daily(r, deep.stats.get(r.id))]),
    );

    return rows.map((row) => {
      const stats = deep.stats.get(row.id) ?? [];
      const reach = deep.reach.get(row.id) ?? [];
      const revenue = deep.revenue.get(row.id) ?? [];
      const has = through !== null && stats.length > 0;
      const totalsIn = (from: string, to: string) =>
        PeriodTotals.of(
          PeriodTotals.within(stats, from, to),
          { rows: PeriodTotals.within(reach, from, to), days: AnalyticsDays.overlap({ from, to }, ctx.reachCover) },
          {
            rows: PeriodTotals.within(revenue, from, to),
            days: AnalyticsDays.overlap({ from, to }, ctx.revenueCover),
            cover: ctx.revenueCover,
          },
        );
      const daily = dailies.get(row.id);
      const points = deep.retention.get(row.id)?.rows as RetentionPoint[] | undefined;
      const speed = ViewStats.perDay(row.views, row.publishedAt, now);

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
        dayViews: ViewStats.growth(row.views, ctx.yesterday.get(row.id)?.views ?? null),
        outlier: ViewStats.outlier(speed, ctx.pace),
        period: has && range ? totalsIn(range.from, range.to) : null,
        lifetime: has ? totalsIn(AnalyticsDays.ofYoutube(row.publishedAt), through) : null,
        launch:
          has && daily
            ? LaunchComparison.launchScore(daily, LaunchComparison.peersOf(daily, [...dailies.values()]), through)
            : null,
        hold30: points?.length ? RetentionCurve.watchAt(points, 30, row.durationSec) : null,
        jobId: row.jobId,
        url: YouTubeUrls.video(row.id),
        studioUrl: YouTubeUrls.studio(row.id),
      } satisfies AnalyticsVideo;
    });
  }
}
