import type { AnalyticsAudience, AnalyticsPart, AnalyticsShare, AnalyticsTraffic } from "@ycb/contracts";
import {
  ageLabel,
  countryLabel,
  deviceLabel,
  genderLabel,
  subscribedLabel,
  trafficLabel,
} from "./labels";

/**
 * Розклади: з чого складаються перегляди.
 *
 * Google віддає їх рядками «ключ — перегляди — хвилини», і з цих рядків
 * сторінці потрібно одне й те саме: назва людською мовою, частка й порядок від
 * більшого. Робиться це тут, щоб «частка» в розкладі каналу й у розкладі відео
 * означала одне.
 */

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

/**
 * Рядки з частками, від більшого.
 *
 * `total` — від чого рахувати частку. Для пошукових запитів це не сума
 * запитів у списку, а всі перегляди з пошуку: Google віддає лише двадцять п'ять
 * найбільших, і частка від їхньої суми вийшла б більшою, ніж є насправді.
 */
export function sharesOf(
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

/** Порядок вікових груп — від молодших, а не за розміром: вік — шкала, не перелік. */
const AGE_ORDER = ["age13-17", "age18-24", "age25-34", "age35-44", "age45-54", "age55-64", "age65-"];

function parts(rows: DemographicRow[], pick: (row: DemographicRow) => string): Map<string, number> {
  const out = new Map<string, number>();
  for (const row of rows) out.set(pick(row), (out.get(pick(row)) ?? 0) + row.share);
  return out;
}

export function agesOf(rows: DemographicRow[]): AnalyticsPart[] {
  const byAge = parts(rows, (r) => r.age);
  return [...byAge.entries()]
    .sort(([a], [b]) => AGE_ORDER.indexOf(a) - AGE_ORDER.indexOf(b))
    .map(([key, share]) => ({ key, label: ageLabel(key), share }));
}

export function gendersOf(rows: DemographicRow[]): AnalyticsPart[] {
  const byGender = parts(rows, (r) => r.gender);
  return [...byGender.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([key, share]) => ({ key, label: genderLabel(key), share }));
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

/** Джерела трафіку разом із деталями — або `null`, якщо не забрано нічого. */
export function trafficOf(slices: TrafficSlices): AnalyticsTraffic | null {
  if (!slices.sources && !slices.search && !slices.external && !slices.suggested) return null;

  const sources = slices.sources ?? [];
  const totalOf = (key: string) => sources.find((s) => s.key === key)?.views;

  return {
    sources: sharesOf(sources, (r) => trafficLabel(r.key)),
    search: sharesOf(slices.search ?? [], (r) => r.key, (r) => youtubeSearch(r.key), totalOf("YT_SEARCH")),
    external: sharesOf(slices.external ?? [], (r) => r.key, (r) => site(r.key), totalOf("EXT_URL")),
    suggested: sharesOf(
      slices.suggested ?? [],
      (r) => r.title || r.key,
      (r) => youtubeVideo(r.key),
      totalOf("RELATED_VIDEO"),
    ),
  };
}

export type AudienceSlices = {
  countries?: SliceRow[];
  demographics?: DemographicRow[];
  devices?: SliceRow[];
  subscribed?: SliceRow[];
};

export function audienceOf(slices: AudienceSlices): AnalyticsAudience | null {
  if (!slices.countries && !slices.demographics && !slices.devices && !slices.subscribed) return null;

  return {
    countries: sharesOf(slices.countries ?? [], (r) => countryLabel(r.key)),
    ages: agesOf(slices.demographics ?? []),
    genders: gendersOf(slices.demographics ?? []),
    devices: sharesOf(slices.devices ?? [], (r) => deviceLabel(r.key)),
    subscribed: sharesOf(slices.subscribed ?? [], (r) => subscribedLabel(r.key)),
  };
}
