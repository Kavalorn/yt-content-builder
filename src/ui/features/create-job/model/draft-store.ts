import { create } from "zustand";
import type { MusicMode, StepKey, StepMode } from "@/shared/api";

/**
 * Чернетка нового відео.
 *
 * Форма переживає перемикання задач у списку: людина набирає опис, іде
 * подивитись на попередній прогін і повертається. У `useState` це втрачалось
 * би на кожному кліку.
 *
 * Порожнє поле означає «як у конфігу»: голос, режими кроків, модель і глибина
 * тут `null`, поки їх свідомо не змінили. Через це форма не має жодного
 * ефекту, який підтягує серверні дефолти в локальний стан і тим самим
 * перетворює їх на копію, що застаріває.
 */

export type Draft = {
  title: string;
  description: string;
  minutes: number;
  voice: string | null;
  musicMode: MusicMode;
  modes: Partial<Record<StepKey, StepMode>>;
  model: string | null;
  effort: string | null;
};

const EMPTY: Draft = {
  title: "",
  description: "",
  minutes: 20,
  voice: null,
  musicMode: "pick",
  modes: {},
  model: null,
  effort: null,
};

type DraftStore = Draft & {
  patch: (patch: Partial<Draft>) => void;
  setStepMode: (key: StepKey, mode: StepMode) => void;
  reset: () => void;
};

export const useDraft = create<DraftStore>((set) => ({
  ...EMPTY,
  patch: (patch) => set(patch),
  setStepMode: (key, mode) => set((s) => ({ modes: { ...s.modes, [key]: mode } })),
  reset: () => set(EMPTY),
}));
