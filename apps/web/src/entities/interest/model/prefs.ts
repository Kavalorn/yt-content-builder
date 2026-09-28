import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { InterestSource } from "@/shared/api";
import { SERIES_COLORS, SOURCES, WEEK_OPTIONS } from "./view";

/**
 * Що стоїть на графіку інтересу: джерело, період, масштаб і вибрані теми.
 *
 * У браузері, як і фільтри дошки: сюди повертаються з тим самим питанням —
 * «як там мої п'ять тем», — і ставити його щоразу заново нема сенсу.
 *
 * Колір належить темі, а не місцю в списку. Зняли одну з трьох — дві інші
 * лишаються своїх кольорів; інакше після кожного кліку треба було б заново
 * вчити, яка лінія чия.
 */

export const MAX_PICKED = SERIES_COLORS.length;

/** Скільки тем стоїть на графіку, поки людина нічого не вибирала. */
const DEFAULT_PICKED = 3;

export type InterestScale = "abs" | "index";

export type Picked = { id: number; slot: number };

type Saved = {
  source: InterestSource;
  weeks: number;
  scale: InterestScale;
  /** `null` — ще не вибирали: на графіку перші теми списку. */
  picked: number[] | null;
  /** Колір теми — номер у `SERIES_COLORS`. */
  slots: Record<string, number>;
};

type InterestPrefs = Saved & {
  setSource: (source: InterestSource) => void;
  setWeeks: (weeks: number) => void;
  setScale: (scale: InterestScale) => void;
  /** Зняти або поставити тему на графік. `current` — те, що на ньому зараз. */
  toggle: (id: number, current: Picked[]) => void;
  /**
   * Показати тему на графіку, хай би що там стояло: повний графік віддає
   * найстарішу. З джерелом — тим, чиє число людина щойно бачила на позначці.
   */
  focus: (id: number, source?: InterestSource | null) => void;
};

const WEEKS = WEEK_OPTIONS.map((o) => Number(o.value));

/**
 * Вибрані теми з кольорами — серед тих, що є.
 *
 * Тема, якої вже немає (прибрали, перемкнули канал), просто випадає; тема без
 * кольору бере найменший вільний.
 */
export function pickedOf(prefs: Pick<Saved, "picked" | "slots">, topicIds: number[]): Picked[] {
  const known = new Set(topicIds);
  const ids = (prefs.picked ?? topicIds.slice(0, DEFAULT_PICKED)).filter((id) => known.has(id)).slice(0, MAX_PICKED);

  const taken = new Set<number>();
  const out: Picked[] = ids.map((id) => {
    const slot = prefs.slots[String(id)];
    if (slot === undefined || slot >= MAX_PICKED || taken.has(slot)) return { id, slot: -1 };
    taken.add(slot);
    return { id, slot };
  });
  for (const p of out) {
    if (p.slot >= 0) continue;
    let free = 0;
    while (taken.has(free)) free += 1;
    p.slot = free;
    taken.add(free);
  }
  return out;
}

const save = (list: Picked[]): Pick<Saved, "picked" | "slots"> => ({
  picked: list.map((p) => p.id),
  slots: Object.fromEntries(list.map((p) => [String(p.id), p.slot])),
});

const withTopic = (id: number, current: Picked[]): Picked[] => {
  const taken = new Set(current.map((p) => p.slot));
  let free = 0;
  while (taken.has(free)) free += 1;
  return [...current, { id, slot: free }];
};

export const useInterestPrefs = create<InterestPrefs>()(
  persist(
    (set) => ({
      source: "wiki",
      weeks: 52,
      scale: "abs",
      picked: null,
      slots: {},
      setSource: (source) => set({ source: SOURCES.includes(source) ? source : "wiki" }),
      setWeeks: (weeks) => set({ weeks: WEEKS.includes(weeks) ? weeks : 52 }),
      setScale: (scale) => set({ scale: scale === "index" ? "index" : "abs" }),
      toggle: (id, current) => {
        if (current.some((p) => p.id === id)) set(save(current.filter((p) => p.id !== id)));
        else if (current.length < MAX_PICKED) set(save(withTopic(id, current)));
      },
      focus: (id, source) =>
        set((s) => {
          const shown = source && SOURCES.includes(source) ? { source } : {};
          // Типовий вибір ще не записаний — тоді на графіку лише ця тема.
          const current = s.picked ? pickedOf(s, s.picked) : [];
          if (current.some((p) => p.id === id)) return shown;
          return { ...shown, ...save(withTopic(id, current.length < MAX_PICKED ? current : current.slice(1))) };
        }),
    }),
    {
      name: "ycb.interest",
      partialize: ({ source, weeks, scale, picked, slots }): Saved => ({ source, weeks, scale, picked, slots }),
      // Збережене раніше джерело могло зникнути (так пішов npm) — тоді графік на Вікіпедії.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<Saved>;
        return { ...current, ...s, source: s.source && SOURCES.includes(s.source) ? s.source : current.source };
      },
    },
  ),
);
