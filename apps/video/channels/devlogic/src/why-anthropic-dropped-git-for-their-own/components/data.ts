/**
 * The two charts this film redraws from the Anthropic engineering post.
 *
 * Published anchors are exact: May 2026 averaged ≈2,500 merges a day, Sep 9
 * took 30,401, the y-axis runs to 35,000, a late-July dip is labelled "Quiet
 * week", pull requests give way to Antique change requests over June, and the
 * Scion/Antique codebases took 12,257 changes in total with the tallest week
 * just under 1,600 in early September. The day-to-day values between those
 * anchors are interpolated to the published shape, not read off the source —
 * which is why the chart's caption says "redrawn".
 */

const noise = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Jan 1 2026 is a Thursday; index 0 = Jan 1. */
const DAY0_WEEKDAY = 4;
export const PEAK_DAY = 251; // Sep 9
const LAST_DAY = 253; // Sep 11

/** Weekday level anchors (day index → merges), interpolated geometrically. */
const LEVEL: [number, number][] = [
  [0, 1750],
  [45, 2000],
  [73, 2300],
  [104, 2700],
  [134, 3000],
  [165, 4800],
  [195, 9200],
  [226, 17500],
  [251, 29500],
  [253, 30000],
];

const levelAt = (d: number) => {
  for (let k = 0; k < LEVEL.length - 1; k++) {
    const [d0, v0] = LEVEL[k];
    const [d1, v1] = LEVEL[k + 1];
    if (d <= d1) {
      const t = (d - d0) / (d1 - d0);
      return v0 * Math.pow(v1 / v0, t);
    }
  }
  return LEVEL[LEVEL.length - 1][1];
};

export const DAILY: number[] = Array.from({ length: LAST_DAY + 1 }, (_, d) => {
  if (d === PEAK_DAY) return 30401;
  const wd = (DAY0_WEEKDAY + d) % 7;
  const weekend = wd === 0 || wd === 6;
  const quiet = d >= 200 && d <= 206 ? 0.55 : 1;
  const v = levelAt(d) * (weekend ? 0.38 : 0.9 + noise(d) * 0.18) * quiet;
  return Math.round(Math.min(v, 29700));
});

/** Fraction of each day merged as an Antique change request: zero before
 * June, all of it by July. */
export const DAILY_SHARE: number[] = DAILY.map((_, d) => {
  const t = Math.max(0, Math.min(1, (d - 151) / 29));
  return t * t * (3 - 2 * t);
});

export const DAILY_MONTHS = [
  { index: 0, label: "Jan" },
  { index: 31, label: "Feb" },
  { index: 59, label: "Mar" },
  { index: 90, label: "Apr" },
  { index: 120, label: "May" },
  { index: 151, label: "Jun" },
  { index: 181, label: "Jul" },
  { index: 212, label: "Aug" },
  { index: 243, label: "Sep" },
];

export const QUIET_WEEK_DAY = 203;
export const MAY_MID_DAY = 134;

/** Changes to the Scion and Antique codebases per week, week of Jan 5 → week
 * of Sep 7 2026. Sums to 12,257. */
export const WEEKLY: number[] = [
  0, 1, 3, 4, 0, 1, 2, 5, 12, 17, 28, 37, 49, 58, 74, 109, 130, 140, 182, 186, 228, 248,
  334, 355, 382, 524, 531, 529, 705, 773, 924, 793, 898, 1074, 1359, 1562,
];

export const WEEKLY_SHARE: number[] = WEEKLY.map((_, w) => {
  const t = Math.max(0, Math.min(1, (w - 21) / 5));
  return t * t * (3 - 2 * t);
});

export const WEEKLY_MONTHS = [
  { index: 0, label: "Jan" },
  { index: 4, label: "Feb" },
  { index: 8, label: "Mar" },
  { index: 13, label: "Apr" },
  { index: 17, label: "May" },
  { index: 21, label: "Jun" },
  { index: 26, label: "Jul" },
  { index: 30, label: "Aug" },
  { index: 35, label: "Sep" },
];
