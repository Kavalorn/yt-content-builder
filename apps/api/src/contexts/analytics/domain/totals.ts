import type { AnalyticsPoint, AnalyticsTotals } from "@ycb/contracts";
import { AnalyticsDays } from "./days";

/** Підсумки над днями — каналу чи відео. */

/** День, як його віддає аналітика. `avgViewPct` — уже частка, 0…1. */
export type DayStats = {
  day: string;
  views: number;
  minutes: number;
  avgViewSec: number | null;
  avgViewPct: number | null;
  subsGained: number;
  subsLost: number;
  likes: number;
  comments: number;
  shares: number;
};

/** Покази за день. `clicks` — покази, помножені на CTR: так покази складаються чесно. */
export type ReachStats = { day: string; impressions: number; clicks: number };

/** Дохід за день, долари. Лише суми: CPM і RPM рахуються з них, а не усереднюються. */
export type RevenueStats = {
  day: string;
  revenue: number;
  adRevenue: number;
  premiumRevenue: number;
  grossRevenue: number;
  monetizedPlaybacks: number;
  adImpressions: number;
};

type Cover = { from: string | null; to: string | null };

/** Дохід проміжку: рядки, скільки днів покрито й які саме — RPM ділиться лише на перегляди покритих днів. */
export type RevenueInput = { rows: RevenueStats[]; days: number; cover: Cover };

const NO_COVER: Cover = { from: null, to: null };

const inCover = (day: string, cover: Cover): boolean =>
  cover.from !== null && cover.to !== null && day >= cover.from && day <= cover.to;

const perMille = (sum: number | null, base: number): number | null =>
  sum !== null && base > 0 ? (sum / base) * 1000 : null;

/** Середнє, зважене переглядами. `null` — переглядів не було зовсім. */
function weighted(rows: DayStats[], pick: (row: DayStats) => number | null): number | null {
  let sum = 0;
  let weight = 0;
  for (const row of rows) {
    const value = pick(row);
    if (value === null || row.views <= 0) continue;
    sum += value * row.views;
    weight += row.views;
  }
  return weight > 0 ? sum / weight : null;
}

export class PeriodTotals {
  /** Підсумки проміжку. */
  static of(
    rows: DayStats[],
    reach: { rows: ReachStats[]; days: number } | null,
    revenue: RevenueInput | null = null,
  ): AnalyticsTotals {
    let views = 0;
    let minutes = 0;
    let subsGained = 0;
    let subsLost = 0;
    let likes = 0;
    let comments = 0;
    let shares = 0;
    for (const row of rows) {
      views += row.views;
      minutes += row.minutes;
      subsGained += row.subsGained;
      subsLost += row.subsLost;
      likes += row.likes;
      comments += row.comments;
      shares += row.shares;
    }

    const covered = reach !== null && reach.days > 0;
    const impressions = covered ? reach.rows.reduce((sum, r) => sum + r.impressions, 0) : null;
    const clicks = covered ? reach.rows.reduce((sum, r) => sum + r.clicks, 0) : 0;
    const money = PeriodTotals.money(rows, revenue);

    return {
      views,
      minutes,
      // Середня тривалість — з Google, де він її дав; інакше з хвилин.
      avgViewSec: weighted(rows, (r) => r.avgViewSec) ?? (views > 0 ? (minutes * 60) / views : null),
      avgViewPct: weighted(rows, (r) => r.avgViewPct),
      subsGained,
      subsLost,
      likes,
      comments,
      shares,
      impressions,
      ctr: impressions ? clicks / impressions : null,
      reachDays: covered ? reach.days : 0,
      ...money,
    };
  }

  /**
   * Гроші проміжку. Покритий день без рядка — нуль доходу, а не невідомо;
   * непокритий проміжок — `null` усюди: каналу без монетизації нуль не пишемо.
   */
  private static money(rows: DayStats[], revenue: RevenueInput | null) {
    if (!revenue || revenue.days <= 0) {
      return {
        revenue: null,
        adRevenue: null,
        premiumRevenue: null,
        rpm: null,
        playbackCpm: null,
        monetizedPlaybacks: null,
        revenueDays: 0,
      };
    }
    const sum = (pick: (r: RevenueStats) => number) => revenue.rows.reduce((total, r) => total + pick(r), 0);
    const income = sum((r) => r.revenue);
    const playbacks = sum((r) => r.monetizedPlaybacks);
    const views = rows.filter((r) => inCover(r.day, revenue.cover)).reduce((total, r) => total + r.views, 0);
    return {
      revenue: income,
      adRevenue: sum((r) => r.adRevenue),
      premiumRevenue: sum((r) => r.premiumRevenue),
      rpm: perMille(income, views),
      playbackCpm: perMille(sum((r) => r.grossRevenue), playbacks),
      monetizedPlaybacks: playbacks,
      revenueDays: revenue.days,
    };
  }

  /** Ряд по днях — без дірок. */
  static series(
    from: string,
    to: string,
    rows: DayStats[],
    reach: ReachStats[],
    reachCover: Cover,
    revenue: { rows: RevenueStats[]; cover: Cover } = { rows: [], cover: NO_COVER },
  ): AnalyticsPoint[] {
    const byDay = new Map(rows.map((r) => [r.day, r]));
    const reachByDay = new Map(reach.map((r) => [r.day, r]));
    const revenueByDay = new Map(revenue.rows.map((r) => [r.day, r.revenue]));

    return AnalyticsDays.each(from, to).map((day) => {
      const row = byDay.get(day);
      const seen = reachByDay.get(day);
      const impressions = inCover(day, reachCover) ? (seen?.impressions ?? 0) : null;

      return {
        day,
        views: row?.views ?? 0,
        minutes: row?.minutes ?? 0,
        avgViewSec: row && row.views > 0 ? row.avgViewSec : null,
        avgViewPct: row && row.views > 0 ? row.avgViewPct : null,
        subsGained: row?.subsGained ?? 0,
        subsLost: row?.subsLost ?? 0,
        impressions,
        ctr: impressions ? (seen?.clicks ?? 0) / impressions : null,
        revenue: inCover(day, revenue.cover) ? (revenueByDay.get(day) ?? 0) : null,
      };
    });
  }

  /** Довше за стільки днів ряд іде місяцями. */
  static readonly MONTHLY_AFTER_DAYS = 400;

  /**
   * Ряд по днях → ряд по місяцях. День точки — перше число місяця.
   *
   * Середні — зважені переглядами, CTR — через кліки, як і в підсумках. Покази
   * й дохід місяця відомі, якщо відомий бодай один його день.
   */
  static monthly(points: AnalyticsPoint[]): AnalyticsPoint[] {
    type Acc = {
      point: AnalyticsPoint;
      secW: number;
      pctW: number;
      weight: number;
      clicks: number;
      reach: boolean;
    };
    const months = new Map<string, Acc>();

    for (const p of points) {
      const key = `${p.day.slice(0, 7)}-01`;
      const acc =
        months.get(key) ??
        ({
          point: { ...p, day: key, views: 0, minutes: 0, subsGained: 0, subsLost: 0, impressions: 0, revenue: null },
          secW: 0,
          pctW: 0,
          weight: 0,
          clicks: 0,
          reach: false,
        } satisfies Acc);
      if (p.revenue !== null) acc.point.revenue = (acc.point.revenue ?? 0) + p.revenue;
      acc.point.views += p.views;
      acc.point.minutes += p.minutes;
      acc.point.subsGained += p.subsGained;
      acc.point.subsLost += p.subsLost;
      if (p.views > 0 && p.avgViewSec !== null && p.avgViewPct !== null) {
        acc.secW += p.avgViewSec * p.views;
        acc.pctW += p.avgViewPct * p.views;
        acc.weight += p.views;
      }
      if (p.impressions !== null) {
        acc.reach = true;
        acc.point.impressions = (acc.point.impressions ?? 0) + p.impressions;
        acc.clicks += p.impressions * (p.ctr ?? 0);
      }
      months.set(key, acc);
    }

    return [...months.values()].map(({ point, secW, pctW, weight, clicks, reach }) => ({
      ...point,
      avgViewSec: weight > 0 ? secW / weight : null,
      avgViewPct: weight > 0 ? pctW / weight : null,
      impressions: reach ? point.impressions : null,
      ctr: reach && point.impressions ? clicks / point.impressions : null,
    }));
  }

  /** Рядки в межах проміжку — ті самі, що в базі, лише відфільтровані. */
  static within<T extends { day: string }>(rows: T[], from: string, to: string): T[] {
    return rows.filter((r) => r.day >= from && r.day <= to);
  }
}
