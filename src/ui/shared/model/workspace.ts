import { create } from "zustand";

/**
 * Що зараз на екрані.
 *
 * Єдиний по-справжньому глобальний стан інтерфейсу: який екран відкрито і яку
 * задачу на ньому вибрано. Його читає і шапка, і сторінка задачі, тож тримати
 * це в `useState` кореневого компонента означало б перемальовувати обидві
 * щоразу.
 *
 * Замість маршрутизатора — одне поле. Екранів сім, і жоден із них не має
 * стану, який хотілося б покласти в адресу; ціна цього рішення — те, що
 * перезавантаження вкладки повертає на список задач.
 *
 * `prev` існує заради єдиної кнопки «назад» у шапці сторінок. Пісочницю
 * мініатюр і бібліотеку музики відкривають із двох різних місць — зі списку
 * задач і з форми створення, — і «до задач» у другому випадку викидало б із
 * наполовину заповненої форми.
 */

export type View = "queue" | "job" | "new" | "calendar" | "music" | "thumbs" | "settings";

type Workspace = {
  view: View;
  prev: View;
  selectedJobId: string | null;
  /** Обрати задачу й одразу відкрити її — інших причин обирати задачу немає. */
  open: (id: string) => void;
  clear: () => void;
  show: (view: View) => void;
  back: () => void;
};

export const useWorkspace = create<Workspace>((set) => ({
  view: "queue",
  prev: "queue",
  selectedJobId: null,
  open: (id) => set((s) => ({ selectedJobId: id, view: "job", prev: s.view })),
  // Задачі більше немає — на її сторінці нема чого показувати.
  clear: () => set({ selectedJobId: null, view: "queue", prev: "queue" }),
  show: (view) => set((s) => (s.view === view ? s : { view, prev: s.view })),
  back: () => set((s) => ({ view: s.prev, prev: s.view })),
}));

export const useSelectedJobId = () => useWorkspace((s) => s.selectedJobId);
export const useView = () => useWorkspace((s) => s.view);
