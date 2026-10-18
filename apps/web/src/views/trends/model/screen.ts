import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SORTS, useBoardPrefs, useTrendBoard, type TrendFilters } from "@/entities/trend";
import {
  isFitFilter,
  STORY_SORTS,
  useNewsBoard,
  useNewsPrefs,
  type NewsFilters,
  type StoryOrder,
} from "@/entities/news";
import { useInterestBoard, useInterestPrefs } from "@/entities/interest";
import { PEOPLE_SORTS, usePeopleBoard, usePeoplePrefs, type PeopleFilters } from "@/entities/people";

/**
 * Що відкрито на екрані трендів: вкладка й питання, поставлене в кожній.
 *
 * Тут два заняття під однією адресою — дошка відео й стрічка статей, — і
 * кожне зі своїми ручками. Раніше фільтри жили в стані сторінки й скидались
 * від будь-якого виходу з неї: сходив на екран каналів, повернувся — і знову
 * крутиш вікно й порядок з нуля. Тепер вони в браузері, як і вигляд
 * дошки: сюди заходять щодня з тим самим питанням, і ставити його щоразу
 * заново — робота без користі.
 *
 * Сторінка (`offset`) зберігається теж: повернувшись, людина має стояти там,
 * звідки пішла. Якщо відтоді відібраного поменшало, сервер сам зсуне її на
 * останню наявну.
 */

export const TABS = ["videos", "news", "people", "interest"] as const;
export type TrendsTab = (typeof TABS)[number];

type Saved = { tab: TrendsTab; videos: TrendFilters; news: NewsFilters; people: PeopleFilters };

type TrendsScreen = Saved & {
  setTab: (tab: TrendsTab) => void;
  patchVideos: (patch: Partial<TrendFilters>) => void;
  patchNews: (patch: Partial<NewsFilters>) => void;
  patchPeople: (patch: Partial<PeopleFilters>) => void;
};

const DEFAULTS: Saved = {
  tab: "videos",
  videos: { sort: "heat" },
  news: {},
  people: {},
};

/**
 * Порядок, якого вже немає, — геть разом із напрямом.
 *
 * Запис у браузері міг лишитись від старішої версії, і перемикач порядку тоді
 * стояв би порожнім, хоч дошка щось і показує.
 */
function knownSort<F extends { sort?: string; dir?: unknown }>(
  filters: F,
  sorts: readonly { value: string }[],
): F {
  if (filters.sort === undefined || sorts.some((s) => s.value === filters.sort)) return filters;
  return { ...filters, sort: undefined, dir: undefined };
}

const isStorySort = (value: unknown): value is StoryOrder["sort"] =>
  STORY_SORTS.some((s) => s.value === value);

/**
 * Порядок новин — один ключ. Добу (2026-10-17) він був ланцюжком і міг
 * лишитись у браузері масивом `order` — з нього береться головний щабель.
 * Порядку, якого вже немає, — геть разом із напрямом.
 */
function knownNews(saved: NewsFilters & { order?: unknown; sort?: unknown; dir?: unknown }): NewsFilters {
  const { order, sort, dir, ...rest } = saved;
  const first = Array.isArray(order) ? (order[0] as { sort?: unknown; dir?: unknown } | undefined) : undefined;
  const key = isStorySort(sort) ? sort : isStorySort(first?.sort) ? first.sort : undefined;
  const way = isStorySort(sort) ? dir : first?.dir;
  return {
    ...rest,
    sort: key,
    dir: key && (way === "asc" || way === "desc") ? way : undefined,
    // Відбір за оцінкою — лише з тих меж, які пропонуємо самі.
    fit: isFitFilter(rest.fit) ? rest.fit : undefined,
  };
}

export const useTrendsScreen = create<TrendsScreen>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setTab: (tab) => set({ tab: TABS.includes(tab) ? tab : "videos" }),
      /*
       * Зміна умов повертає на першу сторінку.
       *
       * Третя сторінка старого добору не має нічого спільного з третьою
       * сторінкою нового: після зміни вікна чи сортування там опиниться щось
       * випадкове, і найгірше — воно виглядатиме як відповідь на щойно
       * поставлене питання. Виняток один — сам зсув, бо це і є гортання.
       */
      patchVideos: (patch) =>
        set((s) => ({ videos: { ...s.videos, ...patch, offset: patch.offset ?? 0 } })),
      patchNews: (patch) =>
        set((s) => ({ news: { ...s.news, ...patch, offset: patch.offset ?? 0 } })),
      patchPeople: (patch) =>
        set((s) => ({ people: { ...s.people, ...patch, offset: patch.offset ?? 0 } })),
    }),
    {
      name: "ycb.trends",
      partialize: ({ tab, videos, news, people }): Saved => ({ tab, videos, news, people }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Saved>;
        // Перемикача шортсів більше немає: записане ним не має лежати серед фільтрів.
        const videos: TrendFilters & { shorts?: unknown } = { ...current.videos, ...saved.videos };
        delete videos.shorts;
        return {
          ...current,
          tab: saved.tab && TABS.includes(saved.tab) ? saved.tab : current.tab,
          videos: knownSort(videos, SORTS),
          news: knownNews({ ...current.news, ...saved.news }),
          people: knownSort({ ...current.people, ...saved.people }, PEOPLE_SORTS),
        };
      },
    },
  ),
);

/**
 * Дошка відео з вкладки — з тими самими фільтрами, де б її не спитали.
 *
 * Шапка й вміст вкладки читають її кожен сам, і ключ запиту в них збігається
 * буквально: запит один, відповідь спільна.
 */
export function useVideosBoard() {
  const filters = useTrendsScreen((s) => s.videos);
  const perPage = useBoardPrefs((s) => s.perPage);
  return useTrendBoard({ ...filters, limit: perPage });
}

/** Стрічка статей з вкладки — так само одна на шапку й вміст. */
export function useNewsFeed() {
  const filters = useTrendsScreen((s) => s.news);
  const perPage = useNewsPrefs((s) => s.perPage);
  return useNewsBoard({ ...filters, limit: perPage });
}

/** Стрічка людей з вкладки — так само одна на шапку й вміст. */
export function usePeopleFeed() {
  const filters = useTrendsScreen((s) => s.people);
  const perPage = usePeoplePrefs((s) => s.perPage);
  return usePeopleBoard({ ...filters, limit: perPage });
}

/**
 * Інтерес до тем з вкладки — один запит на шапку й вміст. Що саме на графіку,
 * зберігає сама сутність (`useInterestPrefs`): від вкладки це не залежить.
 */
export function useInterestFeed() {
  const weeks = useInterestPrefs((s) => s.weeks);
  return useInterestBoard(weeks);
}
