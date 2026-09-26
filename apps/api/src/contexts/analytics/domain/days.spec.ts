import { describe, expect, it } from "vitest";
import { AnalyticsDays } from "./days";
import { PeriodTotals, type DayStats } from "./totals";

/**
 * Дні, проміжки й підсумки.
 *
 * Помилки тут не падають, а тихо зсувають числа: проміжок на день довший —
 * і «+12 % за тиждень» насправді порівнює вісім днів із сімома; середнє
 * середніх замість зваженого — і середній перегляд розходиться з тим, що в
 * Studio. Тому кожне таке правило перевірене окремо.
 */

const day = (d: string, views: number, extra: Partial<DayStats> = {}): DayStats => ({
  day: d,
  views,
  minutes: views * 2,
  avgViewSec: 120,
  avgViewPct: 0.4,
  subsGained: 0,
  subsLost: 0,
  likes: 0,
  comments: 0,
  shares: 0,
  ...extra,
});

describe("дні YouTube", () => {
  it("додаються й віднімаються через межу місяця й року", () => {
    expect(AnalyticsDays.add("2026-03-01", -1)).toBe("2026-02-28");
    expect(AnalyticsDays.add("2025-12-31", 1)).toBe("2026-01-01");
    expect(AnalyticsDays.between("2026-03-01", "2026-03-15")).toBe(14);
  });

  it("перелічуються включно з обома кінцями", () => {
    expect(AnalyticsDays.each("2026-03-13", "2026-03-15")).toEqual(["2026-03-13", "2026-03-14", "2026-03-15"]);
    expect(AnalyticsDays.each("2026-03-15", "2026-03-14")).toEqual([]);
  });

  /*
   * Вечір у Києві — ще день у Каліфорнії. Відео, викладене о 22:00 за Києвом,
   * YouTube рахує в той самий день, а не в наступний.
   */
  it("рахуються за тихоокеанським часом", () => {
    expect(AnalyticsDays.ofYoutube(Date.parse("2026-03-15T20:00:00Z"))).toBe("2026-03-15");
    expect(AnalyticsDays.ofYoutube(Date.parse("2026-03-16T05:00:00Z"))).toBe("2026-03-15");
    expect(AnalyticsDays.ofYoutube(Date.parse("2026-03-16T09:00:00Z"))).toBe("2026-03-16");
  });
});

describe("проміжок", () => {
  it("закінчується останнім днем із числами й має рівно стільки днів", () => {
    const range = AnalyticsDays.range("7", "2026-03-15", "2020-01-01");
    expect(range).toMatchObject({ from: "2026-03-09", to: "2026-03-15", days: 7 });
    expect(AnalyticsDays.each(range.from, range.to)).toHaveLength(7);
  });

  it("попередній — тієї ж довжини й упритул", () => {
    const range = AnalyticsDays.range("28", "2026-03-15", "2020-01-01");
    expect(range.prev).toEqual({ from: "2026-01-19", to: "2026-02-15" });
    expect(AnalyticsDays.between(range.prev!.from, range.prev!.to) + 1).toBe(28);
    expect(AnalyticsDays.add(range.prev!.to, 1)).toBe(range.from);
  });

  it("увесь час — від першого дня історії, без порівняння", () => {
    expect(AnalyticsDays.range("all", "2026-03-15", "2026-03-01")).toMatchObject({
      from: "2026-03-01",
      days: 15,
      prev: null,
    });
  });

  /*
   * Каналу десять днів, а просять 28: дні до його появи — не нулі, а
   * відсутність. І порівнювати з попереднім місяцем, якого не було, нема з чим.
   */
  it("не заходить раніше за історію", () => {
    const range = AnalyticsDays.range("28", "2026-03-15", "2026-03-06");
    expect(range).toMatchObject({ from: "2026-03-06", days: 10, prev: null });
  });

  it("не порівнює з урізаним попереднім", () => {
    // Поточні 7 днів є цілком, а попередніх — лише три.
    expect(AnalyticsDays.range("7", "2026-03-15", "2026-03-06").prev).toBeNull();
  });

  it("покриття рахується перетином", () => {
    const range = { from: "2026-03-09", to: "2026-03-15" };
    expect(AnalyticsDays.overlap(range, { from: "2026-03-12", to: "2026-03-20" })).toBe(4);
    expect(AnalyticsDays.overlap(range, { from: "2026-03-16", to: "2026-03-20" })).toBe(0);
    expect(AnalyticsDays.overlap(range, { from: null, to: null })).toBe(0);
  });
});

describe("підсумки", () => {
  /*
   * День із тисячею переглядів важить більше, ніж день із десятьма: інакше
   * тиждень, де один вдалий день і шість тихих, показав би середній перегляд
   * тихих днів.
   */
  it("середні зважені переглядами, а не середнє середніх", () => {
    const totals = PeriodTotals.of(
      [day("2026-03-14", 1000, { avgViewSec: 200, avgViewPct: 0.5 }), day("2026-03-15", 10, { avgViewSec: 20, avgViewPct: 0.1 })],
      null,
    );
    expect(totals.avgViewSec).toBeCloseTo((1000 * 200 + 10 * 20) / 1010);
    expect(totals.avgViewPct).toBeCloseTo((1000 * 0.5 + 10 * 0.1) / 1010);
  });

  it("день без переглядів у середнє не йде", () => {
    const totals = PeriodTotals.of([day("2026-03-14", 0, { avgViewSec: 999 }), day("2026-03-15", 5)], null);
    expect(totals.avgViewSec).toBe(120);
  });

  it("без переглядів середнього немає — прочерк, а не нуль", () => {
    const totals = PeriodTotals.of([], null);
    expect(totals).toMatchObject({ views: 0, avgViewSec: null, avgViewPct: null });
  });

  it("CTR складається через кліки, а не усередненням часток", () => {
    const totals = PeriodTotals.of([day("2026-03-15", 10)], {
      rows: [
        { day: "2026-03-14", impressions: 1000, clicks: 100 },
        { day: "2026-03-15", impressions: 100, clicks: 1 },
      ],
      days: 2,
    });
    expect(totals.impressions).toBe(1100);
    expect(totals.ctr).toBeCloseTo(101 / 1100);
    expect(totals.reachDays).toBe(2);
  });

  it("без звіту про покази — не нуль показів, а невідомо", () => {
    const totals = PeriodTotals.of([day("2026-03-15", 10)], { rows: [], days: 0 });
    expect(totals).toMatchObject({ impressions: null, ctr: null, reachDays: 0 });
  });
});

describe("ряд місяцями", () => {
  it("місяць — сума днів, середні зважені, CTR через кліки", () => {
    const days = PeriodTotals.series(
      "2026-01-30",
      "2026-02-02",
      [
        day("2026-01-30", 100, { avgViewSec: 100 }),
        day("2026-01-31", 300, { avgViewSec: 200 }),
        day("2026-02-01", 50),
      ],
      [
        { day: "2026-01-31", impressions: 1000, clicks: 50 },
        { day: "2026-02-01", impressions: 100, clicks: 10 },
      ],
      { from: "2026-01-31", to: "2026-02-02" },
    );
    const [jan, feb] = PeriodTotals.monthly(days);

    expect(jan).toMatchObject({ day: "2026-01-01", views: 400, impressions: 1000 });
    expect(jan!.avgViewSec).toBeCloseTo((100 * 100 + 300 * 200) / 400);
    expect(jan!.ctr).toBeCloseTo(0.05);
    expect(feb).toMatchObject({ day: "2026-02-01", views: 50, impressions: 100 });
    expect(feb!.ctr).toBeCloseTo(0.1);
  });

  it("місяць без жодного дня звіту — покази невідомі", () => {
    const [only] = PeriodTotals.monthly(PeriodTotals.series("2026-03-01", "2026-03-02", [day("2026-03-01", 5)], [], { from: null, to: null }));
    expect(only).toMatchObject({ impressions: null, ctr: null, views: 5 });
  });
});

describe("ряд по днях", () => {
  it("день без рядка — нуль переглядів, а не дірка", () => {
    const series = PeriodTotals.series("2026-03-13", "2026-03-15", [day("2026-03-14", 7)], [], { from: null, to: null });
    expect(series.map((p) => p.views)).toEqual([0, 7, 0]);
    expect(series[0]!.avgViewSec).toBeNull();
  });

  it("покази поза звітом — невідомі, у звіті без рядка — нуль", () => {
    const series = PeriodTotals.series(
      "2026-03-13",
      "2026-03-15",
      [],
      [{ day: "2026-03-15", impressions: 50, clicks: 5 }],
      { from: "2026-03-14", to: "2026-03-15" },
    );
    expect(series.map((p) => p.impressions)).toEqual([null, 0, 50]);
    expect(series[2]!.ctr).toBeCloseTo(0.1);
  });
});
