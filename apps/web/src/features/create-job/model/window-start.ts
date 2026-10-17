import { useUsagePanel } from "@/entities/usage";

/** Запас після скидання: вікно скидається за годинником Claude, а не нашим. */
export const AFTER_RESET_MS = 10 * 60_000;

/**
 * Типова година відкладеного старту — за 10 хвилин після того, як скинеться
 * п'ятигодинне вікно підписки Claude.
 *
 * `null` — вікна не видно: ще жодного виклику Claude або воно вже скинулось.
 * Нове вікно відкриється першим же викликом, тож і його кінця ще немає.
 */
export function useWindowStart(now: number): { resetsAt: number; startAt: number } | null {
  const { data } = useUsagePanel();
  const five = data?.claude.fiveHour;
  if (!five || five.reset || five.resetsAt <= now) return null;
  return { resetsAt: five.resetsAt, startAt: five.resetsAt + AFTER_RESET_MS };
}

/** Найближча «кругла» година через 10 хвилин — коли вікна немає й чекати нічого. */
export function soonStart(now: number): number {
  const step = 5 * 60_000;
  return Math.ceil((now + AFTER_RESET_MS) / step) * step;
}
