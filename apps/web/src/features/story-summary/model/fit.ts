/**
 * Оцінка під канал — словами й кольором.
 *
 * Число саме по собі нічого не каже: «6» — це добре чи погано? Тому поруч
 * завжди підпис, і межі в нього ті самі, якими модель просили оцінювати:
 * 10 — рівно тема каналу, 7 — близько, 4 — поруч, 0 — не про те.
 *
 * Колір несе лише рівень, а не зміст: сам підпис лишається звичайним текстом,
 * і без кольору (друк, дальтонізм) усе читається так само.
 */

import type { StoryAccessKind, StoryFit } from "@/shared/api";

export const FIT_MAX = 10;

export type FitLevel = "match" | "close" | "near" | "off";

export const fitLevel = (score: number): FitLevel =>
  score >= 8 ? "match" : score >= 6 ? "close" : score >= 4 ? "near" : "off";

export const FIT_LABEL: Record<FitLevel, string> = {
  match: "рівно в тему каналу",
  close: "близько до теми",
  near: "поруч із темою",
  off: "не про те",
};

/**
 * Вірусність — та сама шкала 0–10 з тими самими межами рівнів, тож кольори
 * спільні; свої лише підписи: тут міряють не тему, а скільки людей шукатиме.
 */
export const VIRAL_LABEL: Record<FitLevel, string> = {
  match: "може вистрілити",
  close: "помітна новина",
  near: "нішева",
  off: "без зачепки",
};

/** Доступність — не шкала, а вид: чи можна спробувати руками вже сьогодні. */
export const ACCESS_LABEL: Record<StoryAccessKind, string> = {
  now: "є руками",
  announced: "лише анонс",
  rumor: "чутки",
  none: "не продукт",
};

/** Плашка доступності: «є руками» — як «рівно в тему», чутки — як застереження. */
export const ACCESS_CHIP: Record<StoryAccessKind, string> = {
  now: "border-success/40 bg-success/10",
  announced: "border-border bg-muted/40",
  rumor: "border-warning/40 bg-warning/10",
  none: "border-border text-muted-foreground",
};

/** Оцінка є, а вірусності чи доступності — ні: зроблена ще до них або модель їх не дала. */
export const fitIncomplete = (fit: StoryFit | null | undefined): boolean =>
  Boolean(fit) && (fit!.viral === null || fit!.access === null);

/** Заповнена частина шкали. */
export const FIT_FILL: Record<FitLevel, string> = {
  match: "bg-success",
  close: "bg-success/70",
  near: "bg-warning",
  off: "bg-muted-foreground/50",
};

/** Кнопка з оцінкою в рядку новини: тло й рамка — рівень, цифра — звичайним чорнилом. */
export const FIT_CHIP: Record<FitLevel, string> = {
  match: "border-success/40 bg-success/10",
  close: "border-success/25 bg-success/5",
  near: "border-warning/40 bg-warning/10",
  off: "border-border bg-muted/40",
};
