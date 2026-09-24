import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Як людина воліє дивитись на стрічку — окремо від дошки трендів.
 *
 * Звичка своя в кожного екрана: відео зручно гортати списком із мініатюрами, а
 * новини, у яких картинок немає, — таблицею. Зберігається в браузері з тієї ж
 * причини, що й вигляд дошки: він залежить від екрана, а не від проєкту.
 *
 * Сітки тут немає: вона існує заради мініатюр, а в новин їх немає. Сторінки
 * більші, ніж на дошці: заголовок новини читається за мить, і гортати його
 * по двадцять — більше клацати, ніж читати.
 */

export const NEWS_VIEWS = ["list", "dense"] as const;
export type NewsView = (typeof NEWS_VIEWS)[number];

export const NEWS_PAGE_SIZES = [20, 50, 100] as const;

export const NEWS_PAGE_OPTIONS = NEWS_PAGE_SIZES.map((n) => ({
  value: String(n),
  label: String(n),
}));

type NewsPrefs = {
  view: NewsView;
  perPage: number;
  setView: (view: NewsView) => void;
  setPerPage: (perPage: number) => void;
};

export const useNewsPrefs = create<NewsPrefs>()(
  persist(
    (set) => ({
      view: "list",
      perPage: 50,
      // Чуже значення зі старого запису не має ламати стрічку: беремо тільки
      // те, що самі пропонуємо.
      setView: (view) => set({ view: NEWS_VIEWS.includes(view) ? view : "list" }),
      setPerPage: (perPage) =>
        set({ perPage: (NEWS_PAGE_SIZES as readonly number[]).includes(perPage) ? perPage : 50 }),
    }),
    { name: "ycb.news" },
  ),
);
