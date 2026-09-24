import { median, type SortDir } from "../trends/score";
import type { Source, Story } from "./types";

/**
 * Наскільки це помітно — і чи це ще розганяється.
 *
 * Та сама думка, що й у відео, тільки замість каналів джерела: тисяча балів на
 * Hacker News і сто двадцять на Lobsters означають одне й те саме — «незвично
 * багато для цього місця». Без нормування джерело з великою аудиторією назавжди
 * заступало б решту, і стрічка показувала б не події, а розмір спільноти.
 *
 * Друга відмінність від відео — час. Відео живе тижнями, новина — годинами:
 * до вечора вона зникає з головної сторінки, а через дві доби про неї вже
 * пізно знімати. Тому й напіврозпад тут не тиждень, а півтори доби.
 */

/** Через стільки годин увага до новини падає вдвічі. */
const HALF_LIFE_HOURS = 36;

/** Молодші за це в медіану не йдуть: вони ще не набрали свого. */
const MATURE_HOURS = 12;

/** Менша вибірка нічого не описує. */
const MIN_SAMPLE = 8;

const DAY_MS = 86_400_000;

/**
 * Джерела, де бал росте все життя матеріалу.
 *
 * Бали Hacker News і Lobsters набираються, поки новина на головній, — за добу, —
 * і далі стоять: їх можна порівнювати як є. Зірки GitHub ідуть тижнями, і
 * тижневий репозиторій із трьома тисячами зірок не помітніший за вчорашній із
 * шістьмастами — навпаки. Тож там порівнюється не сума, а темп.
 */
const ACCRUING: ReadonlySet<string> = new Set(["github"]);

export const accrues = (kind: string): boolean => ACCRUING.has(kind);

type Measured = Pick<Story, "publishedAt" | "seenAt" | "score">;

/**
 * Увага, з якою порівнюємо: бал як є — або, де бал росте все життя, темп:
 * балів за добу життя на момент заміру.
 *
 * Молодшим за добу темп рахується за повну добу. Інакше перші двадцять зірок за
 * годину обернулись би на п'ятсот «за добу» — таке число нічого не каже, а
 * вгору стрічки виносило б саме його.
 */
function attention(story: Measured, kind: string): number | null {
  if (story.score === null) return null;
  if (!accrues(kind)) return story.score;
  return story.score / Math.max(1, (story.seenAt - story.publishedAt) / DAY_MS);
}

/**
 * Типовий бал джерела — з матеріалів, які вже дозріли.
 *
 * Свіжі сюди не входять із тієї ж причини, що й свіжі відео в медіану каналу:
 * година життя — не привід вважати матеріал слабким.
 *
 * Де бал росте все життя, база — лише з останнього прочитання: зірки прибувають
 * і після того, як репозиторій випав із верхівки, і його давній замір
 * занижував би «типове». Для решти джерел бал уже не зміниться, і база — з
 * усього збереженого.
 */
export function sourceBase(
  stories: Measured[],
  now: number,
  kind: string,
): { median: number | null; sample: number } {
  const border = now - MATURE_HOURS * 3_600_000;
  const latest = accrues(kind)
    ? stories.reduce((last, s) => Math.max(last, s.seenAt), -Infinity)
    : -Infinity;
  const mature = stories
    .filter((s) => s.publishedAt <= border && s.seenAt >= latest)
    .map((s) => attention(s, kind))
    .filter((value): value is number => value !== null);

  if (mature.length < MIN_SAMPLE) return { median: null, sample: mature.length };
  return { median: Math.max(1, Math.round(median(mature)!)), sample: mature.length };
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

export function scoreStory(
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
    /*
     * Стрічка без оцінки не мовчить, а важить рівно одиницю.
     *
     * Techmeme не каже, скільки уваги зібрав матеріал, — тільки що він вийшов.
     * Прирівняти це до нуля означало б ніколи його не показувати, а вигадати
     * йому бал — збрехати. Одиниця з тим самим загасанням ставить такі
     * матеріали між «типовим» і «нічим»: свіже видно, старе тоне.
     */
    heat: (outlier ?? 1) * decay,
  };
}

export const STORY_SORTS = [
  "heat",
  "outlier",
  "growth",
  "score",
  "comments",
  "fresh",
  "source",
] as const;

export type StorySort = (typeof STORY_SORTS)[number];

export const isStorySort = (value: unknown): value is StorySort =>
  typeof value === "string" && (STORY_SORTS as readonly string[]).includes(value);

/** Природний напрям: числа — більші спершу, джерела — за абеткою. */
export const STORY_DIR: Record<StorySort, SortDir> = {
  heat: "desc",
  outlier: "desc",
  growth: "desc",
  score: "desc",
  comments: "desc",
  fresh: "desc",
  source: "asc",
};

/** Число, за яким шикуємо. `null` — його немає: у звичайного RSS немає ні балів, ні коментарів. */
const measure: Record<Exclude<StorySort, "source">, (s: ScoredStory) => number | null> = {
  heat: (s) => s.heat,
  outlier: (s) => s.outlier,
  growth: (s) => s.growth,
  score: (s) => s.score,
  comments: (s) => s.comments,
  fresh: (s) => s.publishedAt,
};

/**
 * Порядок стрічки.
 *
 * Та сама логіка, що й на дошці трендів: невідоме — в кінці, куди б не дивився
 * порядок, бо «джерело балів не дає» не означає ні «найменше», ні «найбільше».
 * За джерелом — групами: джерела за абеткою, усередині — за множником, щоб
 * порядок збігався з числом, яке видно поруч.
 *
 * Узагальнений навмисно: сортує й самі оцінені новини, і те, до чого дошка
 * дописала покриття, — а це різні типи з тими самими полями сортування.
 */
export function sortStories<T extends ScoredStory>(
  stories: T[],
  key: StorySort,
  dir: SortDir = STORY_DIR[key],
): T[] {
  const sign = dir === "asc" ? 1 : -1;
  const tie = (a: ScoredStory, b: ScoredStory) => b.heat - a.heat || b.publishedAt - a.publishedAt;

  if (key === "source") {
    const outlier = (s: ScoredStory) => s.outlier ?? -1;
    return [...stories].sort(
      (a, b) =>
        sign * a.sourceTitle.localeCompare(b.sourceTitle, "uk", { sensitivity: "base" }) ||
        a.sourceId.localeCompare(b.sourceId) ||
        outlier(b) - outlier(a) ||
        tie(a, b),
    );
  }

  const value = measure[key];
  return [...stories].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    if (x === null || y === null) {
      if (x === y) return tie(a, b);
      return x === null ? 1 : -1;
    }
    return sign * (x - y) || tie(a, b);
  });
}
