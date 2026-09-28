/**
 * Інтерес до теми з часом: доби, тижні й «чи росте».
 *
 * Джерела віддають числа по днях, а читаються вони тижнями: у переглядів
 * Вікіпедії вихідні помітно тихіші за будні, і добова крива — це пилка, за якою тренду не видно. Тиждень цю пилку знімає, а зміна «цей
 * тиждень проти чотирьох попередніх» — те саме питання, яке ставлять Google
 * Trends, тільки з абсолютними числами замість відносних.
 */

export const INTEREST_SOURCES = ["wiki", "hn"] as const;
export type InterestSource = (typeof INTEREST_SOURCES)[number];

export const DAY_MS = 86_400_000;

/**
 * Значення ряду за добу. Нуль — це прочитаний нуль; доби, якої джерело не
 * знає (Вікіпедія ще не віддала вчорашню), серед точок просто немає.
 */
export type DayValue = { day: number; value: number };

export type Momentum = {
  /** Сума за останній тиждень. `null` — його не знаємо. */
  lastWeek: number | null;
  /** Зміна до середнього за чотири попередні: 0,8 — це +80 %. `null` — нема з чим порівняти. */
  change: number | null;
  rising: boolean;
  falling: boolean;
};

/**
 * Скільки має набратись за тиждень, щоб зміна щось означала.
 *
 * Без порогу «виросло втричі» чіплялось би до статті з десятьма переглядами,
 * які стали тридцятьма, — і дошка кричала б про шум.
 */
const MIN_WEEK: Record<InterestSource, number> = { wiki: 300, hn: 30 };

/** Від +50 % — росте; від −33 % (тобто втричі повільніше за ріст) — спадає. */
const RISE = 0.5;
const FALL = -1 / 3;

/** Тиждень знаємо, коли відомо хоча б стільки діб із семи. */
const MIN_KNOWN_DAYS = 4;

/** База — чотири тижні перед останнім; щонайменше два з них мають бути відомі. */
const BASE_WEEKS = 4;
const MIN_BASE_WEEKS = 2;

const known = (v: number | null): v is number => v !== null;

type Ranked = Pick<Momentum, "change" | "rising">;

export class Interest {
  static dayOf(ms: number): number {
    return Math.floor(ms / DAY_MS);
  }

  /** Останній повний день — учорашній: сьогоднішній ще набирається. */
  static lastFullDay(now: number): number {
    return Interest.dayOf(now) - 1;
  }

  /** `20260928` — так доби записує Вікіпедія. */
  static stamp(day: number): string {
    return new Date(day * DAY_MS).toISOString().slice(0, 10).replaceAll("-", "");
  }

  static isSource(value: unknown): value is InterestSource {
    return typeof value === "string" && (INTEREST_SOURCES as readonly string[]).includes(value);
  }

  /**
   * Тижневі суми від старшого до найновішого; останній тиждень закінчується `end`.
   *
   * Тиждень, у якому відомі не всі доби (Вікіпедія ще не віддала вчорашню),
   * добудовується пропорційно. Інакше крива на кінці обривалась би вниз, а
   * пропуск посеред тижня читався б як падіння — і наступний повний тиждень
   * як «+40 %» на рівному місці.
   */
  static weekly(points: DayValue[], end: number, weeks: number): (number | null)[] {
    const byDay = new Map(points.map((p) => [p.day, p.value]));
    const out: (number | null)[] = [];
    for (let w = weeks - 1; w >= 0; w -= 1) {
      const last = end - w * 7;
      let sum = 0;
      let seen = 0;
      for (let day = last - 6; day <= last; day += 1) {
        const value = byDay.get(day);
        if (value === undefined) continue;
        sum += value;
        seen += 1;
      }
      out.push(seen >= MIN_KNOWN_DAYS ? (sum * 7) / seen : null);
    }
    return out;
  }

  /**
   * Останній тиждень проти середнього за чотири попередні.
   *
   * База з нулем — це не «нескінченний ріст», а нова тема: зміни тоді немає, але
   * якщо тиждень набрав поріг, вона росте.
   */
  static momentum(source: InterestSource, weekly: (number | null)[]): Momentum {
    const lastWeek = weekly.at(-1) ?? null;
    const base = weekly.slice(-1 - BASE_WEEKS, -1).filter(known);
    if (lastWeek === null || base.length < MIN_BASE_WEEKS) {
      return { lastWeek, change: null, rising: false, falling: false };
    }

    const average = base.reduce((a, b) => a + b, 0) / base.length;
    const floor = MIN_WEEK[source];
    const change = average > 0 ? lastWeek / average - 1 : null;
    return {
      lastWeek,
      change,
      rising: lastWeek >= floor && (change === null ? true : change >= RISE),
      // Спад рахується від того, що було помітним: з тридцяти до десяти — це шум.
      falling: change !== null && change <= FALL && average >= floor,
    };
  }

  /**
   * Що сказати про тему одним числом: найсильніший ріст серед джерел, а якщо
   * не росте ніде — зміна першого джерела, де вона взагалі є.
   *
   * Джерела не складаються: перегляди статті й бали на Hacker News — різні
   * речі, і середнє з них не означало б нічого.
   */
  static lead<T extends { source: InterestSource } & Momentum>(items: T[]): T | null {
    const rising = items.filter((i) => i.rising);
    if (rising.length) {
      const strength = (i: T) => (i.change === null ? Number.POSITIVE_INFINITY : i.change);
      return rising.reduce((best, i) => (strength(i) > strength(best) ? i : best));
    }
    return items.find((i) => i.change !== null) ?? null;
  }

  /**
   * Порядок тем у списку: спершу ті, що ростуть, — сильніші вище; далі решта за
   * зміною; без чисел — у кінці.
   */
  static rank(a: Ranked | null, b: Ranked | null): number {
    const tier = (m: Ranked | null) => (m?.rising ? 0 : m?.change !== null && m?.change !== undefined ? 1 : 2);
    // Нова тема без бази — сильніша за будь-який відсоток; скінченним числом,
    // бо різниця двох нескінченностей зламала б порядок.
    const strength = (m: Ranked | null) => m?.change ?? (m?.rising ? 1e12 : 0);
    return tier(a) - tier(b) || strength(b) - strength(a);
  }
}
