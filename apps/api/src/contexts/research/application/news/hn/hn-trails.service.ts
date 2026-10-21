import { Injectable } from "@nestjs/common";
import type { StoryTrail, StoryTrailDetail } from "@ycb/contracts";
import { HnSeries } from "../../../domain/news/hn-series";
import { HnRepository } from "../../../infrastructure/news/hn/hn.repository";

/** Точок на графіку: на вузькому стовпці більше не розрізнити. */
const POINTS = 24;
/** Точок на великому графіку — учетверо густіше, а пропуски так само чесні. */
const DETAIL_POINTS = 96;
/** Графік не тягнеться далі двох діб: потім бали на HN уже стоять. */
const MAX_SPAN_MS = 48 * 3_600_000;
/** Новини стрічки з Hacker News мають id `hn:<номер історії>`. */
const PREFIX = "hn:";

/** Типова історія — з тих, що потрапили на головну за останній тиждень. */
const TYPICAL_WINDOW_MS = 7 * 24 * 3_600_000;
/** Менше історій у точці — медіана там випадкова, і точки немає. */
const TYPICAL_MIN_LINES = 8;
/** Типова лінія міняється повільно, а стрічку перечитують щохвилини. */
const TYPICAL_TTL_MS = 10 * 60_000;

/** Графіки для стрічки: як набирала бали кожна історія Hacker News на сторінці. */
@Injectable()
export class HnTrailsService {
  /** Типова лінія — окремо для кожної густоти сітки. */
  private readonly cached = new Map<number, { at: number; points: (number | null)[] | null }>();

  constructor(private readonly hn: HnRepository) {}

  /** За id новин стрічки; без замірів історії в мапі немає. */
  trailsOf(storyIds: readonly string[], now = Date.now(), points = POINTS): Map<string, StoryTrail> {
    const ids = storyIds.filter((id) => id.startsWith(PREFIX)).map((id) => Number(id.slice(PREFIX.length)));
    const inputs = this.hn.trails(ids.filter(Number.isInteger));
    const trails = new Map<string, StoryTrail>();
    if (inputs.size === 0) return trails;

    const oldest = Math.min(...[...inputs.values()].map((i) => i.createdAt));
    const ticks = this.hn.ticks(oldest);
    for (const [id, input] of inputs) {
      if (input.samples.length === 0) continue;
      trails.set(`${PREFIX}${id}`, HnSeries.trail({ ...input, now, ticks, points, maxSpanMs: MAX_SPAN_MS }));
    }
    return trails;
  }

  /** Одна історія густіше, ніж у стрічці, і типова лінія на тій самій сітці — для великого графіка. */
  detail(storyId: string, now = Date.now()): StoryTrailDetail {
    return {
      trail: this.trailsOf([storyId], now, DETAIL_POINTS).get(storyId) ?? null,
      typical: this.typical(now, DETAIL_POINTS),
    };
  }

  /**
   * Хід типової історії, що потрапила на головну: медіана по точках повних
   * двох діб. Кожна історія береться так, ніби їй уже дві доби, — тоді точки
   * в усіх на тих самих хвилинах, а те, чого ще не було, лишається `null`.
   */
  typical(now = Date.now(), points = POINTS): (number | null)[] | null {
    const cached = this.cached.get(points);
    if (cached && now - cached.at < TYPICAL_TTL_MS) return cached.points;

    const inputs = [...this.hn.trails(this.hn.frontPageSince(now - TYPICAL_WINDOW_MS)).values()].filter(
      (input) => input.samples.length > 0,
    );
    let line: (number | null)[] | null = null;
    if (inputs.length > 0) {
      const ticks = this.hn.ticks(Math.min(...inputs.map((i) => i.createdAt)));
      const lines = inputs.map(
        (input) =>
          HnSeries.trail({ ...input, now: input.createdAt + MAX_SPAN_MS, ticks, points, maxSpanMs: MAX_SPAN_MS })
            .points,
      );
      const typical = HnSeries.typical(lines, TYPICAL_MIN_LINES);
      line = typical.some((p) => p !== null) ? typical : null;
    }
    this.cached.set(points, { at: now, points: line });
    return line;
  }
}
