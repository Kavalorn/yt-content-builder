/** Підрахунки над числами каналу. */

/** Доба в мілісекундах — міра, у якій тут рахується майже все. */
const DAY_MS = 86_400_000;

/**
 * Календарний день за місцевим часом, `YYYY-MM-DD`.
 *
 * Місцевий, а не UTC, бо на графік дивиться людина, яка живе в місцевому часі:
 * відео, викладене о десятій вечора, має лягти на сьогодні, а не на завтра.
 */
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export class ViewStats {
  static localDay(ts: number): string {
    return dayFormat.format(new Date(ts));
  }

  /** Попередній календарний день — для порівняння «скільки додалось за добу». */
  static dayBefore(day: string): string {
    const at = Date.parse(`${day}T12:00:00`);
    return Number.isNaN(at) ? day : ViewStats.localDay(at - DAY_MS);
  }

  /** Скільки повних днів відео прожило. Щонайменше один: ділити на нуль нема як. */
  static ageDays(publishedAt: number, now: number): number {
    return Math.max(1, (now - publishedAt) / DAY_MS);
  }

  /**
   * Темп: перегляди за добу життя.
   *
   * Єдине число, яким можна чесно порівняти вчорашнє відео з торішнім. Без нього
   * список завжди очолює найстаріше — просто тому, що в нього було більше часу.
   */
  static perDay(views: number, publishedAt: number, now: number): number {
    return views / ViewStats.ageDays(publishedAt, now);
  }

  /** Частка від переглядів — лайки чи коментарі. `null`, коли ділити нема на що. */
  static rate(part: number | null, views: number): number | null {
    return part === null || views <= 0 ? null : part / views;
  }

  /** Середина ряду. `null` — ряд порожній. */
  static median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  }

  /**
   * У скільки разів відео обігнало звичайне для цього каналу. `null` — порівняти
   * нема з чим.
   */
  static outlier(pace: number, channelPace: number | null): number | null {
    if (channelPace === null || channelPace <= 0) return null;
    return pace / channelPace;
  }

  /**
   * Приріст між двома знімками. `null` — попереднього знімка немає.
   *
   * Від'ємне теж буває й теж правда: YouTube чистить накрутки, і перегляди
   * справді іноді меншають. Ховати це означало б малювати криву, якої не було.
   */
  static growth(now: number | null, before: number | null | undefined): number | null {
    return now === null || before === null || before === undefined ? null : now - before;
  }
}
