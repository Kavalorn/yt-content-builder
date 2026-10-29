import type { SliceRow } from "../../domain/slices";
import type { DayStats, RevenueStats } from "../../domain/totals";
import { AnalyticsCell, type Row } from "./youtube-analytics.api";

export type ReportKind = {
  key: string;
  query: Record<string, string>;
  /** Фільтр виду — окремо, бо до нього додається ще й фільтр відео. */
  filter?: string;
  read: (row: Row) => unknown;
};

const { num, share } = AnalyticsCell;
const views = (row: Row) => ({ views: num(row.views), minutes: num(row.estimatedMinutesWatched) });

/** Деталі одного джерела: пошукові запити, сайти, сусідні відео — по 25 найбільших. */
const detail = (key: string, source: string): ReportKind => ({
  key,
  query: { dimensions: "insightTrafficSourceDetail", metrics: "views,estimatedMinutesWatched", sort: "-views", maxResults: "25" },
  filter: `insightTrafficSourceType==${source}`,
  read: (row): SliceRow => ({ key: String(row.insightTrafficSourceDetail), ...views(row) }),
});

const KINDS = {
  sources: {
    key: "sources",
    query: { dimensions: "insightTrafficSourceType", metrics: "views,estimatedMinutesWatched" },
    read: (row: Row): SliceRow => ({ key: String(row.insightTrafficSourceType), ...views(row) }),
  },
  search: detail("search", "YT_SEARCH"),
  external: detail("external", "EXT_URL"),
  suggested: detail("suggested", "RELATED_VIDEO"),
  countries: {
    key: "countries",
    query: { dimensions: "country", metrics: "views,estimatedMinutesWatched,averageViewPercentage", sort: "-views", maxResults: "50" },
    read: (row: Row): SliceRow => ({ key: String(row.country), ...views(row), avgViewPct: share(row.averageViewPercentage) }),
  },
  demographics: {
    key: "demographics",
    query: { dimensions: "ageGroup,gender", metrics: "viewerPercentage" },
    read: (row: Row) => ({ age: String(row.ageGroup), gender: String(row.gender), share: num(row.viewerPercentage) / 100 }),
  },
  devices: {
    key: "devices",
    query: { dimensions: "deviceType", metrics: "views,estimatedMinutesWatched" },
    read: (row: Row): SliceRow => ({ key: String(row.deviceType), ...views(row) }),
  },
  subscribed: {
    key: "subscribed",
    query: { dimensions: "subscribedStatus", metrics: "views,estimatedMinutesWatched,averageViewPercentage" },
    read: (row: Row): SliceRow => ({ key: String(row.subscribedStatus), ...views(row), avgViewPct: share(row.averageViewPercentage) }),
  },
} satisfies Record<string, ReportKind>;

/** Що питати в YouTube Analytics і як читати відповідь. */
export class AnalyticsReportKinds {
  static readonly DAY_METRICS = [
    "views",
    "estimatedMinutesWatched",
    "averageViewDuration",
    "averageViewPercentage",
    "subscribersGained",
    "subscribersLost",
    "likes",
    "comments",
    "shares",
  ].join(",");

  /**
   * Гроші за день — окремим запитом: на нього потрібен грошовий скоуп і
   * Партнерська програма, і відмова тут не має зривати решту аналітики.
   */
  static readonly REVENUE_METRICS = [
    "estimatedRevenue",
    "estimatedAdRevenue",
    "estimatedRedPartnerRevenue",
    "grossRevenue",
    "monetizedPlaybacks",
    "adImpressions",
  ].join(",");

  /** Розклади каналу — на кожен проміжок. */
  static readonly CHANNEL: ReportKind[] = Object.values(KINDS);

  /** Розклади відео — за весь його час: звідки на нього приходять. */
  static readonly VIDEO: ReportKind[] = [KINDS.sources, KINDS.search, KINDS.external];

  static dayStats(row: Row): DayStats {
    return {
      day: String(row.day),
      views: num(row.views),
      minutes: num(row.estimatedMinutesWatched),
      avgViewSec: AnalyticsCell.maybe(row.averageViewDuration),
      avgViewPct: share(row.averageViewPercentage),
      subsGained: num(row.subscribersGained),
      subsLost: num(row.subscribersLost),
      likes: num(row.likes),
      comments: num(row.comments),
      shares: num(row.shares),
    };
  }

  static revenueStats(row: Row): RevenueStats {
    return {
      day: String(row.day),
      revenue: num(row.estimatedRevenue),
      adRevenue: num(row.estimatedAdRevenue),
      premiumRevenue: num(row.estimatedRedPartnerRevenue),
      grossRevenue: num(row.grossRevenue),
      monetizedPlaybacks: num(row.monetizedPlaybacks),
      adImpressions: num(row.adImpressions),
    };
  }
}
