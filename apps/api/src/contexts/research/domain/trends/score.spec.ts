import { describe, expect, it } from "vitest";
import { channelBase, median, scoreVideo, sortScored } from "./score";
import type { Channel, Video } from "./types";

/**
 * Дошка трендів тримається на одному твердженні: тренд — це не «багато
 * переглядів», а «незвично багато ДЛЯ ЦЬОГО каналу». Воно й перевіряється —
 * бо саме його найлегше зламати, додавши «ще один множник», після якого вгорі
 * знову стануть мільйонники.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 2, 15, 12);

const channel = (over: Partial<Channel> = {}): Channel => ({
  id: "ch",
  title: "Канал",
  median: 40_000,
  ...over,
});

const video = (over: Partial<Video> = {}): Video => ({
  id: "v",
  title: "Відео",
  thumb: null,
  publishedAt: NOW - 2 * DAY,
  durationSec: 600,
  views: 100_000,
  likes: 2_000,
  comments: 100,
  seenAt: NOW,
  prevViews: null,
  prevSeen: null,
  hidden: 0,
  ...over,
});

describe("медіана", () => {
  it("порожнього немає", () => {
    expect(median([])).toBeNull();
  });

  it("з парної кількості — середнє двох середніх", () => {
    expect(median([1, 3, 5, 7])).toBe(4);
  });

  it("один вибух не зсуває її, на відміну від середнього", () => {
    expect(median([10, 10, 10, 10, 1_000_000])).toBe(10);
  });
});

describe("база каналу", () => {
  const mature = (views: number, ageDays: number) =>
    video({ views, publishedAt: NOW - ageDays * DAY });

  it("рахується лише з дозрілих відео", () => {
    const videos = [
      mature(10_000, 30),
      mature(20_000, 28),
      mature(30_000, 26),
      mature(40_000, 24),
      mature(50_000, 22),
      // Вчорашнє: переглядів мало не тому, що погане, а тому що вчорашнє.
      mature(100, 1),
    ];

    expect(channelBase(videos, NOW, 21)).toEqual({ median: 30_000, sample: 5 });
  });

  it("на малій вибірці бази немає — і це не нуль", () => {
    const videos = [mature(10_000, 30), mature(20_000, 28), mature(30_000, 26)];

    expect(channelBase(videos, NOW, 21)).toEqual({ median: null, sample: 3 });
  });
});

describe("оцінка відео", () => {
  it("те саме число переглядів важить по-різному на різних каналах", () => {
    const small = scoreVideo(video({ views: 500_000 }), channel({ median: 40_000 }), {
      now: NOW,
      shortMaxSec: 90,
    });
    const big = scoreVideo(video({ views: 500_000 }), channel({ median: 500_000 }), {
      now: NOW,
      shortMaxSec: 90,
    });

    expect(small.outlier).toBeGreaterThan(big.outlier!);
    expect(small.heat).toBeGreaterThan(big.heat);
  });

  it("без бази каналу незвичайності немає, але відео не зникає", () => {
    const scored = scoreVideo(video(), channel({ median: null }), {
      now: NOW,
      shortMaxSec: 90,
    });

    expect(scored.outlier).toBeNull();
    expect(scored.heat).toBe(0);
    expect(scored.vph).toBeGreaterThan(0);
  });

  it("при однаковій незвичайності свіже стоїть вище за старе", () => {
    const fresh = scoreVideo(video({ publishedAt: NOW - DAY }), channel(), {
      now: NOW,
      shortMaxSec: 90,
    });
    const old = scoreVideo(video({ publishedAt: NOW - 14 * DAY }), channel(), {
      now: NOW,
      shortMaxSec: 90,
    });

    expect(fresh.outlier).toBe(old.outlier);
    expect(fresh.heat).toBeGreaterThan(old.heat);
  });

  it("невідома тривалість — це не шортс", () => {
    const opts = { now: NOW, shortMaxSec: 90 };

    expect(scoreVideo(video({ durationSec: 45 }), channel(), opts).isShort).toBe(true);
    expect(scoreVideo(video({ durationSec: 0 }), channel(), opts).isShort).toBe(false);
  });

  it("розгін рахується з різниці обходів, а не з усього життя", () => {
    const scored = scoreVideo(
      video({
        publishedAt: NOW - 10 * DAY,
        views: 240_000,
        prevViews: 220_000,
        prevSeen: NOW - 10 * HOUR,
        seenAt: NOW,
      }),
      channel(),
      { now: NOW, shortMaxSec: 90 },
    );

    // За життя — 1000 переглядів на годину; за останні десять годин — удвічі більше.
    expect(scored.vph).toBe(1_000);
    expect(scored.growth).toBe(2_000);
    expect(scored.rising).toBe(2);
  });

  it("один обхід — розгону ще не знаємо", () => {
    const scored = scoreVideo(video(), channel(), { now: NOW, shortMaxSec: 90 });

    expect(scored.growth).toBeNull();
    expect(scored.rising).toBeNull();
  });
});

describe("порядок на дошці", () => {
  it("за свіжістю — найновіше вгорі, хай там що з переглядами", () => {
    const opts = { now: NOW, shortMaxSec: 90 };
    const scored = [
      scoreVideo(video({ id: "old", publishedAt: NOW - 9 * DAY, views: 900_000 }), channel(), opts),
      scoreVideo(video({ id: "new", publishedAt: NOW - HOUR, views: 100 }), channel(), opts),
    ];

    expect(sortScored(scored, "fresh").map((v) => v.id)).toEqual(["new", "old"]);
    expect(sortScored(scored, "views").map((v) => v.id)).toEqual(["old", "new"]);
  });

  const opts = { now: NOW, shortMaxSec: 90 };
  const ids = (list: ReturnType<typeof sortScored>) => list.map((v) => v.id);

  it("множник — без поправки на вік: давній вибух вище за свіжий слабший", () => {
    // 10× два тижні тому проти 5× учора: «незвичне» віддає перевагу свіжому,
    // голий множник — більшому.
    const old = scoreVideo(video({ id: "old", publishedAt: NOW - 13 * DAY, views: 400_000 }), channel(), opts);
    const fresh = scoreVideo(video({ id: "fresh", publishedAt: NOW - DAY, views: 200_000 }), channel(), opts);

    expect(ids(sortScored([old, fresh], "heat"))).toEqual(["fresh", "old"]);
    expect(ids(sortScored([fresh, old], "outlier"))).toEqual(["old", "fresh"]);
  });

  it("зростання перевертає числовий порядок", () => {
    const small = scoreVideo(video({ id: "small", views: 10_000 }), channel(), opts);
    const big = scoreVideo(video({ id: "big", views: 90_000 }), channel(), opts);

    expect(ids(sortScored([small, big], "views"))).toEqual(["big", "small"]);
    expect(ids(sortScored([big, small], "views", "asc"))).toEqual(["small", "big"]);
  });

  it("невідоме — у кінці, куди б не дивився порядок", () => {
    const known = scoreVideo(video({ id: "known" }), channel(), opts);
    const unknown = scoreVideo(video({ id: "unknown" }), channel({ median: null }), opts);
    const noLength = scoreVideo(video({ id: "noLength", durationSec: 0 }), channel(), opts);

    expect(ids(sortScored([unknown, known], "outlier"))).toEqual(["known", "unknown"]);
    expect(ids(sortScored([unknown, known], "outlier", "asc"))).toEqual(["known", "unknown"]);
    expect(ids(sortScored([noLength, known], "duration", "asc"))).toEqual(["known", "noLength"]);
  });

  it("за каналом — групами за абеткою, у групі найбільший множник спершу", () => {
    const alpha = channel({ id: "a", title: "Alpha" });
    const beta = channel({ id: "b", title: "beta" });
    const list = [
      scoreVideo(video({ id: "b1", views: 50_000 }), beta, opts),
      scoreVideo(video({ id: "a1", views: 150_000, publishedAt: NOW - DAY }), alpha, opts),
      // Старе, але вдесятеро: «незвичне» поставило б його нижче за вчорашнє a1
      // (3,75×), а в групі порядок мусить збігатися з множником, який видно поруч.
      scoreVideo(video({ id: "a2", views: 400_000, publishedAt: NOW - 13 * DAY }), alpha, opts),
    ];
    expect(ids(sortScored(list, "heat")).indexOf("a1")).toBeLessThan(
      ids(sortScored(list, "heat")).indexOf("a2"),
    );

    // Регістр не розводить канали: «beta» стоїть після «Alpha», а не перед нею.
    expect(ids(sortScored(list, "channel"))).toEqual(["a2", "a1", "b1"]);
    // Напрям перевертає лише абетку — усередині каналу найкраще все одно спершу.
    expect(ids(sortScored(list, "channel", "desc"))).toEqual(["b1", "a2", "a1"]);
  });
});
