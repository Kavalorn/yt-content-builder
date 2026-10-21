import { describe, expect, it } from "vitest";
import { HnSeries, type HnSample, type HnTick } from "./hn-series";

/**
 * Часові ряди Hacker News: що записувати, що малювати й що лишати після
 * проріджування. Головне — не намалювати того, чого збирач не бачив.
 */

const MIN = 60_000;
const HOUR = 60 * MIN;
const CREATED = Date.UTC(2026, 9, 20, 9);

const sample = (ageMin: number, score: number, rank: number | null = null): HnSample => ({
  at: CREATED + ageMin * MIN,
  score,
  comments: 0,
  rank,
});

/** Обходи молодих історій кожні дві хвилини з `fromMin` до `toMin` хвилини життя історії. */
const youngTicks = (fromMin: number, toMin: number): HnTick[] => {
  const ticks: HnTick[] = [];
  for (let m = fromMin; m <= toMin; m += 2) {
    const at = CREATED + m * MIN;
    ticks.push({ at, createdFrom: at - 6 * HOUR, createdTo: at, minScore: 0 });
  }
  return ticks;
};

describe("замір", () => {
  it("пишеться лише тоді, коли щось змінилось", () => {
    const point = { score: 5, comments: 1, rank: null };
    expect(HnSeries.changed(null, point)).toBe(true);
    expect(HnSeries.changed(point, { ...point })).toBe(false);
    expect(HnSeries.changed(point, { ...point, score: 6 })).toBe(true);
    expect(HnSeries.changed(point, { ...point, comments: 2 })).toBe(true);
    expect(HnSeries.changed(point, { ...point, rank: 12 })).toBe(true);
  });

  it("місце зберігається лише на головній", () => {
    expect(HnSeries.frontRank(1)).toBe(1);
    expect(HnSeries.frontRank(30)).toBe(30);
    expect(HnSeries.frontRank(31)).toBeNull();
    expect(HnSeries.frontRank(null)).toBeNull();
  });
});

describe("лінія для графіка", () => {
  it("бере останній замір до кожної точки", () => {
    const trail = HnSeries.trail({
      createdAt: CREATED,
      now: CREATED + 60 * MIN,
      samples: [sample(1, 1), sample(15, 8), sample(40, 50)],
      ticks: youngTicks(1, 60),
      points: 5,
      maxSpanMs: 48 * HOUR,
      bestRank: 4,
    });
    // Час квадратичний: точки на 0; 3,75; 15; 33,75 і 60 хвилині.
    expect(trail.points).toEqual([null, 1, 8, 8, 50]);
    expect(trail.spanHours).toBe(1);
    expect(trail.bestRank).toBe(4);
  });

  it("місце на головній — з того самого заміру, що й бали", () => {
    const trail = HnSeries.trail({
      createdAt: CREATED,
      now: CREATED + 60 * MIN,
      samples: [sample(1, 1), sample(15, 8, 12), sample(40, 50, 3)],
      ticks: [...youngTicks(1, 9), ...youngTicks(13, 60)],
      points: 5,
      maxSpanMs: 48 * HOUR,
      bestRank: 3,
    });
    expect(trail.points).toEqual([null, 1, 8, 8, 50]);
    expect(trail.ranks).toEqual([null, null, 12, 12, 3]);
  });

  it("рветься там, де збирач не дивився", () => {
    // Сервер стояв з 10-ї по 50-ту хвилину.
    const ticks = [...youngTicks(1, 9), ...youngTicks(51, 60)];
    const trail = HnSeries.trail({
      createdAt: CREATED,
      now: CREATED + 60 * MIN,
      samples: [sample(1, 1), sample(7, 8), sample(53, 90)],
      ticks,
      points: 5,
      maxSpanMs: 48 * HOUR,
      bestRank: null,
    });
    // На 33,75 хвилині ніхто не дивився — розрив; на 60-й уже знову видно.
    expect(trail.points).toEqual([null, 1, 8, null, 90]);
  });

  it("обхід історій іншого віку цю не бачив", () => {
    // Обходи були, але дивились лише на старші за шість годин.
    const ticks: HnTick[] = youngTicks(1, 60).map((t) => ({
      ...t,
      createdFrom: t.at - 48 * HOUR,
      createdTo: t.at - 6 * HOUR,
    }));
    const trail = HnSeries.trail({
      createdAt: CREATED,
      now: CREATED + 60 * MIN,
      samples: [sample(1, 1), sample(30, 20)],
      ticks,
      points: 3,
      maxSpanMs: 48 * HOUR,
      bestRank: null,
    });
    expect(trail.points).toEqual([null, null, null]);
  });

  it("не тягнеться далі межі, хоч би якою старою була історія", () => {
    const trail = HnSeries.trail({
      createdAt: CREATED,
      now: CREATED + 7 * 24 * HOUR,
      samples: [sample(1, 1)],
      ticks: [],
      points: 24,
      maxSpanMs: 48 * HOUR,
      bestRank: null,
    });
    expect(trail.points).toHaveLength(24);
    expect(trail.spanHours).toBe(48);
  });
});

describe("типова лінія", () => {
  it("медіана в кожній точці по тих історіях, що мають там замір", () => {
    const lines = [
      [null, 1, 10, 100],
      [null, 3, 30, null],
      [null, 2, 20, 300],
      [null, 4, null, 200],
    ];
    expect(HnSeries.typical(lines, 3)).toEqual([null, 2.5, 20, 200]);
  });

  it("не спадає: де медіана пішла вниз, сусідні точки зливаються в середнє", () => {
    // Різні історії в сусідніх точках дали пилку 97 → 170 → 65 → 124.
    expect(HnSeries.rising([6, 97, 170, 65, 124])).toEqual([6, 97, 117.5, 117.5, 124]);
    expect(HnSeries.rising([null, 5, null, 3, 9])).toEqual([null, 4, null, 4, 9]);
  });

  it("точки, які бачили в замалої кількості історій, лишаються порожніми", () => {
    expect(HnSeries.typical([[5, 7], [9, null]], 2)).toEqual([7, null]);
    expect(HnSeries.typical([], 1)).toEqual([]);
  });
});

describe("бали на мить", () => {
  it("останній замір до неї, якщо тоді хтось дивився", () => {
    const samples = [sample(1, 1), sample(7, 8)];
    expect(HnSeries.scoreAt(samples, youngTicks(1, 30), CREATED, CREATED + 20 * MIN)).toBe(8);
    expect(HnSeries.scoreAt(samples, youngTicks(1, 30), CREATED, CREATED + 5 * MIN)).toBe(1);
  });

  it("невідомі, якщо перед нею збирач довго не дивився", () => {
    // Останній обхід — на 9-й хвилині, а питаємо про 40-ву.
    expect(HnSeries.scoreAt([sample(7, 8)], youngTicks(1, 9), CREATED, CREATED + 40 * MIN)).toBeNull();
  });
});

describe("проріджування", () => {
  it("лишає по замірові на кожен вік сітки, перший і останній", () => {
    // Замір щохвилини дві години поспіль — бали росли весь час.
    const samples = Array.from({ length: 121 }, (_, m) => sample(m, m + 1));
    const kept = HnSeries.keep(samples, CREATED);
    expect(kept.size).toBeLessThan(30);
    expect(kept.has(samples[0]!.at)).toBe(true);
    expect(kept.has(samples[120]!.at)).toBe(true);
    expect(kept.has(CREATED + 15 * MIN)).toBe(true);
    expect(kept.has(CREATED + 16 * MIN)).toBe(false);
  });

  it("значення в точках сітки після проріджування те саме", () => {
    const samples = [
      sample(1, 1),
      sample(3, 2),
      sample(7, 9),
      sample(9, 11),
      sample(26, 40),
      sample(31, 44),
      sample(33, 47),
      sample(35, 52),
      sample(200, 300),
    ];
    const kept = HnSeries.keep(samples, CREATED);
    const thinned = samples.filter((s) => kept.has(s.at));
    expect(kept.has(CREATED + 31 * MIN)).toBe(false);
    expect(kept.has(CREATED + 33 * MIN)).toBe(false);
    const valueAt = (list: HnSample[], ageMin: number) =>
      [...list].reverse().find((s) => s.at <= CREATED + ageMin * MIN)?.score ?? null;
    for (const age of [2, 4, 6, 8, 10, 25, 30, 180, 240, 2880]) {
      expect(valueAt(thinned, age)).toBe(valueAt(samples, age));
    }
  });
});
