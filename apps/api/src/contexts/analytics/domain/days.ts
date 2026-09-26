import type { AnalyticsPeriod, AnalyticsRange } from "@ycb/contracts";

/** Дні аналітики й проміжки над ними. */

const DAY_MS = 86_400_000;

const toMs = (day: string): number => Date.parse(`${day}T00:00:00Z`);

const toDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const pacific = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export class AnalyticsDays {
  static add(day: string, n: number): string {
    return toDay(toMs(day) + n * DAY_MS);
  }

  /** Скільки днів від `from` до `to`: той самий день — нуль. */
  static between(from: string, to: string): number {
    return Math.round((toMs(to) - toMs(from)) / DAY_MS);
  }

  /** Усі дні від `from` до `to` включно. Порожньо, якщо кінець раніше за початок. */
  static each(from: string, to: string): string[] {
    const out: string[] = [];
    for (let day = from; day <= to; day = AnalyticsDays.add(day, 1)) out.push(day);
    return out;
  }

  /**
   * День YouTube для миті.
   *
   * Відео, викладене о десятій вечора за Києвом, у Каліфорнії вийшло ще
   * опівдні того ж дня — і саме туди його перегляди поклала аналітика.
   */
  static ofYoutube(ts: number): string {
    return pacific.format(new Date(ts));
  }

  static readonly PERIOD_DAYS: Record<Exclude<AnalyticsPeriod, "all">, number> = {
    "7": 7,
    "28": 28,
    "90": 90,
    "365": 365,
  };

  /** Проміжок, що закінчується останнім днем із числами. */
  static range(period: AnalyticsPeriod, through: string, since: string): AnalyticsRange {
    if (period === "all" || AnalyticsDays.between(since, through) + 1 <= AnalyticsDays.PERIOD_DAYS[period]) {
      const from = since <= through ? since : through;
      return {
        period,
        from,
        to: through,
        days: AnalyticsDays.between(from, through) + 1,
        // Увесь час, або проміжок довший за історію, — порівнювати нема з чим.
        prev: null,
      };
    }

    const n = AnalyticsDays.PERIOD_DAYS[period];
    const from = AnalyticsDays.add(through, -(n - 1));
    const prevFrom = AnalyticsDays.add(from, -n);
    return {
      period,
      from,
      to: through,
      days: n,
      // Попередній проміжок урізаний історією — порівнювати неповний із повним не можна.
      prev: prevFrom >= since ? { from: prevFrom, to: AnalyticsDays.add(from, -1) } : null,
    };
  }

  /** Скільки днів проміжку покриває інший проміжок. */
  static overlap(
    range: { from: string; to: string },
    cover: { from: string | null; to: string | null },
  ): number {
    if (!cover.from || !cover.to) return 0;
    const from = range.from > cover.from ? range.from : cover.from;
    const to = range.to < cover.to ? range.to : cover.to;
    return to < from ? 0 : AnalyticsDays.between(from, to) + 1;
  }
}
