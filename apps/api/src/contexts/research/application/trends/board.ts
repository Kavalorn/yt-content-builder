import type { TrendSweepRow } from "@ycb/contracts";
import {
  affordableFor,
  channelSetup,
  lookupChannel,
  quotaOfChannel,
  type ChannelBrief,
} from "../../../publishing/public-api";
import { recall } from "./discover";
import { ideasEnabled } from "./ideas";
import { phrases, type Phrase } from "../../domain/trends/phrases";
import { scoreVideo, sortScored, type ScoredVideo, type SortKey } from "../../domain/trends/score";
import {
  addChannel,
  copyFollows,
  follow as followChannel,
  freshVideos,
  getChannel,
  isFollowed,
  lastSweep,
  listFollowed,
  setFollowEnabled,
  setHidden,
  unfollow as unfollowChannel,
  type FollowedRow,
  type SweepRow,
} from "../../infrastructure/trends/store";
import {
  CHANNEL_COST,
  matureDays,
  nextSweepAt,
  shortMaxSec,
  sweepCost,
  sweepProgress,
  windowDays,
} from "./sweep";

/**
 * Дошка трендів: усе, що показує сторінка, одним запитом.
 *
 * Рахується щоразу заново й нічого не кешує — навмисно. Даних тут дві тисячі
 * рядків у найгіршому випадку (сорок каналів по п'ятдесят відео), а от кеш,
 * який мовчки відстає від щойно завершеного обходу, коштував би довіри до
 * всієї сторінки.
 *
 * Дошка — нашого каналу (`owner`): свій список конкурентів, своє приховане,
 * своя квота. Два канали в різних нішах не бачать трендів одне одного.
 */

export type BoardChannel = {
  id: string;
  title: string;
  url: string;
  handle: string | null;
  thumb: string | null;
  subs: number | null;
  enabled: boolean;
  addedAt: number;
  checkedAt: number | null;
  /** Медіана переглядів дозрілих відео. `null` — вибірки ще замало. */
  median: number | null;
  sample: number;
  error: string | null;
  /** Скільки його відео зараз у вікні. */
  fresh: number;
};

/**
 * Обхід — назовні.
 *
 * Імена полів тут не такі, як у таблиці, і це навмисно: у відповіді вони
 * `started_at`/`finished_at` з тих часів, коли рядок бази летів у відповідь як
 * є. Дошка на них дивиться, тож перейменування було б не косметикою, а зміною
 * договору. Тип — зі спільного пакета, тому розходження помітить компілятор.
 */
const wireSweep = (row: SweepRow | null): TrendSweepRow | null =>
  row && {
    id: row.id,
    started_at: row.startedAt,
    finished_at: row.finishedAt,
    reason: row.reason,
    channels: row.channels,
    videos: row.videos,
    fresh: row.fresh,
    units: row.units,
    error: row.error,
  };

export type BoardSweep = {
  running: boolean;
  done: number;
  total: number;
  channel: string | null;
  startedAt: number;
  last: TrendSweepRow | null;
  /** Скільки одиниць квоти забере наступний обхід. */
  cost: number;
  /** Чи вистачить на нього квоти, не чіпаючи відкладеного під публікацію. */
  affordable: boolean;
  nextAt: number | null;
};

/** Скільки карток на сторінці. Більше — і гортати доводиться вже всередині сторінки. */
export const PAGE_SIZE = 20;

export type TrendBoard = {
  videos: ScoredVideo[];
  phrases: Phrase[];
  channels: BoardChannel[];
  sweep: BoardSweep;
  quota: { spent: number; left: number; limit: number };
  window: { days: number; matureDays: number; shortMaxSec: number; halfLifeDays: number };
  /** Чи ввімкнено в конфігу необов'язковий крок із моделлю. */
  ideas: boolean;
  counts: { shown: number; hidden: number; noBase: number };
  /** Де ми в списку: скільки пропущено, скільки на сторінці, скільки всього. */
  page: { offset: number; limit: number; total: number };
};

export type BoardFilters = {
  days?: number;
  /** Шортси: усе, тільки вони, або без них. Типово — без них. */
  shorts?: "all" | "only" | "none";
  sort?: SortKey;
  channelId?: string;
  /** Скільки медіан каналу має набрати відео, щоб потрапити на дошку. */
  minOutlier?: number;
  withHidden?: boolean;
  /** Розмір сторінки. Нуль — відео не потрібні зовсім, лише все навколо них. */
  limit?: number;
  /** Скільки пропустити. Більше за наявне — покажемо останню сторінку. */
  offset?: number;
};

const channelUrl = (id: string) => `https://www.youtube.com/channel/${id}`;

export function board(owner: string, filters: BoardFilters = {}): TrendBoard {
  const now = Date.now();
  const days = filters.days ?? windowDays();
  const since = now - days * 86_400_000;
  const shorts = filters.shorts ?? "none";
  const sort = filters.sort ?? "heat";

  const channels = new Map(listFollowed(owner).map((c) => [c.id, c]));
  const rows = freshVideos(owner, since);

  const scored: ScoredVideo[] = [];
  for (const row of rows) {
    const channel = channels.get(row.channelId);
    // Канал прибрали зі списку, а каскад ще не дійшов — показувати нема від чийого імені.
    if (!channel) continue;
    scored.push(scoreVideo(row, channel, { now, shortMaxSec: shortMaxSec() }));
  }

  const hidden = scored.filter((v) => v.hidden).length;
  const noBase = scored.filter((v) => v.outlier === null).length;

  let shown = scored.filter((v) => (filters.withHidden ? true : !v.hidden));
  if (shorts === "none") shown = shown.filter((v) => !v.isShort);
  if (shorts === "only") shown = shown.filter((v) => v.isShort);
  if (filters.channelId) shown = shown.filter((v) => v.channelId === filters.channelId);
  if (filters.minOutlier) {
    shown = shown.filter((v) => v.outlier !== null && v.outlier >= filters.minOutlier!);
  }

  const ranked = sortScored(shown, sort);

  /*
   * Фрази рахуються по ВСЬОМУ, що пройшло фільтри, а не по видимій сторінці.
   *
   * Тема ніші не змінюється від того, що ми гортаємо: гортання — це спосіб
   * дивитись, а не спосіб відбирати. Рахувати їх посторінково означало б, що
   * «про що говорять» показує щоразу інше, варто натиснути «далі», — і жодна
   * з відповідей не була б правдою про нішу.
   *
   * А от фільтри враховуються: інакше вгорі стояла б тема, відкинута двома
   * рядками вище.
   */
  const topics = phrases(ranked);

  const limit = Math.max(0, filters.limit ?? PAGE_SIZE);
  const offset = clampOffset(filters.offset ?? 0, limit, ranked.length);
  const ordered = limit === 0 ? [] : ranked.slice(offset, offset + limit);

  const freshPerChannel = new Map<string, number>();
  for (const v of scored) {
    freshPerChannel.set(v.channelId, (freshPerChannel.get(v.channelId) ?? 0) + 1);
  }

  const quota = quotaOfChannel(owner, now);
  const cost = sweepCost(owner);
  const progress = sweepProgress(owner);

  return {
    videos: ordered,
    phrases: topics,
    channels: [...channels.values()].map((c) => toBoardChannel(c, freshPerChannel.get(c.id) ?? 0)),
    sweep: {
      ...progress,
      last: wireSweep(lastSweep(owner)),
      cost,
      affordable: affordableFor(owner, cost),
      nextAt: nextSweepAt(owner),
    },
    quota: { spent: quota.spent, left: quota.left, limit: quota.limit },
    window: { days, matureDays: matureDays(), shortMaxSec: shortMaxSec(), halfLifeDays: 7 },
    ideas: ideasEnabled(),
    // `shown` — скільки відео пройшло фільтри, а не скільки вміщується на
    // сторінку: сторінка це спосіб дивитись, а не властивість вибірки.
    counts: { shown: ranked.length, hidden, noBase },
    page: { offset, limit, total: ranked.length },
  };
}

/**
 * Зсув, який точно існує.
 *
 * Сторінку відкривають і за посиланням, і після того, як обхід прибрав частину
 * відео з вікна. Впертись у порожнечу через те, що вчора там щось було, —
 * гірше, ніж показати останню сторінку: людина шукала відео, а не конкретний
 * зсув.
 */
function clampOffset(offset: number, limit: number, total: number): number {
  if (limit === 0 || total === 0) return 0;
  const last = Math.floor((total - 1) / limit) * limit;
  return Math.min(Math.max(0, Math.floor(offset)), last);
}

const toBoardChannel = (c: FollowedRow, fresh: number): BoardChannel => ({
  id: c.id,
  title: c.title,
  url: channelUrl(c.id),
  handle: c.handle,
  thumb: c.thumb,
  subs: c.subs,
  enabled: c.enabled === 1,
  addedAt: c.followedAt,
  checkedAt: c.checkedAt,
  median: c.median,
  sample: c.sample,
  error: c.error,
  fresh,
});

/**
 * Додати канал до спостереження.
 *
 * Три шляхи, і вони різні за ціною. Канал, щойно знайдений пошуком, додається
 * БЕЗКОШТОВНО: його картка вже оплачена тим одним `channels.list`, яким
 * добиралась уся сторінка видачі. Голий `UC…`, який уже в списку, теж нічого
 * не коштує — дублікат видно й без Google. І тільки посилання чи ручка, які ми
 * бачимо вперше, вимагають запиту на одну одиницю.
 *
 * Дублікат помилкою не є: людина могла забути, що канал уже в списку, і
 * отримати за це відмову замість підтвердження було б дивно.
 */
export async function follow(
  owner: string,
  query: string,
): Promise<{ channel: BoardChannel; added: boolean }> {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("вкажіть посилання на канал, @ручку або знайдіть канал пошуком");

  const bare = /^UC[\w-]{20,}$/.test(trimmed);

  // Вставили голий `UC…` — можна впізнати дублікат, не витрачаючи одиниці.
  // Для посилань і ручок так не вийде: id з них дістає тільки сам YouTube.
  // Канал, за яким уже стежить інший наш, теж безкоштовний: картка є в каталозі.
  const known = bare ? getChannel(trimmed) : null;
  if (known) {
    const had = isFollowed(owner, known.id);
    followChannel(owner, known.id);
    return { channel: toBoardChannel(followedRow(owner, known.id)!, 0), added: !had };
  }

  let brief: ChannelBrief | null = bare ? recall(trimmed) : null;

  if (!brief) {
    try {
      brief = await lookupChannel(trimmed, undefined, owner || null);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : String(error));
    }
  }

  if (!brief) {
    throw new Error(
      "канал не знайшовся — потрібне посилання з адресного рядка або @ручка; " +
        "щоб шукати словами, скористайтесь пошуком каналів",
    );
  }

  const had = isFollowed(owner, brief.id);
  addChannel(brief);
  followChannel(owner, brief.id);

  return { channel: toBoardChannel(followedRow(owner, brief.id)!, 0), added: !had };
}

/** Канал зі списку цього нашого каналу — таким, яким його показує дошка. */
const followedRow = (owner: string, id: string): FollowedRow | null =>
  listFollowed(owner).find((c) => c.id === id) ?? null;

export const unfollow = (owner: string, id: string) => unfollowChannel(owner, id);
export const toggle = (owner: string, id: string, enabled: boolean) => setFollowEnabled(owner, id, enabled);
export const hide = (owner: string, id: string, hidden: boolean) => setHidden(owner, id, hidden);

/** Узяти список конкурентів іншого нашого каналу. Скільки додалось. */
export const copyTrends = (from: string, to: string): number => copyFollows(from, to);

/**
 * Ніша своїми словами — те, з чим модель має працювати, якщо її ввімкнули.
 *
 * Своя в кожного каналу; не вписана — за нішу править назва каналу.
 */
export function niche(owner: string): string {
  const setup = channelSetup(owner || null);
  return setup.settings.niche.trim() || setup.title || "YouTube";
}

export { CHANNEL_COST, sweep, watchTrends } from "./sweep";
export { discover, type Candidate, type Discovery } from "./discover";
export { ideasEnabled, suggestIdeas, type Idea } from "./ideas";
export { suggest } from "./suggest";
export { adoptTrends, closeInterruptedSweeps } from "../../infrastructure/trends/store";
export type { Phrase } from "../../domain/trends/phrases";
export type { ScoredVideo, SortKey } from "../../domain/trends/score";
