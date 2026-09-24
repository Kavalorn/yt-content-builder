import type { AnalyticsPeriod, AnalyticsRange } from "@ycb/contracts";

/**
 * Дні аналітики й проміжки над ними.
 *
 * YouTube Analytics рахує добу за тихоокеанським часом, і день у його рядах —
 * це мітка `YYYY-MM-DD`, а не мить. Тому вся арифметика тут іде над рядками в
 * UTC: годинник сервера в Києві не має права зсунути «22 вересня» на
 * двадцять третє лише тому, що тут уже північ.
 */

const DAY_MS = 86_400_000;

const toMs = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const addDays = (day: string, n: number): string => toDay(toMs(day) + n * DAY_MS);

/** Скільки днів від `from` до `to`: той самий день — нуль. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((toMs(to) - toMs(from)) / DAY_MS);

/** Усі дні від `from` до `to` включно. Порожньо, якщо кінець раніше за початок. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) out.push(day);
  return out;
}

const pacific = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * День YouTube для миті.
 *
 * Відео, викладене о десятій вечора за Києвом, у Каліфорнії вийшло ще
 * опівдні того ж дня — і саме туди його перегляди поклала аналітика.
 */
export const youtubeDay = (ts: number): string => pacific.format(new Date(ts));

export const PERIOD_DAYS: Record<Exclude<AnalyticsPeriod, "all">, number> = {
  "7": 7,
  "28": 28,
  "90": 90,
  "365": 365,
};

/**
 * Проміжок, що закінчується останнім днем із числами.
 *
 * Не сьогоднішнім: аналітика відстає на два-три дні, і «останні 7 днів» до
 * сьогодні мали б три порожні дні в кінці — графік завжди падав би в нуль, а
 * порівняння з попереднім тижнем завжди було б програшним.
 *
 * Початок не заходить раніше за перший день історії: дні, яких у каналу ще не
 * було, — не нулі, а відсутність.
 */
export function rangeOf(period: AnalyticsPeriod, through: string, since: string): AnalyticsRange {
  if (period === "all" || daysBetween(since, through) + 1 <= PERIOD_DAYS[period]) {
    const from = since <= through ? since : through;
    return {
      period,
      from,
      to: through,
      days: daysBetween(from, through) + 1,
      // Увесь час, або проміжок довший за історію, — порівнювати нема з чим.
      prev: null,
    };
  }

  const n = PERIOD_DAYS[period];
  const from = addDays(through, -(n - 1));
  const prevFrom = addDays(from, -n);
  return {
    period,
    from,
    to: through,
    days: n,
    // Попередній проміжок урізаний історією — порівнювати неповний із повним не можна.
    prev: prevFrom >= since ? { from: prevFrom, to: addDays(from, -1) } : null,
  };
}

/** Скільки днів проміжку покриває інший проміжок. */
export function overlap(
  range: { from: string; to: string },
  cover: { from: string | null; to: string | null },
): number {
  if (!cover.from || !cover.to) return 0;
  const from = range.from > cover.from ? range.from : cover.from;
  const to = range.to < cover.to ? range.to : cover.to;
  return to < from ? 0 : daysBetween(from, to) + 1;
}
