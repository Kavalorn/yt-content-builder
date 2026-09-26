import { Injectable } from "@nestjs/common";
import { GoogleApiClient } from "./google-api.client";

const REPORTS = "https://youtubeanalytics.googleapis.com/v2/reports";

export type Row = Record<string, string | number | null>;

type Table = { columnHeaders?: { name: string }[]; rows?: (string | number | null)[][] };

/** Комірки звіту YouTube Analytics. */
export class AnalyticsCell {
  /** Порожня чи зіпсована — нуль: в аналітиці це й означає «не було». */
  static num(value: string | number | null | undefined): number {
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  /** Порожнеча лишається порожнечею — для середніх, яких могло не бути. */
  static maybe(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined || value === "") return null;
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : null;
  }

  /** Відсотки Google → частка. */
  static share(value: string | number | null | undefined): number | null {
    const n = AnalyticsCell.maybe(value);
    return n === null ? null : n / 100;
  }
}

/**
 * YouTube Analytics API: таблиця чисел за проміжок, рядки — об'єктами за
 * іменами колонок, щоб перестановка колонок у Google нічого не ламала.
 */
@Injectable()
export class YouTubeAnalyticsApi {
  constructor(private readonly google: GoogleApiClient) {}

  /** `channel==MINE` — саме канал токена: чужого тут не підставиш навіть випадково. */
  async report(channelId: string, query: Record<string, string>, signal?: AbortSignal): Promise<Row[]> {
    const params = new URLSearchParams({ ids: "channel==MINE", ...query });
    const table = (await (await this.google.fetch(channelId, `${REPORTS}?${params}`, { signal })).json()) as Table;
    const names = (table.columnHeaders ?? []).map((c) => c.name);
    return (table.rows ?? []).map((row) => Object.fromEntries(names.map((name, i) => [name, row[i] ?? null])));
  }
}
