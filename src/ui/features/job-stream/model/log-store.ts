import { create } from "zustand";
import type { LogEvent } from "@/shared/api";

/**
 * Журнал кроків.
 *
 * Єдине місце в інтерфейсі, де стан не серверний і не похідний: події
 * приходять потоком і склеюються в стрічку, якої на сервері як цілого не існує
 * — там вона розмазана між таблицею подій і живою підпискою.
 *
 * Тримається по задачах і обрізається зверху: годинний прогін дає десятки
 * тисяч рядків, а прокручують від сили останню тисячу.
 */

const LIMIT = 4000;
const EMPTY: LogEvent[] = [];

type LogState = {
  byJob: Record<string, LogEvent[]>;
  append: (jobId: string, events: LogEvent | LogEvent[]) => void;
  reset: (jobId: string) => void;
};

export const useLogStore = create<LogState>((set) => ({
  byJob: {},

  /*
   * Пачка й одна подія — той самий вхід навмисно.
   *
   * Історію сервер віддає цілком, а живі рядки — по одному, і різниця між ними
   * лише в довжині масиву. Окремий `appendMany` означав би два майже однакові
   * шматки з тією самою перевіркою на дублі; тут вона одна.
   */
  append: (jobId, events) =>
    set((state) => {
      const current = state.byJob[jobId] ?? EMPTY;
      const incoming = Array.isArray(events) ? events : [events];

      // Події приходять за зростанням id, а після обриву звʼязку сервер віддає
      // хвіст наново. Без цієї перевірки та сама година прогону лягала в
      // стрічку вдруге.
      const last = current[current.length - 1];
      const fresh = last ? incoming.filter((e) => e.id > last.id) : incoming;
      if (fresh.length === 0) return state;

      const next = [...current, ...fresh];
      return {
        byJob: {
          ...state.byJob,
          [jobId]: next.length > LIMIT ? next.slice(-LIMIT) : next,
        },
      };
    }),

  reset: (jobId) =>
    set((state) => ({ byJob: { ...state.byJob, [jobId]: EMPTY } })),
}));

export const useJobLog = (jobId: string) =>
  useLogStore((s) => s.byJob[jobId] ?? EMPTY);
