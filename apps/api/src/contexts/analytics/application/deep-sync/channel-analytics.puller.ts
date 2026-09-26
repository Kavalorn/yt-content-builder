import { Injectable } from "@nestjs/common";
import { ANALYTICS_PERIODS } from "@ycb/contracts";
import { ParallelPool } from "../../../../platform/parallel-pool";
import { ChannelCatalog, ChannelDirectoryApi } from "../../../publishing/public-api";
import { AnalyticsDays } from "../../domain/days";
import type { SliceRow } from "../../domain/slices";
import { ChannelAnalyticsRepository, type Slice } from "../../infrastructure/channel/channel-analytics.repository";
import { ChannelVideoRepository, type VideoRow } from "../../infrastructure/channel/channel-video.repository";
import { AnalyticsReportKinds, type ReportKind } from "../../infrastructure/google/analytics-report.kinds";
import { AnalyticsCell, YouTubeAnalyticsApi } from "../../infrastructure/google/youtube-analytics.api";
import { VideoTable } from "../video-table";

const DAY_MS = 86_400_000;
/** Google уточнює свіжі числа ще кілька днів. */
const REVISE_DAYS = 7;
/** Більше — і Google просить ходити рідше. */
const PARALLEL = 3;
const TITLES_PER_UNIT = 50;

type Progress = (text: string) => void;

/**
 * Усе, що YouTube Analytics знає про канал, — до себе. Перше завантаження
 * бере історію від найстаршого відео, далі — лише свіже. Порядок — від того,
 * що людина побачить першим: канал за днями, відео, розклади, утримання.
 */
@Injectable()
export class ChannelAnalyticsPuller {
  constructor(
    private readonly api: YouTubeAnalyticsApi,
    private readonly analytics: ChannelAnalyticsRepository,
    private readonly videos: ChannelVideoRepository,
    private readonly channels: ChannelCatalog,
    private readonly directory: ChannelDirectoryApi,
  ) {}

  async pull(channelId: string, progress: Progress): Promise<void> {
    const now = Date.now();
    const today = AnalyticsDays.ofYoutube(now);
    const videos = this.videos.list(channelId).filter((v) => VideoTable.released(v, now));
    const full = !this.analytics.syncOf(channelId)?.syncedAt || !this.analytics.channelStatsBounds(channelId).last;

    await this.pullChannelDays(channelId, videos, today, full);
    const { first: since, last: through } = this.analytics.channelStatsBounds(channelId);
    this.analytics.patchSync(channelId, { through });
    if (!since || !through) return;

    await this.pullVideoDays(channelId, videos, today, full, progress);
    await this.pullChannelSlices(channelId, since, through, now, progress);
    await this.pullRetention(channelId, videos, today, through, now, progress);
    await this.pullVideoSlices(channelId, videos, through, now, progress);
  }

  private async pullChannelDays(channelId: string, videos: VideoRow[], today: string, full: boolean): Promise<void> {
    const earliest = videos.length
      ? AnalyticsDays.ofYoutube(Math.min(...videos.map((v) => v.publishedAt)))
      : AnalyticsDays.add(today, -365);
    const known = this.analytics.channelStatsBounds(channelId).last;
    const rows = await this.api.report(channelId, {
      startDate: full || !known ? earliest : AnalyticsDays.add(known, -REVISE_DAYS),
      endDate: today,
      metrics: AnalyticsReportKinds.DAY_METRICS,
      dimensions: "day",
      sort: "day",
    });
    this.analytics.saveChannelStats(channelId, rows.map(AnalyticsReportKinds.dayStats));
  }

  private async pullVideoDays(channelId: string, videos: VideoRow[], today: string, full: boolean, progress: Progress) {
    await ParallelPool.run(videos, PARALLEL, async (video, i) => {
      progress(`відео за днями: ${i + 1} з ${videos.length}`);
      const published = AnalyticsDays.ofYoutube(video.publishedAt);
      const last = full ? null : this.analytics.lastVideoStatsDay(video.id);
      const revised = last ? AnalyticsDays.add(last, -REVISE_DAYS) : null;
      const start = revised && revised > published ? revised : published;
      if (start > today) return;

      const rows = await this.api.report(channelId, {
        startDate: start,
        endDate: today,
        metrics: AnalyticsReportKinds.DAY_METRICS,
        dimensions: "day",
        filters: `video==${video.id}`,
        sort: "day",
      });
      this.analytics.saveVideoStats(channelId, video.id, rows.map(AnalyticsReportKinds.dayStats));
    });
  }

  private async pullChannelSlices(channelId: string, since: string, through: string, now: number, progress: Progress) {
    const existing = this.analytics.slicesOf(channelId);
    const jobs = ANALYTICS_PERIODS.flatMap((period) => {
      const range = AnalyticsDays.range(period, through, since);
      return AnalyticsReportKinds.CHANNEL.filter((kind) =>
        ChannelAnalyticsPuller.stale(existing.get(`${kind.key}:${period}`), range.from, range.to, now),
      ).map((kind) => ({ kind, period, range }));
    });

    const titles = new Map(this.videos.list(channelId).map((v) => [v.id, v.title]));
    await ParallelPool.run(jobs, PARALLEL, async ({ kind, period, range }, i) => {
      progress(`джерела й аудиторія: ${i + 1} з ${jobs.length}`);
      const rows = await this.fetchKind(channelId, kind, range.from, range.to, null);
      const named = kind.key === "suggested" ? await this.nameVideos(channelId, rows as SliceRow[], titles) : rows;
      this.analytics.saveSlice(channelId, "", kind.key, period, {
        startDay: range.from,
        endDay: range.to,
        fetchedAt: Date.now(),
        rows: named,
      });
    });
  }

  private async pullRetention(
    channelId: string,
    videos: VideoRow[],
    today: string,
    through: string,
    now: number,
    progress: Progress,
  ) {
    const retentions = this.analytics.retentionsOf(channelId);
    const curves = videos.filter(
      (v) => v.durationSec > 0 && ChannelAnalyticsPuller.retentionDue(retentions.get(v.id), v, now),
    );
    await ParallelPool.run(curves, PARALLEL, async (video, i) => {
      progress(`утримання: ${i + 1} з ${curves.length}`);
      const published = AnalyticsDays.ofYoutube(video.publishedAt);
      const rows = await this.api.report(channelId, {
        startDate: published,
        endDate: today,
        metrics: "audienceWatchRatio,relativeRetentionPerformance",
        dimensions: "elapsedVideoTimeRatio",
        filters: `video==${video.id}`,
      });
      this.analytics.saveSlice(channelId, video.id, "retention", "all", {
        startDay: published,
        endDay: through,
        fetchedAt: Date.now(),
        rows: rows
          .map((row) => ({
            at: AnalyticsCell.num(row.elapsedVideoTimeRatio),
            watch: AnalyticsCell.num(row.audienceWatchRatio),
            relative: AnalyticsCell.maybe(row.relativeRetentionPerformance),
          }))
          .sort((a, b) => a.at - b.at),
      });
    });
  }

  private async pullVideoSlices(channelId: string, videos: VideoRow[], through: string, now: number, progress: Progress) {
    const jobs = videos.flatMap((video) => {
      const published = AnalyticsDays.ofYoutube(video.publishedAt);
      if (published > through) return [];
      const own = this.analytics.slicesOf(channelId, video.id);
      return AnalyticsReportKinds.VIDEO.filter((kind) =>
        ChannelAnalyticsPuller.stale(own.get(`${kind.key}:all`), published, through, now),
      ).map((kind) => ({ video, kind, published }));
    });
    await ParallelPool.run(jobs, PARALLEL, async ({ video, kind, published }, i) => {
      progress(`джерела відео: ${i + 1} з ${jobs.length}`);
      const rows = await this.fetchKind(channelId, kind, published, through, video.id);
      this.analytics.saveSlice(channelId, video.id, kind.key, "all", {
        startDay: published,
        endDay: through,
        fetchedAt: Date.now(),
        rows,
      });
    });
  }

  private async fetchKind(channelId: string, kind: ReportKind, from: string, to: string, video: string | null) {
    const filters = [video ? `video==${video}` : null, kind.filter ?? null].filter(Boolean).join(";");
    const rows = await this.api.report(channelId, {
      startDate: from,
      endDate: to,
      ...kind.query,
      ...(filters ? { filters } : {}),
    });
    return rows.map(kind.read);
  }

  /**
   * Google віддає лише id сусідніх відео. Чужі назви питаються в Data API,
   * лише коли квоти вистачає; не вистачило — лишиться id і посилання.
   */
  private async nameVideos(channelId: string, rows: SliceRow[], titles: Map<string, string>): Promise<SliceRow[]> {
    const unknown = rows.map((r) => r.key).filter((id) => !titles.has(id));
    if (unknown.length > 0 && this.channels.affordableFor(channelId, Math.ceil(unknown.length / TITLES_PER_UNIT))) {
      try {
        const facts = await this.directory.videoFacts(unknown, undefined, { channel: channelId, note: "аналітика: назви відео" });
        for (const fact of facts) titles.set(fact.id, fact.title);
      } catch {
        // Назви — прикраса рядка, а не його суть.
      }
    }
    return rows.map((row) => ({ ...row, title: titles.get(row.key) ?? null }));
  }

  /** Інший проміжок (у Google з'явився новий день) або давно не перепитували. */
  private static stale(slice: Slice<unknown> | undefined, from: string, to: string, now: number): boolean {
    return !slice || slice.startDay !== from || slice.endDay !== to || now - slice.fetchedAt > 3 * DAY_MS;
  }

  /** Крива молодого відео ще рухається — двічі на добу; старого — раз на три дні. */
  private static retentionDue(slice: Slice<unknown> | undefined, video: VideoRow, now: number): boolean {
    if (!slice) return true;
    const young = now - video.publishedAt < 14 * DAY_MS;
    return now - slice.fetchedAt > (young ? DAY_MS / 2 : 3 * DAY_MS);
  }
}
