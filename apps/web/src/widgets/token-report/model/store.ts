import { create } from "zustand";

/** Панель витрат розгорнута — стан на всю праву колонку, не на один компонент. */
export const useTokenReport = create<{ open: boolean; toggle: () => void }>((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
}));
