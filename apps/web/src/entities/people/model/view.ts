import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PeopleSort, SortDir } from "@/shared/api";

/** Вікно стрічки людей. Пости лежать дев'яносто днів — «усе» означає саме це. */
export const PEOPLE_WINDOWS: { value: string; label: string; title: string }[] = [
  { value: "1", label: "1д", title: "доба" },
  { value: "3", label: "3д", title: "3 дні" },
  { value: "7", label: "7д", title: "тиждень" },
  { value: "14", label: "14д", title: "2 тижні" },
  { value: "0", label: "усе", title: "увесь час — пости лежать 90 днів" },
];

/**
 * Порядки стрічки людей. `dir` — природний напрям: з нього порядок
 * починається, коли по заголовку клацають уперше; другий клік перевертає.
 */
export const PEOPLE_SORTS: { value: PeopleSort; label: string; hint: string; dir: SortDir }[] = [
  { value: "fresh", label: "Дата", hint: "за часом поста", dir: "desc" },
  { value: "outlier", label: "Множник", hint: "у скільки разів більше вподобань за типовий пост людини", dir: "desc" },
  { value: "likes", label: "Вподобання", hint: "просто найбільші числа — між людьми несумірні", dir: "desc" },
  { value: "views", label: "Перегляди", hint: "скільки разів пост показали", dir: "desc" },
  { value: "replies", label: "Відповіді", hint: "скільки сперечаються під постом", dir: "desc" },
  { value: "length", label: "Довжина", hint: "знаків у пості", dir: "desc" },
  { value: "person", label: "Людина", hint: "за ім'ям", dir: "asc" },
];

/** Напрям словами свого мірила. */
export const PEOPLE_SORT_WAYS: Record<PeopleSort, Record<SortDir, string>> = {
  fresh: { desc: "новіші спершу", asc: "старіші спершу" },
  outlier: { desc: "більший спершу", asc: "менший спершу" },
  likes: { desc: "більше спершу", asc: "менше спершу" },
  views: { desc: "більше спершу", asc: "менше спершу" },
  replies: { desc: "більше спершу", asc: "менше спершу" },
  length: { desc: "довші спершу", asc: "коротші спершу" },
  person: { asc: "А → Я", desc: "Я → А" },
};

/** Поки людина нічого не вибрала — свіжі першими. */
export const DEFAULT_PEOPLE_SORT: PeopleSort = "fresh";

export const peopleSortDir = (sort: PeopleSort): SortDir => PEOPLE_SORTS.find((s) => s.value === sort)?.dir ?? "desc";

export type PeopleOrder = { sort: PeopleSort; dir: SortDir };

/** Що стоїть на екрані: вибраний порядок або за замовчуванням, без напряму — з природним. */
export const shownPeopleSort = (sort?: PeopleSort, dir?: SortDir): PeopleOrder => {
  const key = sort ?? DEFAULT_PEOPLE_SORT;
  return { sort: key, dir: dir ?? peopleSortDir(key) };
};

/** Не за замовчуванням — тоді на панелі значок, яким порядок скидають. */
export const isCustomPeopleSort = (order: PeopleOrder): boolean =>
  order.sort !== DEFAULT_PEOPLE_SORT || order.dir !== peopleSortDir(DEFAULT_PEOPLE_SORT);

/** Таймер обходу словами: «вручну», «10 хв», «2 год». */
export const sweepEveryLabel = (minutes: number): string =>
  minutes <= 0 ? "вручну" : minutes < 60 || minutes % 60 !== 0 ? `${minutes} хв` : `${minutes / 60} год`;

export const PEOPLE_PAGE_SIZES = [20, 50, 100] as const;

export const PEOPLE_PAGE_OPTIONS = PEOPLE_PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }));

/** Картки — читати; таблиця — пробігти очима й порівняти числа. */
export const PEOPLE_VIEWS = ["cards", "table"] as const;
export type PeopleView = (typeof PEOPLE_VIEWS)[number];

type PeoplePrefs = {
  perPage: number;
  view: PeopleView;
  setPerPage: (perPage: number) => void;
  setView: (view: PeopleView) => void;
};

/** Скільки постів на сторінці й який вигляд — звичка екрана, у браузері. */
export const usePeoplePrefs = create<PeoplePrefs>()(
  persist(
    (set) => ({
      perPage: 20,
      view: "cards",
      setPerPage: (perPage) =>
        set({ perPage: (PEOPLE_PAGE_SIZES as readonly number[]).includes(perPage) ? perPage : 20 }),
      setView: (view) => set({ view: PEOPLE_VIEWS.includes(view) ? view : "cards" }),
    }),
    { name: "ycb.people", partialize: ({ perPage, view }) => ({ perPage, view }) },
  ),
);
