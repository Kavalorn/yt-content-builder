import { create } from "zustand";

/**
 * Що зараз на екрані.
 *
 * Єдиний по-справжньому глобальний стан інтерфейсу: яку задачу відкрито.
 * Його читають і список ліворуч, і вся права колонка, тож тримати його в
 * `useState` кореневого компонента означало б перемальовувати обидві щоразу.
 */

type Workspace = {
  selectedJobId: string | null;
  select: (id: string) => void;
  clear: () => void;
};

export const useWorkspace = create<Workspace>((set) => ({
  selectedJobId: null,
  select: (id) => set({ selectedJobId: id }),
  clear: () => set({ selectedJobId: null }),
}));

export const useSelectedJobId = () => useWorkspace((s) => s.selectedJobId);
