import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SORTS, useBoardPrefs, useTrendBoard, type TrendFilters } from "@/entities/trend";
import { STORY_SORTS, useNewsBoard, useNewsPrefs, type NewsFilters } from "@/entities/news";
import { useInterestBoard, useInterestPrefs } from "@/entities/interest";

/**
 * Що відкрито на екрані трендів: вкладка й питання, поставлене в кожній.
 *
 * Тут два заняття під однією адресою — дошка відео й стрічка статей, — і
 * кожне зі своїми ручками. Раніше фільтри жили в стані сторінки й скидались
 * від будь-якого виходу з неї: сходив на екран каналів, повернувся — і знову
 * крутиш вікно, шортси й порядок з нуля. Тепер вони в браузері, як і вигляд
 * дошки: сюди заходять щодня з тим самим питанням, і ставити його щоразу
 * заново — робота без користі.
 *
 * Сторінка (`offset`) зберігається теж: повернувшись, людина має стояти там,
 * звідки пішла. Якщо відтоді відібраного поменшало, сервер сам зсуне її на
 * останню наявну.
 */

export const TABS = ["videos", "news", "interest"] as const;
export type TrendsTab = (typeof TABS)[number];

type Saved = { tab: TrendsTab; videos: TrendFilters; news: NewsFilters };

type TrendsScreen = Saved & {
  setTab: (tab: TrendsTab) => void;
  patchVideos: (patch: Partial<TrendFilters>) => void;
  patchNews: (patch: Partial<NewsFilters>) => void;
};

const DEFAULTS: Saved = {
  tab: "videos",
  videos: { sort: "heat", shorts: "none" },
  news: { status: "open", sort: "heat" },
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
    }),
    {
      name: "ycb.trends",
      partialize: ({ tab, videos, news }): Saved => ({ tab, videos, news }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Saved>;
        return {
          ...current,
          tab: saved.tab && TABS.includes(saved.tab) ? saved.tab : current.tab,
          videos: knownSort({ ...current.videos, ...saved.videos }, SORTS),
          news: knownSort({ ...current.news, ...saved.news }, STORY_SORTS),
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

/**
 * Інтерес до тем з вкладки — один запит на шапку й вміст. Що саме на графіку,
 * зберігає сама сутність (`useInterestPrefs`): від вкладки це не залежить.
 */
export function useInterestFeed() {
  const weeks = useInterestPrefs((s) => s.weeks);
  return useInterestBoard(weeks);
}
