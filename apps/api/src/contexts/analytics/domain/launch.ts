import type { AnalyticsLaunch } from "@ycb/contracts";
import { AnalyticsDays } from "./days";

/**
 * Старт відео: як воно набирало перші дні — проти того, як це зазвичай буває
 * на цьому каналі.
 */

/** Перегляди відео по днях його історії. `publishDay` — день YouTube, коли воно вийшло. */
export type VideoDaily = { id: string; publishDay: string; views: Map<string, number> };

/** З яких відео складається «типове» і на скільки днів його видно. */
function launchSet(others: VideoDaily[], through: string, max: number) {
  const need = Math.max(LaunchComparison.MIN_SAMPLE, Math.ceil(others.length / 2));
  const ages = others.map((o) => LaunchComparison.ageInData(o, through)).sort((a, b) => b - a);
  const horizon = Math.min(max, ages[need - 1] ?? 0);
  const set = horizon > 0 ? others.filter((o) => LaunchComparison.ageInData(o, through) >= horizon) : [];
  return { horizon, curves: set.map((o) => LaunchComparison.cumulative(LaunchComparison.byAge(o, through, horizon))) };
}

export class LaunchComparison {
  /** Скільки днів відео вже прожило в даних. */
  static ageInData(video: VideoDaily, through: string): number {
    return Math.max(0, AnalyticsDays.between(video.publishDay, through) + 1);
  }

  /** Перегляди від дня виходу: [день 0, день 1, …] — не більше `max` днів. */
  static byAge(video: VideoDaily, through: string, max: number): number[] {
    const n = Math.min(max, LaunchComparison.ageInData(video, through));
    const out: number[] = [];
    for (let i = 0; i < n; i += 1) out.push(video.views.get(AnalyticsDays.add(video.publishDay, i)) ?? 0);
    return out;
  }

  static cumulative(values: number[]): number[] {
    let sum = 0;
    return values.map((v) => (sum += v));
  }

  /** Квантиль відсортованого ряду з лінійною інтерполяцією — так його рахують таблиці. */
  static quantile(sorted: number[], q: number): number | null {
    if (sorted.length === 0) return null;
    const at = (sorted.length - 1) * q;
    const low = Math.floor(at);
    const high = Math.ceil(at);
    return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low);
  }

  /** З ким рівняти старт: десять відео, що вийшли перед цим. */
  static readonly PEERS = 10;

  static peersOf(target: VideoDaily, all: VideoDaily[], n = LaunchComparison.PEERS): VideoDaily[] {
    const others = all.filter((v) => v.id !== target.id);
    const before = others
      .filter((v) => v.publishDay <= target.publishDay)
      .sort((a, b) => b.publishDay.localeCompare(a.publishDay))
      .slice(0, n);
    if (before.length >= n) return before;

    const after = others
      .filter((v) => v.publishDay > target.publishDay)
      .sort((a, b) => a.publishDay.localeCompare(b.publishDay))
      .slice(0, n - before.length);
    return [...before, ...after];
  }

  /** Менше за стільки відео — «типового» немає. */
  static readonly MIN_SAMPLE = 3;

  /** Скільки днів старту показувати: чотири тижні — довше старт уже не старт. */
  static readonly DAYS = 28;

  /**
   * Старт по днях: накопичені перегляди цього відео й смуга типового.
   *
   * Лінія самого відео триває, скільки воно прожило; ряд — `max` днів, щоб було
   * видно, куди типове доходить далі й чи встигає це.
   */
  static launchOf(
    target: VideoDaily,
    others: VideoDaily[],
    through: string,
    max = LaunchComparison.DAYS,
  ): AnalyticsLaunch {
    const own = LaunchComparison.cumulative(LaunchComparison.byAge(target, through, max));
    const { horizon, curves } = launchSet(others, through, max);

    const days = Array.from({ length: max }, (_, day) => {
      const peers = day < horizon ? curves.map((curve) => curve[day]!).sort((a, b) => a - b) : [];
      const enough = peers.length >= LaunchComparison.MIN_SAMPLE;
      return {
        day,
        views: own[day] ?? null,
        p25: enough ? LaunchComparison.quantile(peers, 0.25) : null,
        p50: enough ? LaunchComparison.quantile(peers, 0.5) : null,
        p75: enough ? LaunchComparison.quantile(peers, 0.75) : null,
      };
    });

    return { days, sample: curves.length };
  }

  /** Старт одним числом: перегляди за перші `k` днів проти типового за ті самі дні. */
  static launchScore(
    target: VideoDaily,
    others: VideoDaily[],
    through: string,
    k = 7,
  ): { days: number; views: number; typical: number | null; ratio: number | null } | null {
    const age = LaunchComparison.ageInData(target, through);
    if (age === 0) return null;

    const days = Math.min(k, age);
    const views = LaunchComparison.byAge(target, through, days).reduce((a, b) => a + b, 0);

    const { horizon, curves } = launchSet(others, through, LaunchComparison.DAYS);
    const typical =
      days <= horizon && curves.length >= LaunchComparison.MIN_SAMPLE
        ? LaunchComparison.quantile(curves.map((curve) => curve[days - 1]!).sort((a, b) => a - b), 0.5)
        : null;

    return { days, views, typical, ratio: typical ? views / typical : null };
  }
}
