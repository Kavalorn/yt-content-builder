import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Скільки новин на сторінці — окремо від дошки трендів. Зберігається в
 * браузері: це звичка екрана, а не проєкту.
 *
 * Сторінки більші, ніж на дошці: заголовок новини читається за мить, і гортати
 * його по двадцять — більше клацати, ніж читати.
 *
 * Вигляду тут більше немає: стрічка — лише таблиця.
 */

export const NEWS_PAGE_SIZES = [20, 50, 100] as const;

export const NEWS_PAGE_OPTIONS = NEWS_PAGE_SIZES.map((n) => ({
  value: String(n),
  label: String(n),
}));

type NewsPrefs = {
  perPage: number;
  setPerPage: (perPage: number) => void;
};

export const useNewsPrefs = create<NewsPrefs>()(
  persist(
    (set) => ({
      perPage: 50,
      // Чуже значення зі старого запису не має ламати стрічку: беремо тільки
      // те, що самі пропонуємо.
      setPerPage: (perPage) =>
        set({ perPage: (NEWS_PAGE_SIZES as readonly number[]).includes(perPage) ? perPage : 50 }),
    }),
    // Записаний колись вигляд у сховищі не лишається: пишемо лише те, що є.
    { name: "ycb.news", partialize: ({ perPage }) => ({ perPage }) },
  ),
);
