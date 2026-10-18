import { TrendScoring } from "../trends/score";

/**
 * Наскільки пост зайшов — порівняно з типовим постом тієї самої людини.
 *
 * Та сама думка, що й множник новини чи відео: не «багато лайків», а
 * «незвично багато для того, хто це написав». У Karpathy сорок тисяч — звичайний
 * день, у Jeff Dean — подія. Мірило — медіана кожного числа з його ж постів.
 */

/** Молодші за це в типове не йдуть: пост на X набирає своє за першу добу. */
const MATURE_HOURS = 24;

/**
 * Менша вибірка нічого не описує. Нижче, ніж у новин (вісім): профіль віддає
 * п'ять постів за раз, і з першого ж читання їх рівно стільки.
 */
const MIN_SAMPLE = 4;

export const POST_METRICS = ["likes", "views", "replies"] as const;

export type PostMetric = (typeof POST_METRICS)[number];

export type MetricValues = Record<PostMetric, number | null>;

type Measured = MetricValues & { publishedAt: number; pinned: boolean };

export const PEOPLE_SORTS = ["fresh", "outlier", "likes", "views", "replies", "length", "person"] as const;

export type PeopleSortKey = (typeof PEOPLE_SORTS)[number];

export type SortDirection = "asc" | "desc";

/** Природний напрям: числа й свіжість — більші спершу, ім'я — за абеткою. */
const SORT_DIR: Record<PeopleSortKey, SortDirection> = {
  fresh: "desc",
  outlier: "desc",
  likes: "desc",
  views: "desc",
  replies: "desc",
  length: "desc",
  person: "asc",
};

/** Що треба знати про пост, щоб поставити його в порядок. */
export type Sortable = MetricValues & { publishedAt: number; name: string; text: string; outlier: MetricValues };

export type PersonBase = {
  /** Типове значення кожного числа. `null` — дозрілих постів замало. */
  median: MetricValues | null;
  sample: number;
};

export class PostScoring {
  /**
   * Типовий пост людини. Закріплений не рахується: його вибрали саме тому,
   * що зайшов, і він тягнув би типове вгору.
   */
  static base(posts: Measured[], now: number): PersonBase {
    const border = now - MATURE_HOURS * 3_600_000;
    const mature = posts.filter((p) => !p.pinned && p.publishedAt <= border);
    if (mature.length < MIN_SAMPLE) return { median: null, sample: mature.length };

    const of = (metric: PostMetric): number | null => {
      const values = mature.map((p) => p[metric]).filter((v): v is number => v !== null);
      return values.length < MIN_SAMPLE ? null : Math.max(1, Math.round(TrendScoring.median(values)!));
    };
    return { median: { likes: of("likes"), views: of("views"), replies: of("replies") }, sample: mature.length };
  }

  static isSort(value: unknown): value is PeopleSortKey {
    return typeof value === "string" && (PEOPLE_SORTS as readonly string[]).includes(value);
  }

  /**
   * Порядок стрічки одним ключем; без напряму — природний. Без числа — у
   * кінці, хоч би куди дивився напрям (у нової людини множника ще немає).
   * Рівних розставляє свіжість.
   */
  static sort<T extends Sortable>(posts: T[], key: PeopleSortKey, dir: SortDirection = SORT_DIR[key]): T[] {
    const sign = dir === "asc" ? 1 : -1;
    const fresh = (a: T, b: T) => b.publishedAt - a.publishedAt;
    if (key === "person") {
      return [...posts].sort((a, b) => sign * a.name.localeCompare(b.name, "uk", { sensitivity: "base" }) || fresh(a, b));
    }
    const value = (p: T): number | null =>
      key === "fresh"
        ? p.publishedAt
        : key === "outlier"
          ? p.outlier.likes
          : key === "length"
            ? PostScoring.chars(p.text)
            : p[key];
    return [...posts].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      if (x === null || y === null) return x === y ? fresh(a, b) : x === null ? 1 : -1;
      return sign * (x - y) || fresh(a, b);
    });
  }

  /** Знаків у пості — кодовими точками, як рахує й X: емодзі — один знак, а не два. */
  static chars(text: string): number {
    return Array.from(text).length;
  }

  /** У скільки разів більше за типове — по кожному числу. `null` — немає числа чи мірила. */
  static outlier(post: MetricValues, median: MetricValues | null): MetricValues {
    const times = (metric: PostMetric): number | null => {
      const value = post[metric];
      const base = median?.[metric] ?? null;
      return value === null || base === null ? null : value / base;
    };
    return { likes: times("likes"), views: times("views"), replies: times("replies") };
  }
}
