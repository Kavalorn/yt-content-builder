import { Injectable } from "@nestjs/common";
import { ParallelPool } from "../../../../platform/parallel-pool";
import { AnalyticsDays } from "../../domain/days";
import { ChannelAnalyticsRepository } from "../../infrastructure/channel/channel-analytics.repository";
import { ChannelVideoRepository } from "../../infrastructure/channel/channel-video.repository";
import { AnalyticsReportKinds } from "../../infrastructure/google/analytics-report.kinds";
import { YouTubeAnalyticsApi } from "../../infrastructure/google/youtube-analytics.api";
import { VideoTable } from "../video-table";

/**
 * Гроші Google уточнює до кінця наступного місяця, а не кілька днів, як
 * перегляди. Запит один на канал чи відео за будь-який проміжок — довге вікно
 * коштує рядків, а не запитів.
 */
const REVISE_DAYS = 45;
const PARALLEL = 3;

const later = (...days: string[]): string => days.reduce((a, b) => (a > b ? a : b));

/**
 * Дохід каналу й кожного відео по днях. Канал — першим: з нього видно, чи
 * канал узагалі колись заробляв. Не заробляв — по відео не ходимо зовсім, а
 * заробляв — лише від першого такого дня: до монетизації в кожного відео нулі.
 */
@Injectable()
export class RevenuePuller {
  constructor(
    private readonly api: YouTubeAnalyticsApi,
    private readonly analytics: ChannelAnalyticsRepository,
    private readonly videos: ChannelVideoRepository,
  ) {}

  async pull(channelId: string, progress: (text: string) => void): Promise<void> {
    const now = Date.now();
    const today = AnalyticsDays.ofYoutube(now);
    const sync = this.analytics.syncOf(channelId);
    const videos = this.videos.list(channelId).filter((v) => VideoTable.released(v, now));
    const earliest = videos.length
      ? AnalyticsDays.ofYoutube(Math.min(...videos.map((v) => v.publishedAt)))
      : AnalyticsDays.add(today, -365);
    const start = sync?.revenueTo ? AnalyticsDays.add(sync.revenueTo, -REVISE_DAYS) : earliest;

    const rows = (
      await this.api.report(channelId, {
        startDate: start,
        endDate: today,
        metrics: AnalyticsReportKinds.REVENUE_METRICS,
        dimensions: "day",
        sort: "day",
      })
    ).map(AnalyticsReportKinds.revenueStats);
    // Останній день, за який Google уже порахував гроші; без жодного рядка — той, до якого є перегляди.
    const to = rows.at(-1)?.day ?? this.analytics.channelStatsBounds(channelId).last;
    if (!to || to < start) return;
    this.analytics.replaceRevenue(channelId, "", start, to, rows);

    const first = this.analytics.firstRevenueDay(channelId);
    if (first) {
      const due = videos.filter((v) => later(start, first, AnalyticsDays.ofYoutube(v.publishedAt)) <= to);
      await ParallelPool.run(due, PARALLEL, async (video, i) => {
        progress(`дохід відео: ${i + 1} з ${due.length}`);
        const from = later(start, first, AnalyticsDays.ofYoutube(video.publishedAt));
        const own = await this.api.report(channelId, {
          startDate: from,
          endDate: to,
          metrics: AnalyticsReportKinds.REVENUE_METRICS,
          dimensions: "day",
          filters: `video==${video.id}`,
          sort: "day",
        });
        this.analytics.replaceRevenue(channelId, video.id, from, to, own.map(AnalyticsReportKinds.revenueStats));
      });
    }

    // Покриття — лише після всіх відео: обрив посередині повторить той самий проміжок, а не загубить його.
    this.analytics.patchSync(channelId, { revenueFrom: sync?.revenueFrom ?? start, revenueTo: to });
  }
}
