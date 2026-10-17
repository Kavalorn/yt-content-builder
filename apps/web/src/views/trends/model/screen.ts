import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SORTS, useBoardPrefs, useTrendBoard, type TrendFilters } from "@/entities/trend";
import {
  isFitFilter,
  STORY_SORTS,
  storySortDir,
  useNewsBoard,
  useNewsPrefs,
  type NewsFilters,
  type StoryOrder,
} from "@/entities/news";
import { useInterestBoard, useInterestPrefs } from "@/entities/interest";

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
  videos: { sort: "heat" },
  news: {},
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
 * Порядок новин тепер ланцюжком. Колись записаний один `sort` стає першим
 * щаблем — крім помітного без перевороту: його ніхто не ставив, він стояв за
 * замовчуванням. Щаблі, яких уже немає, і повтори — геть.
 */
function knownOrder(saved: NewsFilters & { sort?: unknown; dir?: unknown }): NewsFilters {
  const { sort, dir, ...rest } = saved;
  const order: StoryOrder[] = [];
  for (const step of Array.isArray(rest.order) ? rest.order : []) {
    if (!isStorySort(step?.sort) || order.some((o) => o.sort === step.sort)) continue;
    order.push({ sort: step.sort, dir: step.dir === "asc" ? "asc" : step.dir === "desc" ? "desc" : storySortDir(step.sort) });
  }
  if (order.length === 0 && isStorySort(sort)) {
    const way = dir === "asc" || dir === "desc" ? dir : storySortDir(sort);
    if (sort !== "heat" || way !== "desc") order.push({ sort, dir: way });
  }
  // Відбір за оцінкою — лише з тих меж, які пропонуємо самі.
  return { ...rest, order: order.length > 0 ? order : undefined, fit: isFitFilter(rest.fit) ? rest.fit : undefined };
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
        // Перемикача шортсів більше немає: записане ним не має лежати серед фільтрів.
        const videos: TrendFilters & { shorts?: unknown } = { ...current.videos, ...saved.videos };
        delete videos.shorts;
        return {
          ...current,
          tab: saved.tab && TABS.includes(saved.tab) ? saved.tab : current.tab,
          videos: knownSort(videos, SORTS),
          news: knownOrder({ ...current.news, ...saved.news }),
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
