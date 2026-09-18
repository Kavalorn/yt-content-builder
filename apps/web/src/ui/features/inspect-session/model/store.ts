import { create } from "zustand";

/**
 * Яку стрічку зараз читають.
 *
 * Стан спільний на всю праву колонку: кнопки відкриття стоять поруч із
 * таблицею витрат, а сам перегляд розгортається під нею. Тримати це в
 * компоненті таблиці означало б, що вона знає про пристрій перегляду.
 */

type Inspect = {
  sessionId: string | null;
  toggle: (id: string) => void;
  close: () => void;
};

export const useInspectedSession = create<Inspect>((set) => ({
  sessionId: null,
  toggle: (id) => set((s) => ({ sessionId: s.sessionId === id ? null : id })),
  close: () => set({ sessionId: null }),
}));
