import { create } from "zustand";

/**
 * Що зараз на екрані.
 *
 * Єдиний по-справжньому глобальний стан інтерфейсу: який екран відкрито і яку
 * задачу на ньому вибрано. Його читають і список ліворуч, і вся права колонка,
 * тож тримати це в `useState` кореневого компонента означало б перемальовувати
 * обидві щоразу.
 *
 * Замість маршрутизатора — одне поле: екранів три, і жоден із них не має
 * стану, який хотілося б покласти в адресу.
 */

export type View = "jobs" | "music" | "thumbs";

type Workspace = {
  view: View;
  selectedJobId: string | null;
  select: (id: string) => void;
  clear: () => void;
  show: (view: View) => void;
};

export const useWorkspace = create<Workspace>((set) => ({
  view: "jobs",
  selectedJobId: null,
  select: (id) => set({ selectedJobId: id }),
  clear: () => set({ selectedJobId: null }),
  show: (view) => set({ view }),
}));

export const useSelectedJobId = () => useWorkspace((s) => s.selectedJobId);
export const useView = () => useWorkspace((s) => s.view);
