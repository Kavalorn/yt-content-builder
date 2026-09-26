import type { AnalyticsAudience, AnalyticsPart, AnalyticsShare, AnalyticsTraffic } from "@ycb/contracts";
import { AnalyticsLabels } from "./labels";

/** Розклади: з чого складаються перегляди. */

/** Рядок розкладу, як він лежить у базі. */
export type SliceRow = {
  key: string;
  views: number;
  minutes: number;
  avgViewPct?: number | null;
  /** Назва відео — для «поруч із якими відео». */
  title?: string | null;
};

/** Вік і стать: Google віддає лише частку глядачів, 0…1. */
export type DemographicRow = { age: string; gender: string; share: number };

/** Порядок вікових груп — від молодших, а не за розміром: вік — шкала, не перелік. */
const AGE_ORDER = ["age13-17", "age18-24", "age25-34", "age35-44", "age45-54", "age55-64", "age65-"];

function parts(rows: DemographicRow[], pick: (row: DemographicRow) => string): Map<string, number> {
  const out = new Map<string, number>();
  for (const row of rows) out.set(pick(row), (out.get(pick(row)) ?? 0) + row.share);
  return out;
}

/** Розклади, які вже забрано. Чого немає — того немає: `undefined`, а не порожній список. */
export type TrafficSlices = {
  sources?: SliceRow[];
  search?: SliceRow[];
  external?: SliceRow[];
  suggested?: SliceRow[];
};

const youtubeVideo = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;

const youtubeSearch = (q: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

const site = (key: string) => (/^https?:\/\//.test(key) ? key : `https://${key}`);

export type AudienceSlices = {
  countries?: SliceRow[];
  demographics?: DemographicRow[];
  devices?: SliceRow[];
  subscribed?: SliceRow[];
};

export class AnalyticsSlices {
  /** Рядки з частками, від більшого. */
  static sharesOf(
    rows: SliceRow[],
    label: (row: SliceRow) => string,
    link: (row: SliceRow) => string | null = () => null,
    total?: number,
  ): AnalyticsShare[] {
    const sum = total && total > 0 ? total : rows.reduce((s, r) => s + r.views, 0);
    return [...rows]
      .sort((a, b) => b.views - a.views || b.minutes - a.minutes)
      .map((row) => ({
        key: row.key,
        label: label(row),
        views: row.views,
        minutes: row.minutes,
        share: sum > 0 ? row.views / sum : 0,
        ...(row.avgViewPct !== undefined ? { avgViewPct: row.avgViewPct } : {}),
        url: link(row),
      }));
  }

  static agesOf(rows: DemographicRow[]): AnalyticsPart[] {
    const byAge = parts(rows, (r) => r.age);
    return [...byAge.entries()]
      .sort(([a], [b]) => AGE_ORDER.indexOf(a) - AGE_ORDER.indexOf(b))
      .map(([key, share]) => ({ key, label: AnalyticsLabels.age(key), share }));
  }

  static gendersOf(rows: DemographicRow[]): AnalyticsPart[] {
    const byGender = parts(rows, (r) => r.gender);
    return [...byGender.entries()]
      .sort(([, a], [, b]) => b - a)
      .map(([key, share]) => ({ key, label: AnalyticsLabels.gender(key), share }));
  }

  /** Джерела трафіку разом із деталями — або `null`, якщо не забрано нічого. */
  static trafficOf(slices: TrafficSlices): AnalyticsTraffic | null {
    if (!slices.sources && !slices.search && !slices.external && !slices.suggested) return null;

    const sources = slices.sources ?? [];
    const totalOf = (key: string) => sources.find((s) => s.key === key)?.views;

    return {
      sources: AnalyticsSlices.sharesOf(sources, (r) => AnalyticsLabels.traffic(r.key)),
      search: AnalyticsSlices.sharesOf(slices.search ?? [], (r) => r.key, (r) => youtubeSearch(r.key), totalOf("YT_SEARCH")),
      external: AnalyticsSlices.sharesOf(slices.external ?? [], (r) => r.key, (r) => site(r.key), totalOf("EXT_URL")),
      suggested: AnalyticsSlices.sharesOf(
        slices.suggested ?? [],
        (r) => r.title || r.key,
        (r) => youtubeVideo(r.key),
        totalOf("RELATED_VIDEO"),
      ),
    };
  }

  static audienceOf(slices: AudienceSlices): AnalyticsAudience | null {
    if (!slices.countries && !slices.demographics && !slices.devices && !slices.subscribed) return null;

    return {
      countries: AnalyticsSlices.sharesOf(slices.countries ?? [], (r) => AnalyticsLabels.country(r.key)),
      ages: AnalyticsSlices.agesOf(slices.demographics ?? []),
      genders: AnalyticsSlices.gendersOf(slices.demographics ?? []),
      devices: AnalyticsSlices.sharesOf(slices.devices ?? [], (r) => AnalyticsLabels.device(r.key)),
      subscribed: AnalyticsSlices.sharesOf(slices.subscribed ?? [], (r) => AnalyticsLabels.subscribed(r.key)),
    };
  }
}
