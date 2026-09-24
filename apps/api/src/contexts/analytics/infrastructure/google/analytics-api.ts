import { googleFetch } from "./request";

/**
 * YouTube Analytics API: таблиця чисел за проміжок.
 *
 * Відповідь — заголовки колонок і рядки масивами. Тут вона перетворюється на
 * об'єкти за іменами колонок, щоб код вище читав `row.views`, а не `row[2]`, і
 * не ламався, коли Google переставить колонки.
 */

const REPORTS = "https://youtubeanalytics.googleapis.com/v2/reports";

export type Row = Record<string, string | number | null>;

type Table = {
  columnHeaders?: { name: string }[];
  rows?: (string | number | null)[][];
};

/**
 * Запит звіту за власним каналом токена.
 *
 * `channel==MINE` — саме той канал, чий це токен: каналів кілька, і в кожного
 * свій, тож чужого тут не підставиш навіть випадково.
 */
export async function analyticsReport(
  channelId: string,
  query: Record<string, string>,
  signal?: AbortSignal,
): Promise<Row[]> {
  const params = new URLSearchParams({ ids: "channel==MINE", ...query });
  const res = await googleFetch(channelId, `${REPORTS}?${params}`, { signal });
  const table = (await res.json()) as Table;

  const names = (table.columnHeaders ?? []).map((c) => c.name);
  return (table.rows ?? []).map((row) => Object.fromEntries(names.map((name, i) => [name, row[i] ?? null])));
}

/** Число з комірки. Порожня чи зіпсована — нуль: в аналітиці це й означає «не було». */
export const num = (value: string | number | null | undefined): number => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Те саме, але порожнеча лишається порожнечею — для середніх, яких могло не бути. */
export const maybe = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
};
