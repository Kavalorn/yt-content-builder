import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Як людина воліє дивитись на дошку.
 *
 * Це не фільтр і не частина запиту в тому сенсі, що не змінює ВІДБІР — лише
 * вигляд: скільки з відібраного видно за раз і в якому вигляді. Через це воно
 * й живе окремо від `TrendFilters`: фільтри скидаються, коли міняєш питання, а
 * звичка дивитись щільним списком по п'ятдесят рядків не має зникати від того,
 * що перемкнув вікно на тиждень.
 *
 * Зберігається в браузері, а не на сервері, і це навмисно: вигляд залежить від
 * екрана, за яким сидять, а не від проєкту. На ноутбуці — список по двадцять,
 * на великому моніторі — щільний по п'ятдесят, і обидва праві.
 */

/** Що пропонуємо. Більше за півсотні — це вже прокрутка замість гортання. */
export const PAGE_SIZES = [10, 20, 50] as const;

export const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }));

/**
 * Три види однієї дошки.
 *
 * Список — типовий: у ньому назву й числа читають рядок за рядком. Щільний —
 * таблиця, у якій порівнюють числа стовпцями й сортують клацанням по
 * заголовку. Сітка — коли дивляться на мініатюри, тобто на упаковку.
 */
export const VIEWS = ["list", "dense", "grid"] as const;
export type TrendView = (typeof VIEWS)[number];

type BoardPrefs = {
  perPage: number;
  view: TrendView;
  setPerPage: (perPage: number) => void;
  setView: (view: TrendView) => void;
};

export const useBoardPrefs = create<BoardPrefs>()(
  persist(
    (set) => ({
      perPage: 20,
      view: "list",
      // Чуже значення зі старого запису або з чужої вкладки не має ламати
      // дошку: беремо тільки те, що самі пропонуємо.
      setPerPage: (perPage) =>
        set({ perPage: (PAGE_SIZES as readonly number[]).includes(perPage) ? perPage : 20 }),
      setView: (view) => set({ view: VIEWS.includes(view) ? view : "list" }),
    }),
    { name: "ycb.board" },
  ),
);
