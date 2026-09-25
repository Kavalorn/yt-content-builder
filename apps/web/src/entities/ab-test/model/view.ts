import type { AbTest } from "@/shared/api";

/**
 * A/B-тест очима панелі: літери варіантів і стан одним рядком.
 *
 * Сам тест іде в YouTube Studio, і API про нього мовчить. Тому стан тут — не
 * «що показує YouTube», а те, що ми про тест знаємо: чи сказала людина, що
 * запустила його, і що лишилось на відео, коли він мав скінчитись.
 */

export const LETTERS = ["A", "B", "C"] as const;

export const letterOf = (i: number): string => LETTERS[i] ?? String(i + 1);

export type AbPhase = "ready" | "running" | "decided";

export const phaseOf = (test: AbTest): AbPhase =>
  test.decidedAt !== null ? "decided" : test.launchedAt !== null ? "running" : "ready";

/** Дата коротко й однозначно — «8 жовт.». */
export const shortDay = (at: number): string =>
  new Date(at).toLocaleDateString("uk-UA", { day: "numeric", month: "short" });

/** Чи тестувались назви: хоч один варіант має свою, а не «як у A». */
export const titlesTested = (test: AbTest): boolean => test.titles.slice(1).some((t) => t !== "");

/**
 * Що лишилось на відео — словами.
 *
 * «Не з набору» — чесна відповідь, коли на відео стоїть щось, чого ми не
 * давали: людина поставила в Studio свою мініатюру чи переписала назву. Про
 * назву — лише коли їх тестували: у тесті самих мініатюр назва одна на всіх.
 */
export function keptLine(test: AbTest): string {
  const parts: string[] = [];
  if (test.thumbs.length > 1) {
    parts.push(test.keptThumb === null ? "мініатюра не з набору" : `мініатюра ${letterOf(test.keptThumb)}`);
  }
  if (titlesTested(test)) {
    parts.push(test.keptTitle === null ? "назва не з набору" : `назва ${letterOf(test.keptTitle)}`);
  }
  return parts.join(", ");
}

/** Стан одним рядком — для списку тестів. */
export function phaseLine(test: AbTest): string {
  switch (phaseOf(test)) {
    case "decided":
      return `лишились: ${keptLine(test)}`;
    case "running":
      return test.dueAt ? `іде, підсумок ${shortDay(test.dueAt)}` : "іде";
    default:
      return "не запущено";
  }
}
