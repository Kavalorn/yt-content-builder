/**
 * One geometry for every calendar in the film.
 *
 * The strip is the spine of this video: it opens act 1, carries the six-month
 * gap in act 3, and comes back in act 8 with a "you are here" head on it. All
 * three only read as the same object if the span never changes, so the span
 * lives here and no scene is allowed to pick its own.
 *
 * Middle of 2025 → December 2027, exactly as the narration describes it.
 */
export const CAL_FROM = { year: 2025, month: 7 } as const;
export const CAL_MONTHS = 30;

/** Absolute month → position on the strip. `month` is 1-based. */
export const cal = (year: number, month: number) =>
  (year - CAL_FROM.year) * 12 + (month - CAL_FROM.month);
