import { median } from "../trends/score";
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

/**
 * Типовий бал джерела — з матеріалів, які вже дозріли.
 *
 * Свіжі сюди не входять із тієї ж причини, що й свіжі відео в медіану каналу:
 * година життя — не привід вважати матеріал слабким.
 */
export function sourceBase(
  stories: Pick<Story, "publishedAt" | "score">[],
  now: number,
): { median: number | null; sample: number } {
  const border = now - MATURE_HOURS * 3_600_000;
  const mature = stories
    .filter((s) => s.publishedAt <= border && s.score !== null)
    .map((s) => s.score!);

  if (mature.length < MIN_SAMPLE) return { median: null, sample: mature.length };
  return { median: Math.max(1, Math.round(median(mature)!)), sample: mature.length };
}

export type ScoredStory = {
  id: string;
  sourceId: string;
  sourceTitle: string;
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

  const outlier =
    source.median && story.score !== null ? story.score / source.median : null;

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

export type StorySort = "heat" | "growth" | "fresh";

// Узагальнений навмисно: сортує й самі оцінені новини, і те, до чого дошка
// дописала покриття, — а це різні типи з тими самими полями сортування.
export function sortStories<T extends ScoredStory>(stories: T[], key: StorySort): T[] {
  const by: Record<StorySort, (s: ScoredStory) => number> = {
    heat: (s) => s.heat,
    growth: (s) => s.growth ?? -1,
    fresh: (s) => s.publishedAt,
  };
  const value = by[key];
  return [...stories].sort((a, b) => value(b) - value(a));
}
