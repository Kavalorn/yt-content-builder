/**
 * Часові ряди Hacker News: як історія набирала бали з першої хвилини.
 *
 * Збирач дивиться на всі нові історії, а не лише на ті, що вже на головній:
 * щоб колись передбачати, що злетить, треба бачити й ті, що не злетіли. Тому
 * правила тут про дві речі — не роздути базу тисячею мертвих історій на добу
 * і не намалювати на графіку того, чого ми не бачили.
 */

const MINUTE = 60_000;

/** Головна HN — перші тридцять місць. Нижче місце змінюється щохвилини й майже нічого не каже. */
export const FRONT_PAGE = 30;

/**
 * Вікно перед точкою графіка, у якому має бути обхід, — крок графіка, але не
 * менше п'яти хвилин і не більше двадцяти. Молоді історії обходяться кожні
 * дві хвилини, старші — кожні п'ятнадцять: за таке вікно обхід або був, або
 * сервер стояв. Ширше вікно на довгому графіку видавало б за побачене години,
 * коли ніхто не дивився.
 */
const COVER_MIN_MS = 5 * MINUTE;
const COVER_MAX_MS = 20 * MINUTE;

/**
 * Вік у хвилинах, на якому замір лишається після проріджування: густо на
 * початку, де вирішується доля історії, і рідко потім, коли бали вже стоять.
 */
const KEEP_AGES_MIN = [
  2, 4, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 90, 105, 120, 150, 180, 240, 300, 360, 480, 600, 720,
  960, 1200, 1440, 1800, 2160, 2520, 2880,
];

export type HnPoint = { score: number; comments: number; rank: number | null };

export type HnSample = HnPoint & { at: number };

/**
 * Один обхід: коли був і які історії бачив — створені в межах `createdFrom..createdTo`
 * і не менше ніж з `minScore` балами (старші за шість годин обходяться лише живі).
 *
 * Історія, якої в обході не було, теж побачена: у неї менше за `minScore`, тобто
 * вона так і стоїть біля останнього заміру. Тому для графіка важить лише вік.
 */
export type HnTick = { at: number; createdFrom: number; createdTo: number; minScore: number };

/**
 * Лінія для графіка: бали в точках від публікації і місце на головній у ті
 * самі миті. `null` у балах — тоді ніхто не дивився; у місці — не на головній
 * або теж не дивились.
 */
export type HnTrail = {
  points: (number | null)[];
  ranks: (number | null)[];
  spanHours: number;
  bestRank: number | null;
};

export class HnSeries {
  static readonly FRONT_PAGE = FRONT_PAGE;

  /** Місце, яке зберігаємо: лише на головній, інакше `null`. */
  static frontRank(position: number | null | undefined): number | null {
    return position && position <= FRONT_PAGE ? position : null;
  }

  /**
   * Чи писати новий замір. Лише зміна: значення між замірами відновлюється
   * останнім відомим, а журнал обходів каже, де ми справді дивились.
   */
  static changed(prev: HnPoint | null, next: HnPoint): boolean {
    return prev === null || prev.score !== next.score || prev.comments !== next.comments || prev.rank !== next.rank;
  }

  /**
   * Бали в `points` точках від публікації до віку історії, але не далі
   * `maxSpanMs`.
   *
   * Час іде квадратично: точка `i` стоїть на `span·(i/(n−1))²`. Доля історії
   * вирішується в перші години, і на рівній шкалі весь її зліт стискався б у
   * вертикальну риску біля лівого краю, а решта графіка була б рівною полицею.
   *
   * Точка відома, якщо в її проміжку був обхід, що бачив цю історію. Тоді
   * значення — останній замір до неї. Інакше `null`, і графік рветься: сервер
   * стояв або комп спав, і рівна лінія на цьому місці була б вигадкою.
   *
   * `samples` і `ticks` — за зростанням часу.
   */
  static trail(input: {
    createdAt: number;
    now: number;
    samples: readonly HnSample[];
    ticks: readonly HnTick[];
    points: number;
    maxSpanMs: number;
    bestRank: number | null;
  }): HnTrail {
    const { createdAt, samples, ticks } = input;
    const n = Math.max(2, input.points);
    const span = Math.min(Math.max(input.now - createdAt, 0), input.maxSpanMs);
    const ageAt = (i: number) => span * (i / (n - 1)) ** 2;

    const points: (number | null)[] = [];
    const ranks: (number | null)[] = [];
    let s = -1;
    for (let i = 0; i < n; i++) {
      const at = createdAt + ageAt(i);
      while (s + 1 < samples.length && samples[s + 1]!.at <= at) s += 1;
      const last = s >= 0 ? samples[s]! : null;

      const step = ageAt(Math.max(i, 1)) - ageAt(Math.max(i, 1) - 1);
      const window = Math.min(Math.max(step, COVER_MIN_MS), COVER_MAX_MS);
      const seen = last && HnSeries.seen(ticks, createdAt, at - window, at) ? last : null;
      points.push(seen?.score ?? null);
      ranks.push(seen?.rank ?? null);
    }

    return { points, ranks, spanHours: span / 3_600_000, bestRank: input.bestRank };
  }

  /**
   * Типова лінія — медіана балів у кожній точці по лініях багатьох історій.
   * Точка, яку бачили в менше ніж `minLines` історій, — `null`: медіана трьох
   * випадкових історій — ще не «типово».
   *
   * Сервер стоїть то тут, то там, і в сусідніх точках медіана йде по різних
   * історіях — тоді вона може й упасти, хоч бали з віком не меншають. Таку
   * пилку вирівнює `rising`.
   */
  static typical(lines: readonly (readonly (number | null)[])[], minLines: number): (number | null)[] {
    const n = Math.max(0, ...lines.map((line) => line.length));
    const medians = Array.from({ length: n }, (_, i) => {
      const values = lines
        .map((line) => line[i] ?? null)
        .filter((v): v is number => v !== null)
        .sort((a, b) => a - b);
      if (values.length < Math.max(1, minLines)) return null;
      const mid = values.length >> 1;
      return values.length % 2 === 1 ? values[mid]! : (values[mid - 1]! + values[mid]!) / 2;
    });
    return HnSeries.rising(medians);
  }

  /**
   * Найближча неспадна лінія: сусідні точки, що йдуть униз, зливаються в
   * середнє (pool adjacent violators). Порожні точки лишаються порожніми.
   */
  static rising(values: readonly (number | null)[]): (number | null)[] {
    const at = values.flatMap((v, i) => (v === null ? [] : [i]));
    const blocks: { sum: number; count: number }[] = [];
    for (const i of at) {
      blocks.push({ sum: values[i]!, count: 1 });
      while (blocks.length > 1) {
        const last = blocks.at(-1)!;
        const prev = blocks.at(-2)!;
        if (prev.sum / prev.count <= last.sum / last.count) break;
        prev.sum += last.sum;
        prev.count += last.count;
        blocks.pop();
      }
    }
    const out = [...values];
    let k = 0;
    for (const block of blocks) {
      for (let j = 0; j < block.count; j++) out[at[k++]!] = block.sum / block.count;
    }
    return out;
  }

  /**
   * Чи дивився на історію якийсь обхід у проміжку `(from, to]`. Без цього
   * останній замір до моменту — не значення в цей момент: сервер міг стояти.
   */
  static seen(ticks: readonly HnTick[], createdAt: number, from: number, to: number): boolean {
    for (let t = HnSeries.firstAfter(ticks, from); t < ticks.length && ticks[t]!.at <= to; t++) {
      const tick = ticks[t]!;
      if (tick.createdFrom <= createdAt && createdAt <= tick.createdTo) return true;
    }
    return false;
  }

  /**
   * Бали на мить `at`: останній замір до неї, якщо в останні `COVER_MAX_MS`
   * перед нею історію хтось бачив. Інакше `null`.
   */
  static scoreAt(samples: readonly HnSample[], ticks: readonly HnTick[], createdAt: number, at: number): number | null {
    let last: HnSample | null = null;
    for (const sample of samples) {
      if (sample.at > at) break;
      last = sample;
    }
    return last && HnSeries.seen(ticks, createdAt, at - COVER_MAX_MS, at) ? last.score : null;
  }

  /** Перший обхід, пізніший за `time`, — двійковим пошуком: обходів за дві доби тисячі. */
  private static firstAfter(ticks: readonly HnTick[], time: number): number {
    let lo = 0;
    let hi = ticks.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (ticks[mid]!.at <= time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /**
   * Які заміри лишити, коли історія вже дозріла: останній до кожного віку з
   * сітки, а також перший і останній. Значення в точках сітки після цього не
   * змінюється — воно й так бралось як останній замір до неї.
   *
   * `samples` — за зростанням часу. Повертає їхні `at`.
   */
  static keep(samples: readonly HnSample[], createdAt: number): Set<number> {
    const kept = new Set<number>();
    if (samples.length === 0) return kept;
    kept.add(samples[0]!.at);
    kept.add(samples[samples.length - 1]!.at);

    let s = -1;
    for (const age of KEEP_AGES_MIN) {
      const border = createdAt + age * MINUTE;
      while (s + 1 < samples.length && samples[s + 1]!.at <= border) s += 1;
      if (s >= 0) kept.add(samples[s]!.at);
    }
    return kept;
  }
}
