"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * «Читати цілком» біля поля «Референси»: «10 назв» і оцінка назви показують
 * моделі статті повністю, а не уривками.
 *
 * Це налаштування, а не властивість відео: хто раз попросив читати цілком,
 * просить це й на наступному. Тому воно живе у вкладці, а не в чернетці.
 */
export const useFullRefs = create<{ full: boolean; setFull: (full: boolean) => void }>()(
  persist((set) => ({ full: false, setFull: (full) => set({ full }) }), { name: "ycb.refs-full" }),
);
