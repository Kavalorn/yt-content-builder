import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Як людина воліє дивитись на дошку.
 *
 * Це не фільтр і не частина запиту в тому сенсі, що не змінює ВІДБІР — лише те,
 * скільки з відібраного видно за раз. Через це воно й живе окремо від
 * `TrendFilters`: фільтри скидаються, коли міняєш питання, а звичка дивитись по
 * п'ятдесят рядків не має зникати від того, що перемкнув вікно на тиждень.
 *
 * Зберігається в браузері, а не на сервері, і це навмисно: розмір сторінки
 * залежить від екрана, за яким сидять, а не від проєкту. На ноутбуці двадцять,
 * на великому моніторі п'ятдесят — і обидва праві.
 */

/** Що пропонуємо. Більше за півсотні — це вже прокрутка замість гортання. */
export const PAGE_SIZES = [10, 20, 50] as const;

export const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }));

type BoardPrefs = {
  perPage: number;
  setPerPage: (perPage: number) => void;
};

export const useBoardPrefs = create<BoardPrefs>()(
  persist(
    (set) => ({
      perPage: 20,
      // Чуже значення зі старого запису або з чужої вкладки не має ламати
      // пагінацію: беремо тільки те, що самі пропонуємо.
      setPerPage: (perPage) =>
        set({ perPage: (PAGE_SIZES as readonly number[]).includes(perPage) ? perPage : 20 }),
    }),
    { name: "ycb.board" },
  ),
);
