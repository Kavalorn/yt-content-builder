/**
 * The one calendar this film argues on, shared so that the strip in act 3 and
 * the strip in act 6 are the same object: same first cell, same width, same
 * position for "now". A forecast redrawn on a different axis reads as a
 * different forecast, and the whole close depends on the viewer recognising
 * that the relief lands just past the squeeze they were shown earlier.
 */
export const CAL_FROM = { year: 2025, month: 1 };
export const CAL_MONTHS = 48;

/** Month index of the present. 2025-01 is zero. */
export const NOW = 20;

/** Exclusive end of 2027 — where the forecast squeeze runs out. */
export const END_2027 = 36;
