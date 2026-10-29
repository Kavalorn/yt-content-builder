import type {
  AnalyticsBucket,
  AnalyticsPeriod,
  AnalyticsPoint,
  AnalyticsRange,
  AnalyticsTotals,
} from "@/shared/api";
import { fmt } from "@/shared/lib";

/**
 * Показники сторінки — один раз, для плиток і для графіка.
 *
 * Плитка й крива показують те саме число з двох боків: підсумок і як він
 * складався по днях. Якщо описати їх окремо, одного дня плитка рахуватиме
 * середній перегляд зваженим, а крива — ні, і вони розійдуться.
 */

export type MetricKey = "views" | "watch" | "duration" | "subs" | "impressions" | "ctr" | "revenue" | "rpm";

export type Metric = {
  key: MetricKey;
  label: string;
  /** Що це і звідки — на наведення. */
  hint: string;
  total: (t: AnalyticsTotals) => number | null;
  point: (p: AnalyticsPoint) => number | null;
  format: (v: number) => string;
  /** Для осі — коротше: «12 тис.» замість «12 408». */
  axis: (v: number) => string;
  /**
   * Як рахувати зміну до попереднього проміжку: частки — у пунктах (CTR 4 % →
   * 5 % — це «+1 п.п.», а не «+25 %»), підписники — порівнянням із тим, скільки
   * прийшло тоді, решта — у відсотках.
   */
  delta: "ratio" | "points" | "versus";
  /** Ряд — накопиченням від початку проміжку: так видно, скільки назбиралось. */
  cumulative?: boolean;
  /** Число є лише там, де є звіт про покази. */
  reach?: boolean;
  /** Число є лише там, де є звіт про дохід: канал без монетизації цих плиток не бачить. */
  money?: boolean;
};

const minutesAxis = (m: number) => (m >= 60 ? `${fmt.count(Math.round(m / 60))} год` : `${Math.round(m)} хв`);

export const METRICS: Metric[] = [
  {
    key: "views",
    label: "Перегляди",
    hint: "скільки разів відео каналу дивились",
    total: (t) => t.views,
    point: (p) => p.views,
    format: fmt.whole,
    axis: fmt.count,
    delta: "ratio",
  },
  {
    key: "watch",
    label: "Час перегляду",
    hint: "скільки загалом дивились — години, а не запуски",
    total: (t) => t.minutes,
    point: (p) => p.minutes,
    format: fmt.watch,
    axis: minutesAxis,
    delta: "ratio",
  },
  {
    key: "duration",
    label: "Середній перегляд",
    hint: "скільки в середньому дивляться один запуск",
    total: (t) => t.avgViewSec,
    point: (p) => p.avgViewSec,
    format: fmt.clock,
    axis: fmt.clock,
    delta: "ratio",
  },
  {
    key: "subs",
    label: "Підписники",
    hint: "прийшло мінус пішло",
    total: (t) => t.subsGained - t.subsLost,
    point: (p) => p.subsGained - p.subsLost,
    format: fmt.delta,
    axis: fmt.delta,
    delta: "versus",
    cumulative: true,
  },
  {
    key: "impressions",
    label: "Покази",
    hint: "скільки разів мініатюру показали на YouTube",
    total: (t) => t.impressions,
    point: (p) => p.impressions,
    format: fmt.whole,
    axis: fmt.count,
    delta: "ratio",
    reach: true,
  },
  {
    key: "ctr",
    label: "CTR",
    hint: "яка частка показів мініатюри закінчилась переглядом",
    total: (t) => t.ctr,
    point: (p) => p.ctr,
    format: fmt.percent,
    axis: fmt.percent,
    delta: "points",
    reach: true,
  },
  {
    key: "revenue",
    label: "Дохід",
    hint: "орієнтовний дохід каналу після частки YouTube, у доларах — уточнюється до кінця наступного місяця",
    total: (t) => t.revenue,
    point: (p) => p.revenue,
    format: fmt.dollars,
    axis: fmt.dollars,
    delta: "ratio",
    money: true,
  },
  {
    key: "rpm",
    label: "RPM",
    hint: "дохід на тисячу переглядів — усіх, а не лише з рекламою",
    total: (t) => t.rpm,
    point: (p) => (p.revenue !== null && p.views > 0 ? (p.revenue / p.views) * 1000 : null),
    format: fmt.dollars,
    axis: fmt.dollars,
    delta: "ratio",
    money: true,
  },
];

export const metricOf = (key: MetricKey): Metric => METRICS.find((m) => m.key === key)!;

/** Показники, які є що показати: без звітів про дохід грошових плиток немає зовсім. */
export const metricsFor = (totals: AnalyticsTotals | null): Metric[] =>
  totals?.revenue != null ? METRICS : METRICS.filter((m) => !m.money);

/**
 * Рядок під грошовою плиткою: з чого склався дохід і скільки платить сама
 * реклама. Спільний для каналу й відео — числа ті самі, лише проміжок інший.
 */
export function moneyNote(key: MetricKey, totals: AnalyticsTotals): string | undefined {
  if (key === "revenue" && totals.adRevenue !== null) {
    const premium = totals.premiumRevenue ? ` · Premium ${fmt.dollars(totals.premiumRevenue)}` : "";
    return `реклама ${fmt.dollars(totals.adRevenue)}${premium}`;
  }
  if (key === "rpm" && totals.playbackCpm !== null) return `CPM ${fmt.dollars(totals.playbackCpm)}`;
  return undefined;
}

/** Ряд показника по днях — накопиченням, якщо показник такий. */
export function seriesValues(metric: Metric, points: AnalyticsPoint[]): (number | null)[] {
  const values = points.map(metric.point);
  if (!metric.cumulative) return values;
  let sum = 0;
  return values.map((v) => (v === null ? null : (sum += v)));
}

export type Delta = { text: string; tone: "up" | "down" | "flat" };

/**
 * Зміна до попереднього проміжку. `null` — порівнювати чесно нема з чим.
 *
 * Покази рівняються лише тоді, коли звіт покриває обидва проміжки цілком:
 * тиждень показів проти трьох днів дав би «+130 %», якого не було.
 */
export function deltaOf(
  metric: Metric,
  range: AnalyticsRange | null,
  now: AnalyticsTotals | null,
  before: AnalyticsTotals | null,
): Delta | null {
  if (!range?.prev || !now || !before) return null;
  if (metric.reach && (now.reachDays < range.days || before.reachDays < range.days)) return null;
  if (metric.money && (now.revenueDays < range.days || before.revenueDays < range.days)) return null;

  const a = metric.total(now);
  const b = metric.total(before);
  if (a === null || b === null) return null;

  const tone = a > b ? "up" : a < b ? "down" : "flat";
  if (metric.delta === "points") return { text: fmt.points(a - b), tone };
  if (metric.delta === "versus") return { text: `тоді ${fmt.delta(b)}`, tone };
  if (b === 0) return null;
  return { text: fmt.change((a - b) / b), tone: Math.round(((a - b) / b) * 100) === 0 ? "flat" : tone };
}

export const PERIODS: { value: AnalyticsPeriod; label: string }[] = [
  { value: "7", label: "7 днів" },
  { value: "28", label: "28 днів" },
  { value: "90", label: "90 днів" },
  { value: "365", label: "Рік" },
  { value: "all", label: "Увесь час" },
];

/** «до попередніх 28 днів» — з чим саме порівняно. */
export function prevName(range: AnalyticsRange): string {
  if (range.period === "365") return "до попереднього року";
  return `до попередніх ${range.days} днів`;
}

/** «попередні 28 днів» — підпис сірої кривої. */
export function prevLabel(range: AnalyticsRange): string {
  if (range.period === "365") return "попередній рік";
  return `попередні ${range.days} днів`;
}

/** Проміжок словами: «12 серп. – 8 вер.». */
export const rangeName = (range: AnalyticsRange): string =>
  `${fmt.dayLabel(range.from, range.from.slice(0, 4) !== range.to.slice(0, 4))} – ${fmt.dayLabel(range.to, true)}`;

/** Підпис точки ряду: день чи місяць — залежно від кроку. */
export const pointLabel = (day: string, bucket: AnalyticsBucket, withYear = false): string =>
  bucket === "month" ? fmt.monthLabel(day) : fmt.dayLabel(day, withYear);

/** Мітка дня в ряді з кроком: місяць — його перше число. */
export const pointOf = (day: string, bucket: AnalyticsBucket): string =>
  bucket === "month" ? `${day.slice(0, 7)}-01` : day;
