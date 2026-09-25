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
