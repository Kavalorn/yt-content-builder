import { Injectable } from "@nestjs/common";
import type { AnalyticsRetention, AnalyticsVideoDetail } from "@ycb/contracts";
import { ChannelCatalog } from "../../publishing/public-api";
import { AnalyticsDays } from "../domain/days";
import { LaunchComparison } from "../domain/launch";
import { RetentionCurve, type RetentionPoint } from "../domain/retention";
import { AnalyticsSlices, type SliceRow } from "../domain/slices";
import { ViewStats } from "../domain/stats";
import { PeriodTotals } from "../domain/totals";
import { ChannelAnalyticsRepository } from "../infrastructure/channel/channel-analytics.repository";
import { ChannelVideoRepository } from "../infrastructure/channel/channel-video.repository";
import { ChannelDeepLoader } from "./channel-deep.loader";
import { DeepStatusService } from "./deep-status.service";
import { VideoTable } from "./video-table";

/** Сторінка одного відео: старт проти типового, утримання з розділами, джерела, дні від виходу. Без мережі. */
@Injectable()
export class VideoDetailService {
  constructor(
    private readonly videos: ChannelVideoRepository,
    private readonly analytics: ChannelAnalyticsRepository,
    private readonly deepLoader: ChannelDeepLoader,
    private readonly deepStatus: DeepStatusService,
    private readonly channels: ChannelCatalog,
  ) {}

  /** `null` — такого відео серед наших немає. */
  async detail(videoId: string): Promise<AnalyticsVideoDetail | null> {
    const row = this.videos.find(videoId);
    if (!row?.channelId) return null;

    const now = Date.now();
    const id = row.channelId;
    const channel = (await this.channels.status()).channels.find((c) => c.id === id) ?? null;
    const { last: through } = this.analytics.channelStatsBounds(id);
    const rows = this.videos.list(id);
    const last = this.videos.lastChannelDay(id);
    const sync = this.analytics.syncOf(id);
    const reachCover = { from: sync?.reachFrom ?? null, to: sync?.reachTo ?? null };
    const revenueCover = { from: sync?.revenueFrom ?? null, to: sync?.revenueTo ?? null };
    const deep = this.deepLoader.load(id);

    const video = VideoTable.build(rows, {
      now,
      through,
      range: null,
      reachCover,
      revenueCover,
      deep,
      yesterday: last ? this.videos.videosOnDay(ViewStats.dayBefore(last.day)) : new Map(),
      pace: VideoTable.pace(rows, now),
    }).find((v) => v.id === videoId)!;

    const published = AnalyticsDays.ofYoutube(row.publishedAt);
    const stats = deep.stats.get(videoId) ?? [];
    const has = through !== null && stats.length > 0 && published <= through;
    const target = VideoTable.daily(row, stats);
    // Ті самі десять попередніх, що й у таблиці: «старт ×1,8» там і тут — одне число.
    const peers = LaunchComparison.peersOf(
      target,
      rows.filter((r) => VideoTable.released(r, now)).map((r) => VideoTable.daily(r, deep.stats.get(r.id))),
    );

    const traffic = this.analytics.slicesOf(id, videoId);
    const rowsOf = (kind: string) => traffic.get(`${kind}:all`)?.rows as SliceRow[] | undefined;
    const days = has
      ? PeriodTotals.series(published, through, stats, deep.reach.get(videoId) ?? [], reachCover, {
          rows: deep.revenue.get(videoId) ?? [],
          cover: revenueCover,
        })
      : [];
    const bucket =
      has && AnalyticsDays.between(published, through) + 1 > PeriodTotals.MONTHLY_AFTER_DAYS ? "month" : "day";

    return {
      video,
      channel,
      deep: this.deepStatus.of(channel, now),
      series: bucket === "month" ? PeriodTotals.monthly(days) : days,
      bucket,
      launch: has ? LaunchComparison.launchOf(target, peers, through, LaunchComparison.DAYS) : null,
      retention: VideoDetailService.retention(
        deep.retention.get(videoId),
        row.durationSec,
        this.videos.chaptersOf(row),
      ),
      traffic: AnalyticsSlices.trafficOf({
        sources: rowsOf("sources"),
        search: rowsOf("search"),
        external: rowsOf("external"),
      }),
    };
  }

  private static retention(
    slice: { fetchedAt: number; rows: unknown[] } | undefined,
    durationSec: number,
    chapters: { at: number; title: string }[],
  ): AnalyticsRetention | null {
    const points = (slice?.rows ?? []) as RetentionPoint[];
    if (!slice || points.length === 0) return null;
    const losses = RetentionCurve.chapterLosses(points, durationSec, chapters);
    return {
      points,
      chapters: chapters.map((c, i) => ({ ...c, loss: losses[i] ?? null })),
      hold30: RetentionCurve.watchAt(points, 30, durationSec),
      drops: RetentionCurve.dropsOf(points, durationSec, chapters),
      aboveTypical: RetentionCurve.aboveTypical(points),
      fetchedAt: slice.fetchedAt,
    };
  }
}
