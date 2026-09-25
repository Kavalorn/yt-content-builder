import type { StoryFit, StorySummary, NewsSweepRow as WireNewsSweep } from "@ycb/contracts";
import { median } from "../../domain/trends/score";
import { freshVideos, listFollowed } from "../../infrastructure/trends/store";
import { probeFeed } from "../../infrastructure/news/feeds";
import { coverage, lexicon, statusOf, type CoverageStatus, type Video } from "../../domain/news/match";
import { scoreStory, sortStories, type ScoredStory, type StorySort } from "../../domain/news/score";
import type { SortDir } from "../../domain/trends/score";
import {
  addSource,
  copySources,
  followSource,
  freshStories,
  lastNewsSweep,
  listFollowedSources,
  setSourceEnabled,
  setStoryHidden,
  unfollowSource,
  type FollowedSource,
  type NewsSweepRow,
} from "../../infrastructure/news/store";
import { newsProgress, nextNewsSweepAt, windowDays } from "./sweep";
import { fitsOf, summariesOf } from "./summary";
import { clampOffset } from "../paging";

/**
 * Стрічка «раніше за відео».
 *
 * Сенс усієї сторінки в одній колонці: чи вже зняли про це відео в ніші. Сама
 * по собі новина — це просто новина, її й так видно на Hacker News. Цінність
 * з'являється, коли поруч написано «ніхто ще не брався»: саме це відрізняє
 * привід від переказу вчорашнього.
 *
 * Число випередження тут теж не обіцяне, а виміряне. Ми знаємо, коли побачили
 * новину, і бачимо, коли вийшло перше відео про неї, — і через місяць
 * спостережень скажемо, скільки днів фори дає ця стрічка саме вашій ніші. На
 * вибірці з восьми роликів виходило чотири й вісім днів, але вісім роликів —
 * це не статистика, і видавати їх за неї не будемо.
 *
 * Стрічка — нашого каналу (`owner`): його джерела, його приховане, а «чи
 * зняли» звіряється з відео ЙОГО конкурентів — у кожного каналу ніша своя.
 */

/** Скільки днів назад дивимось на відео, шукаючи покриття теми. */
const VIDEO_WINDOW_DAYS = 30;

export type NewsStory = ScoredStory & {
  /** Відео ніші, які схоже що про це саме. */
  covered: (Video & { shared: string[] })[];
  status: CoverageStatus;
  /** Слова, за якими знайшлось покриття. */
  matched: string[];
  /** За скільки днів новина випередила перше відео. */
  leadDays: number | null;
  /** Короткий зміст, якщо його вже складали. */
  summary: StorySummary | null;
  /** Наскільки пасує тематиці цього каналу — з нинішньою його нішею. */
  fit: StoryFit | null;
};

export type NewsSource = {
  id: string;
  kind: string;
  title: string;
  url: string;
  enabled: boolean;
  addedAt: number;
  checkedAt: number | null;
  median: number | null;
  sample: number;
  error: string | null;
  /** Скільки його матеріалів зараз у вікні. */
  fresh: number;
};

/**
 * Обхід — назовні.
 *
 * Поля тут `started_at`/`finished_at`, як і було, коли рядок бази летів у
 * відповідь без змін: стрічка новин на них дивиться. Тип — зі спільного
 * пакета, тож розходження стане помилкою збірки, а не порожнім рядком у
 * підписі під дошкою.
 */
const wireSweep = (row: NewsSweepRow | null): WireNewsSweep | null =>
  row && {
    id: row.id,
    started_at: row.startedAt,
    finished_at: row.finishedAt,
    reason: row.reason,
    sources: row.sources,
    stories: row.stories,
    fresh: row.fresh,
    error: row.error,
  };

export type NewsBoard = {
  stories: NewsStory[];
  sources: NewsSource[];
  sweep: {
    running: boolean;
    done: number;
    total: number;
    source: string | null;
    startedAt: number;
    last: WireNewsSweep | null;
    nextAt: number | null;
  };
  window: { days: number; videoDays: number };
  counts: { open: number; starting: number; covered: number; hidden: number };
  /** Де ми в стрічці: скільки пропущено, скільки на сторінці, скільки всього пройшло фільтри. */
  page: { offset: number; limit: number; total: number };
  /**
   * Виміряне випередження: медіана по всіх новинах, які вже перетворились на
   * відео. `samples` менше десятка — це ще не число, а натяк.
   */
  lead: { medianDays: number | null; samples: number };
  /** Чи є за чим звіряти покриття. Без каналів колонка «чи зняли» бреше. */
  channels: number;
};

export type NewsFilters = {
  days?: number;
  status?: CoverageStatus | "all";
  sourceId?: string;
  sort?: StorySort;
  /** Напрям. Не вказаний — природний для порядку. */
  dir?: SortDir;
  withHidden?: boolean;
  /** Розмір сторінки. Нуль — новини не потрібні зовсім, лише джерела й лічильники. */
  limit?: number;
  /** Скільки пропустити. Більше за наявне — покажемо останню сторінку. */
  offset?: number;
};

/** Скільки новин на сторінці, якщо не попросили інакше. */
const PAGE_SIZE = 80;

/** Відео ніші цього каналу, за якими звіряємо покриття. */
function nicheVideos(owner: string, now: number): Video[] {
  const channels = new Map(listFollowed(owner).map((c) => [c.id, c.title]));

  return freshVideos(owner, now - VIDEO_WINDOW_DAYS * 86_400_000).map((row) => ({
    id: row.id,
    title: row.title,
    url: `https://www.youtube.com/watch?v=${row.id}`,
    channelTitle: channels.get(row.channelId) ?? "",
    publishedAt: row.publishedAt,
  }));
}

export function newsBoard(owner: string, filters: NewsFilters = {}): NewsBoard {
  const now = Date.now();
  const days = filters.days ?? windowDays();
  const rows = freshStories(owner, now - days * 86_400_000);

  const sources = new Map(listFollowedSources(owner).map((s) => [s.id, s]));
  const videos = nicheVideos(owner, now);

  // Рідкісність слова рахується по спільному корпусу — і новин, і назв відео.
  // Інакше «claude» у ніші про ШІ виглядало б промовистим, хоч воно там усюди.
  const lex = lexicon([...rows.map((r) => r.title), ...videos.map((v) => v.title)]);

  // Зміст і оцінка дочитуються лише для сторінки, що піде у відповідь, — нижче.
  const scored: Omit<NewsStory, "summary" | "fit">[] = [];

  for (const row of rows) {
    const source = sources.get(row.sourceId);
    if (!source) continue;

    const found = coverage({ title: row.title, publishedAt: row.publishedAt }, videos, lex);

    scored.push({
      ...scoreStory(row, source, now),
      covered: found.videos,
      status: statusOf(found.videos.length),
      matched: found.matched,
      leadDays: found.leadDays,
    });
  }

  const counts = {
    open: scored.filter((s) => s.status === "open" && !s.hidden).length,
    starting: scored.filter((s) => s.status === "starting").length,
    covered: scored.filter((s) => s.status === "covered").length,
    hidden: scored.filter((s) => s.hidden).length,
  };

  const leads = scored.map((s) => s.leadDays).filter((d): d is number => d !== null);

  let shown = scored.filter((s) => (filters.withHidden ? true : !s.hidden));
  if (filters.status && filters.status !== "all") {
    shown = shown.filter((s) => s.status === filters.status);
  }
  if (filters.sourceId) shown = shown.filter((s) => s.sourceId === filters.sourceId);

  const perSource = new Map<string, number>();
  for (const story of scored) {
    perSource.set(story.sourceId, (perSource.get(story.sourceId) ?? 0) + 1);
  }

  /*
   * Стрічка гортається сторінками, а не обрізається.
   *
   * Поки порядок був лише «помітне», обрізати хвіст було нестрашно: там тонуло
   * найменш помітне. Порядок за джерелом так не працює — обрізаний хвіст там
   * цілі джерела наприкінці абетки, і вони просто зникали б зі стрічки.
   */
  const ranked = sortStories(shown, filters.sort ?? "heat", filters.dir);
  const limit = Math.max(0, filters.limit ?? PAGE_SIZE);
  const offset = clampOffset(filters.offset ?? 0, limit, ranked.length);
  const page = limit === 0 ? [] : ranked.slice(offset, offset + limit);
  const summaries = summariesOf(page.map((s) => s.id));
  const fits = fitsOf(owner, page.map((s) => s.id));

  return {
    stories: page.map((s) => ({ ...s, summary: summaries.get(s.id) ?? null, fit: fits.get(s.id) ?? null })),
    sources: [...sources.values()].map((s) => toNewsSource(s, perSource.get(s.id) ?? 0)),
    sweep: {
      ...newsProgress(owner),
      last: wireSweep(lastNewsSweep(owner)),
      nextAt: nextNewsSweepAt(owner),
    },
    window: { days, videoDays: VIDEO_WINDOW_DAYS },
    counts,
    page: { offset, limit, total: ranked.length },
    lead: {
      medianDays: leads.length ? Number(median(leads)!.toFixed(1)) : null,
      samples: leads.length,
    },
    channels: listFollowed(owner).length,
  };
}

const toNewsSource = (s: FollowedSource, fresh: number): NewsSource => ({
  id: s.id,
  kind: s.kind,
  title: s.title,
  url: s.url,
  enabled: s.enabled === 1,
  addedAt: s.followedAt,
  checkedAt: s.checkedAt,
  median: s.median,
  sample: s.sample,
  error: s.error,
  fresh,
});

/**
 * Додати стрічку.
 *
 * Перевіряємо одразу, а не при першому обході: адреса блогу й адреса його
 * стрічки — різні речі, і людина зазвичай має під рукою першу. Сказати про це
 * зараз краще, ніж мовчки завести джерело, яке щогодини падатиме.
 */
export async function addFeed(owner: string, url: string): Promise<NewsSource> {
  const trimmed = url.trim();
  if (!trimmed) throw new Error("вкажіть адресу RSS або Atom");

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    throw new Error("це не схоже на адресу");
  }

  const probe = await probeFeed(parsed.toString());

  // Ідентифікатор із самої адреси: він має пережити перейменування стрічки й
  // лишитись тим самим при повторному додаванні.
  const id = `rss:${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, "").slice(0, 120);

  // Стрічки трапляються з назвою на півсотні слів (arXiv підставляє туди весь
  // запит). У списку це розповзається, а сенсу за межами перших слів немає.
  const title = probe.title.length > 60 ? `${probe.title.slice(0, 57)}…` : probe.title;

  addSource({ id, kind: "rss", title, url: parsed.toString() });
  followSource(owner, id);

  return toNewsSource(listFollowedSources(owner).find((s) => s.id === id)!, 0);
}

export const dropSource = (owner: string, id: string) => unfollowSource(owner, id);
export const toggleSource = (owner: string, id: string, enabled: boolean) =>
  setSourceEnabled(owner, id, enabled);
export const hideStory = (owner: string, id: string, hidden: boolean) =>
  setStoryHidden(owner, id, hidden);

/** Узяти список джерел іншого нашого каналу. Скільки додалось. */
export const copyNews = (from: string, to: string): number => copySources(from, to);

export {
  addDefaultSources,
  closeInterruptedNewsSweeps,
  seedSources,
  sweepNews,
  watchNews,
} from "./sweep";
export { adoptNews } from "../../infrastructure/news/store";
export type { CoverageStatus } from "../../domain/news/match";
export { isStorySort } from "../../domain/news/score";
export type { StorySort } from "../../domain/news/score";
