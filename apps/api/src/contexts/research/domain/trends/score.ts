import type { Channel, Video } from "./types";

/**
 * Що вважати трендом.
 *
 * Тут увесь зміст функції, і він в одному реченні: тренд — це не «багато
 * переглядів», а «незвично багато ДЛЯ ЦЬОГО каналу». Мільйон у мільйонника —
 * вівторок; п'ятдесят тисяч у каналу з медіаною п'ять — те, за чим варто
 * сходити. Без цього поділу дошка показувала б не теми, а розмір аудиторії, і
 * вгорі назавжди стояли б ті самі три канали.
 *
 * Жодної моделі тут немає й не потрібно: усе рахується з чисел, які YouTube і
 * так віддає. Модель, якщо її ввімкнути, читає вже готовий цей результат.
 */

/** Медіана, а не середнє: один вибух на десять відео зсуває середнє вдвічі. */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Менша вибірка не описує канал: у трьох відео медіана — це просто середнє з трьох. */
const MIN_SAMPLE = 5;

/**
 * База каналу — медіана переглядів його ДОЗРІЛИХ відео.
 *
 * Дозрілих, а не всіх, і це головна тонкість усього підрахунку. Вчорашнє відео
 * має мало переглядів не тому, що погане, а тому що вчорашнє. Порахувати
 * медіану разом із ним означає занизити базу рівно на ту величину, на яку
 * свіжина ще не набрала, — і оголосити вибухом кожне друге відео каналу.
 */
export function channelBase(
  // Лише вік і перегляди: «прибране з дошки» в кожного нашого каналу своє, а
  // медіана чужого каналу — одна на всіх.
  videos: Pick<Video, "publishedAt" | "views">[],
  now: number,
  matureDays: number,
): { median: number | null; sample: number } {
  const border = now - matureDays * 86_400_000;
  const mature = videos.filter((v) => v.publishedAt <= border).map((v) => v.views);

  if (mature.length < MIN_SAMPLE) return { median: null, sample: mature.length };
  return { median: Math.round(median(mature)!), sample: mature.length };
}

/**
 * Період напіврозпаду уваги.
 *
 * Через тиждень тема ще жива, через два — це вже здогад про минулий місяць.
 * Число не з дослідження, а з призначення: воно вирішує лише те, чи стоїть
 * позавчорашній вибух вище за сьогоднішнє зростання.
 */
const HALF_LIFE_DAYS = 7;

export type ScoredVideo = {
  id: string;
  url: string;
  title: string;
  thumb: string | null;
  channelId: string;
  channelTitle: string;
  channelUrl: string;
  publishedAt: number;
  ageHours: number;
  durationSec: number;
  isShort: boolean;
  views: number;
  likes: number | null;
  comments: number | null;
  hidden: boolean;
  /** Скільки медіан каналу набрало відео. `null` — бази для порівняння ще немає. */
  outlier: number | null;
  /** Переглядів на годину за все життя відео. */
  vph: number;
  /** Переглядів на годину між двома останніми обходами. `null` — обхід був один. */
  growth: number | null;
  /**
   * Чи набирає воно зараз швидше, ніж у середньому за життя.
   *
   * Понад одиницю — тема розганяється просто зараз; менше — вибух уже минув.
   * Це єдине число, якого не дістати одним запитом: воно з різниці обходів.
   */
  rising: number | null;
  /** Лайків на перегляд — груба міра того, чи зайшло, а не просто відкрилось. */
  engagement: number | null;
  /** Чим сортуємо: незвичайність із поправкою на вік. */
  heat: number;
};

export type ScoreOptions = {
  now: number;
  shortMaxSec: number;
};

export function scoreVideo(
  video: Video,
  channel: Channel,
  opts: ScoreOptions,
): ScoredVideo {
  const ageHours = Math.max(1, (opts.now - video.publishedAt) / 3_600_000);
  const outlier = channel.median ? video.views / channel.median : null;

  const vph = video.views / ageHours;

  const gapHours =
    video.prevSeen && video.seenAt > video.prevSeen
      ? (video.seenAt - video.prevSeen) / 3_600_000
      : null;
  const growth =
    gapHours && video.prevViews !== null
      ? Math.max(0, video.views - video.prevViews) / gapHours
      : null;

  const decay = 0.5 ** (ageHours / 24 / HALF_LIFE_DAYS);

  return {
    id: video.id,
    url: `https://www.youtube.com/watch?v=${video.id}`,
    title: video.title,
    thumb: video.thumb,
    channelId: channel.id,
    channelTitle: channel.title,
    channelUrl: `https://www.youtube.com/channel/${channel.id}`,
    publishedAt: video.publishedAt,
    ageHours,
    durationSec: video.durationSec,
    // Нуль означає «довжини не знаємо», і зараховувати таке в шортси не можна.
    isShort: video.durationSec > 0 && video.durationSec <= opts.shortMaxSec,
    views: video.views,
    likes: video.likes,
    comments: video.comments,
    hidden: video.hidden === 1,
    outlier,
    vph,
    growth,
    rising: growth !== null && vph > 0 ? growth / vph : null,
    engagement: video.views > 0 && video.likes !== null ? video.likes / video.views : null,
    heat: (outlier ?? 0) * decay,
  };
}

export type SortKey = "heat" | "growth" | "views" | "fresh";

/**
 * Порядок на дошці.
 *
 * Типово — `heat`, тобто «незвично для каналу й ще не охололо». Решта потрібні
 * не для краси: `growth` відповідає на інше питання — що розганяється просто
 * зараз, навіть якщо загалом набрало мало, — і саме воно ловить тему на
 * другий день, а не на десятий.
 */
export function sortScored(videos: ScoredVideo[], key: SortKey): ScoredVideo[] {
  const by: Record<SortKey, (v: ScoredVideo) => number> = {
    heat: (v) => v.heat,
    growth: (v) => v.growth ?? -1,
    views: (v) => v.views,
    fresh: (v) => v.publishedAt,
  };
  const value = by[key];
  return [...videos].sort((a, b) => value(b) - value(a));
}
