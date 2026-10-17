import { TrendScoring, type SortDir } from "../trends/score";
import type { Source, Story } from "./types";

/** Наскільки це помітно — і чи це ще розганяється. */

/** Через стільки годин увага до новини падає вдвічі. */
const HALF_LIFE_HOURS = 36;

/** Молодші за це в медіану не йдуть: вони ще не набрали свого. */
const MATURE_HOURS = 12;

/** Менша вибірка нічого не описує. */
const MIN_SAMPLE = 8;

const DAY_MS = 86_400_000;

/** Джерела, де бал росте все життя матеріалу. */
const ACCRUING: ReadonlySet<string> = new Set(["github"]);

type Measured = Pick<Story, "publishedAt" | "seenAt" | "score">;

/**
 * Увага, з якою порівнюємо: бал як є — або, де бал росте все життя, темп:
 * балів за добу життя на момент заміру.
 */
function attention(story: Measured, kind: string): number | null {
  if (story.score === null) return null;
  if (!StoryScoring.accrues(kind)) return story.score;
  return story.score / Math.max(1, (story.seenAt - story.publishedAt) / DAY_MS);
}

export type ScoredStory = {
  id: string;
  sourceId: string;
  sourceTitle: string;
  /** Вид джерела — щоб назвати бал своїм словом: у GitHub це зірки. */
  sourceKind: string;
  title: string;
  url: string;
  discussion: string | null;
  author: string | null;
  publishedAt: number;
  ageHours: number;
  /** Коли ми побачили це вперше — з цього й рахується наше випередження. */
  firstSeen: number;
  score: number | null;
  comments: number | null;
  hidden: boolean;
  /** У скільки разів помітніше за типове для свого джерела. `null` — бази немає. */
  outlier: number | null;
  /** Балів за годину між двома останніми обходами. `null` — обхід був один. */
  growth: number | null;
  /** Понад одиницю — розганяється просто зараз. */
  rising: number | null;
  /** Чим сортуємо: помітність із поправкою на вік. */
  heat: number;
};

const STORY_SORTS = [
  "heat",
  "outlier",
  "growth",
  "score",
  "comments",
  "fresh",
  "source",
  "fit",
] as const;

export type StorySort = (typeof STORY_SORTS)[number];

/** Один щабель порядку. Без напряму — природний для ключа. */
export type StoryOrder = { key: StorySort; dir?: SortDir };

/** Оцінка під канал — з бази, а не з самої новини: у кожного каналу своя. */
export type FitScores = ReadonlyMap<string, number>;

/** Природний напрям: числа — більші спершу, джерела — за абеткою. */
const STORY_DIR: Record<StorySort, SortDir> = {
  heat: "desc",
  outlier: "desc",
  growth: "desc",
  score: "desc",
  comments: "desc",
  fresh: "desc",
  source: "asc",
  fit: "desc",
};

/** Число, за яким шикуємо. `null` — його немає: у звичайного RSS немає ні балів, ні коментарів. */
const measure: Record<Exclude<StorySort, "source" | "fit">, (s: ScoredStory) => number | null> = {
  heat: (s) => s.heat,
  outlier: (s) => s.outlier,
  growth: (s) => s.growth,
  score: (s) => s.score,
  comments: (s) => s.comments,
  fresh: (s) => s.publishedAt,
};

export class StoryScoring {
  static accrues(kind: string): boolean {
    return ACCRUING.has(kind);
  }

  /** Типовий бал джерела — з матеріалів, які вже дозріли. */
  static sourceBase(
    stories: Measured[],
    now: number,
    kind: string,
  ): { median: number | null; sample: number } {
    const border = now - MATURE_HOURS * 3_600_000;
    const latest = StoryScoring.accrues(kind)
      ? stories.reduce((last, s) => Math.max(last, s.seenAt), -Infinity)
      : -Infinity;
    const mature = stories
      .filter((s) => s.publishedAt <= border && s.seenAt >= latest)
      .map((s) => attention(s, kind))
      .filter((value): value is number => value !== null);

    if (mature.length < MIN_SAMPLE) return { median: null, sample: mature.length };
    return { median: Math.max(1, Math.round(TrendScoring.median(mature)!)), sample: mature.length };
  }

  static score(
    story: Story,
    source: Source,
    now: number,
  ): ScoredStory {
    const ageHours = Math.max(0.5, (now - story.publishedAt) / 3_600_000);
    const decay = 0.5 ** (ageHours / HALF_LIFE_HOURS);

    const measured = attention(story, source.kind);
    const outlier = source.median && measured !== null ? measured / source.median : null;

    const gapHours =
      story.prevSeen && story.seenAt > story.prevSeen
        ? (story.seenAt - story.prevSeen) / 3_600_000
        : null;

    const growth =
      gapHours && story.prevScore !== null && story.score !== null
        ? Math.max(0, story.score - story.prevScore) / gapHours
        : null;

    const perHour = story.score === null ? null : story.score / ageHours;

    return {
      id: story.id,
      sourceId: story.sourceId,
      sourceTitle: source.title,
      sourceKind: source.kind,
      title: story.title,
      url: story.url,
      discussion: story.discussion,
      author: story.author,
      publishedAt: story.publishedAt,
      ageHours,
      firstSeen: story.firstSeen,
      score: story.score,
      comments: story.comments,
      hidden: story.hidden === 1,
      outlier,
      growth,
      rising: growth !== null && perHour && perHour > 0 ? growth / perHour : null,
      /* Стрічка без оцінки не мовчить, а важить рівно одиницю. */
      heat: (outlier ?? 1) * decay,
    };
  }

  static readonly STORY_SORTS = STORY_SORTS;

  static isStorySort(value: unknown): value is StorySort {
    return typeof value === "string" && (STORY_SORTS as readonly string[]).includes(value);
  }

  static readonly STORY_DIR = STORY_DIR;

  /** Порядок стрічки одним ключем. */
  static sort<T extends ScoredStory>(stories: T[], key: StorySort, dir?: SortDir, fits?: FitScores): T[] {
    return StoryScoring.order(stories, [{ key, dir }], fits);
  }

  /**
   * Порядок стрічки ланцюжком: перший щабель головний, кожен наступний
   * розставляє лише тих, хто в попередніх зрівнявся. Неперервні числа
   * зрівнюються рідко, тож щаблі після них майже нічого не міняють; сенс
   * ланцюжка — після дискретних: джерела чи оцінки.
   *
   * Наприкінці завжди помітність і свіжість: порядок не має залежати від того,
   * як новини лежали в базі.
   */
  static order<T extends ScoredStory>(stories: T[], chain: StoryOrder[], fits: FitScores = new Map()): T[] {
    const steps: StoryOrder[] = chain.length > 0 ? [...chain] : [{ key: "heat" }];
    // «За джерелом» без уточнення — у групі найбільший множник спершу.
    if (steps.at(-1)!.key === "source") steps.push({ key: "outlier" });

    const compare = steps.map((step) => StoryScoring.comparator(step.key, step.dir ?? STORY_DIR[step.key], fits));
    const tie = (a: ScoredStory, b: ScoredStory) => b.heat - a.heat || b.publishedAt - a.publishedAt;
    return [...stories].sort((a, b) => {
      for (const by of compare) {
        const result = by(a, b);
        if (result !== 0) return result;
      }
      return tie(a, b);
    });
  }

  /**
   * Ланцюжок з рядка запиту: `sort=fit,heat&dir=desc,asc`. Напрями — за
   * місцем; бракує чи чужий — природний. Повтор ключа не рахується.
   */
  static parseOrder(sort: string | null, dir: string | null): StoryOrder[] {
    const dirs = (dir ?? "").split(",");
    const chain: StoryOrder[] = [];
    (sort ?? "").split(",").forEach((raw, i) => {
      const key = raw.trim();
      if (!StoryScoring.isStorySort(key) || chain.some((step) => step.key === key)) return;
      const way = dirs[i]?.trim();
      chain.push({ key, dir: way === "asc" || way === "desc" ? way : undefined });
    });
    return chain;
  }

  /** Без значення — у кінці, хоч би куди дивився напрям: у звичайного RSS балів немає взагалі. */
  private static comparator(key: StorySort, dir: SortDir, fits: FitScores) {
    const sign = dir === "asc" ? 1 : -1;
    if (key === "source") {
      return (a: ScoredStory, b: ScoredStory) =>
        sign * a.sourceTitle.localeCompare(b.sourceTitle, "uk", { sensitivity: "base" }) ||
        a.sourceId.localeCompare(b.sourceId);
    }

    const value = key === "fit" ? (s: ScoredStory) => fits.get(s.id) ?? null : measure[key];
    return (a: ScoredStory, b: ScoredStory) => {
      const x = value(a);
      const y = value(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
      return sign * (x - y);
    };
  }
}
