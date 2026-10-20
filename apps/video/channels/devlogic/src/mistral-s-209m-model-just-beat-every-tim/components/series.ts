/** Deterministic 0…1 noise from an integer seed — same frame, same picture. */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A believable sensor-style series: trend + season + noise, normalised into
 * `[lo, hi]`. Generate history and future in one go and split it, so the
 * forecast continues the same signal.
 */
export const makeSeries = ({
  n,
  seed = 1,
  trend = 0.25,
  season = 0.2,
  period = 14,
  noise = 0.05,
  lo = 0.22,
  hi = 0.78,
}: {
  n: number;
  seed?: number;
  trend?: number;
  season?: number;
  period?: number;
  noise?: number;
  lo?: number;
  hi?: number;
}) => {
  const raw = Array.from({ length: n }, (_, i) => {
    const t = i / Math.max(1, n - 1);
    return (
      trend * t +
      season * Math.sin((i / period) * Math.PI * 2 + seed) +
      0.5 * season * Math.sin((i / (period * 0.37)) * Math.PI * 2 + seed * 2) +
      noise * (rand(seed * 1000 + i) - 0.5) * 2
    );
  });
  const min = Math.min(...raw);
  const max = Math.max(...raw);
  return raw.map((v) => lo + ((v - min) / Math.max(1e-9, max - min)) * (hi - lo));
};

/** History up to and including index `now`, and everything after it. */
export const splitAt = (s: number[], now: number) => ({
  history: s.slice(0, now + 1),
  future: s.slice(now + 1),
});

/** Smooth a series with a centred moving average — a "median forecast" look. */
export const smooth = (s: number[], k = 2) =>
  s.map((_, i) => {
    let sum = 0;
    let c = 0;
    for (let j = i - k; j <= i + k; j++) {
      if (j >= 0 && j < s.length) {
        sum += s[j];
        c++;
      }
    }
    return sum / c;
  });

/** SVG path through `values` (0…1, 1 = top) inside a `w × h` box. */
export const sparkPath = (values: number[], w: number, h: number) =>
  values
    .map((v, i) => `${i ? "L" : "M"} ${((i / Math.max(1, values.length - 1)) * w).toFixed(1)} ${((1 - v) * h).toFixed(1)}`)
    .join(" ");
