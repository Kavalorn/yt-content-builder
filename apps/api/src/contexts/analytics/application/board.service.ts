import { Injectable } from "@nestjs/common";
import type { AnalyticsBoard, AnalyticsPeriod, YouTubeChannel } from "@ycb/contracts";
import { ChannelCatalog } from "../../publishing/public-api";
import { AnalyticsDays } from "../domain/days";
import { AnalyticsSlices, type DemographicRow, type SliceRow } from "../domain/slices";
import { ViewStats } from "../domain/stats";
import { PeriodTotals } from "../domain/totals";
import { ChannelAnalyticsRepository } from "../infrastructure/channel/channel-analytics.repository";
import { ChannelVideoRepository } from "../infrastructure/channel/channel-video.repository";
import { ChannelDeepLoader } from "./channel-deep.loader";
import { DeepStatusService } from "./deep-status.service";
import { ChannelSweepService } from "./sweep/channel-sweep.service";
import { VideoTable } from "./video-table";

const DAY_MS = 86_400_000;
/** Крива лічильників — запасний шлях, поки аналітики немає. */
const WINDOW_DAYS = 90;

/**
 * Усе, що показує сторінка аналітики, — одним запитом і без мережі: підрахунок
 * над уже зібраним. Правило «що вважати вдалим відео» живе поруч із даними,
 * а не в компоненті.
 */
@Injectable()
export class BoardService {
  constructor(
    private readonly videos: ChannelVideoRepository,
    private readonly analytics: ChannelAnalyticsRepository,
    private readonly deepLoader: ChannelDeepLoader,
    private readonly deepStatus: DeepStatusService,
    private readonly sweeps: ChannelSweepService,
    private readonly channels: ChannelCatalog,
  ) {}

  /** Від'єднаний канал теж показується: його історія нікуди не ділась. */
  async board(channelId?: string | null, period: AnalyticsPeriod = "28"): Promise<AnalyticsBoard> {
    const now = Date.now();
    const status = await this.channels.status();
    const channel = channelId ? (status.channels.find((c) => c.id === channelId) ?? null) : status.channel;
    const id = channel?.id ?? "";

    const rows = channel ? this.videos.list(id) : [];
    const last = channel ? this.videos.lastChannelDay(id) : null;
    const sweep = this.sweeps.state(channel?.id ?? null);
    // «За добу» — від учорашнього знімка, а не від попереднього обходу: обходи трапляються нерівно.
    const yesterday = last ? this.videos.videosOnDay(ViewStats.dayBefore(last.day)) : new Map();
    const history = channel ? this.videos.channelHistory(id, ViewStats.localDay(now - WINDOW_DAYS * DAY_MS)) : [];
    const dayBeforeLast = last ? history.find((h) => h.day === ViewStats.dayBefore(last.day)) : undefined;
    const pace = VideoTable.pace(rows, now);

    const deep = this.deepStatus.of(channel, now);
    const { first: since, last: through } = channel
      ? this.analytics.channelStatsBounds(id)
      : { first: null, last: null };
    const range = since && through ? AnalyticsDays.range(period, through, since) : null;
    const sync = channel ? this.analytics.syncOf(id) : null;
    const reachCover = { from: sync?.reachFrom ?? null, to: sync?.reachTo ?? null };
    const revenueCover = { from: sync?.revenueFrom ?? null, to: sync?.revenueTo ?? null };

    const totalsIn = (from: string, to: string) =>
      PeriodTotals.of(
        this.analytics.channelStats(id, from, to),
        { rows: this.analytics.channelReach(id, from, to), days: AnalyticsDays.overlap({ from, to }, reachCover) },
        {
          rows: this.analytics.channelRevenue(id, from, to),
          days: AnalyticsDays.overlap({ from, to }, revenueCover),
          cover: revenueCover,
        },
      );
    const bucket = range && range.days > PeriodTotals.MONTHLY_AFTER_DAYS ? "month" : "day";
    const seriesIn = (from: string, to: string) => {
      const days = PeriodTotals.series(
        from,
        to,
        this.analytics.channelStats(id, from, to),
        this.analytics.channelReach(id, from, to),
        reachCover,
        { rows: this.analytics.channelRevenue(id, from, to), cover: revenueCover },
      );
      return bucket === "month" ? PeriodTotals.monthly(days) : days;
    };

    const slices = range ? this.analytics.slicesOf(id) : new Map();
    const slice = <T>(kind: string) =>
      range ? (slices.get(`${kind}:${range.period}`)?.rows as T[] | undefined) : undefined;
    const ready = channel !== null && channel.state === "ok";

    return {
      ready,
      note: BoardService.note(channel, rows.length, last !== null, through !== null),
      channel,
      sweep: { running: sweep.running, startedAt: sweep.startedAt, at: last?.ts ?? null },
      nextAt: ready ? this.sweeps.nextSweepAt(id) : null,
      live: {
        subs: last?.subs ?? null,
        subsDay: ViewStats.growth(last?.subs ?? null, dayBeforeLast?.subs),
        views: last?.views ?? 0,
        viewsDay: ViewStats.growth(last?.views ?? null, dayBeforeLast?.views),
        videos: last?.videoCount ?? rows.length,
      },
      history: history.map((h) => ({ day: h.day, subs: h.subs, views: h.views })),
      deep,
      range,
      totals: range ? totalsIn(range.from, range.to) : null,
      prevTotals: range?.prev ? totalsIn(range.prev.from, range.prev.to) : null,
      series: range ? seriesIn(range.from, range.to) : [],
      prevSeries: range?.prev ? seriesIn(range.prev.from, range.prev.to) : [],
      bucket,
      uploads: range
        ? rows
            .filter((r) => VideoTable.released(r, now))
            .map((r) => ({ id: r.id, title: r.title, day: AnalyticsDays.ofYoutube(r.publishedAt) }))
            .filter((u) => u.day >= range.from && u.day <= range.to)
            .sort((a, b) => a.day.localeCompare(b.day))
        : [],
      videos: channel
        ? VideoTable.build(rows, {
            now,
            through,
            range,
            reachCover,
            revenueCover,
            deep: this.deepLoader.load(id),
            yesterday,
            pace,
          })
        : [],
      traffic: AnalyticsSlices.trafficOf({
        sources: slice<SliceRow>("sources"),
        search: slice<SliceRow>("search"),
        external: slice<SliceRow>("external"),
        suggested: slice<SliceRow>("suggested"),
      }),
      audience: AnalyticsSlices.audienceOf({
        countries: slice<SliceRow>("countries"),
        demographics: slice<DemographicRow>("demographics"),
        devices: slice<SliceRow>("devices"),
        subscribed: slice<SliceRow>("subscribed"),
      }),
      pace,
    };
  }

  /** Чому порожньо або чому лічильники не свіжіють. Про аналітику окремо каже `deep.note`. */
  private static note(channel: YouTubeChannel | null, videos: number, swept: boolean, analyzed: boolean): string | null {
    if (!channel) return "канал не підключено — зробіть це в налаштуваннях";
    if (channel.state === "off") {
      return swept || analyzed
        ? "канал від'єднано — видно те, що встигли зібрати; нові числа з'являться після підключення"
        : "канал від'єднано — підключіть його в налаштуваннях";
    }
    if (channel.state === "broken") {
      return `${channel.problem ?? "згода каналу не діє"} — нові числа з'являться після перепідключення`;
    }
    if (!swept && !analyzed) return "чисел ще немає: натисніть «оновити», і канал прочитається";
    if (swept && videos === 0) return "на каналі немає жодного відео";
    return null;
  }
}
