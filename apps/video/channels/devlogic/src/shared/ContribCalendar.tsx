import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, mixHex } from "./theme";

const rnd = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A GitHub contribution calendar: 53 week columns × 7 day rows, each cell
 * shaded by how much happened that day — the picture every developer already
 * reads at a glance, which is why the claim lands without a legend.
 *
 * `CalendarStrip` is months in a row, `DailyRuns` one row of scheduled runs
 * and `DayStrip` one month: none of them is the year-as-a-grid where empty
 * weekdays are the story. Here `empty` weekdays (Mon–Fri, chosen by `seed`)
 * are drawn as empty cells with an outline in `emptyColor`; between `fillAt`
 * and `fillAt + fillOver` they fill in one by one until `emptyTo` remain.
 * `until` ends the recorded part of the year — later cells are the future,
 * drawn as faint outlines. `heat` → `heatTo` (at `heatAt`) darkens the
 * ordinary days, for "a typical day got busier". The shading is a seeded
 * pattern; only the empty-day counts are meant as figures.
 */
export const ContribCalendar: React.FC<{
  weeks?: number;
  empty: number;
  emptyTo?: number;
  fillAt?: number;
  fillOver?: number;
  /** Day index (0-based, week-major) of the last recorded day. */
  until?: number;
  untilAt?: number;
  heat?: number;
  heatTo?: number;
  heatAt?: number;
  months?: string[];
  cell?: number;
  gap?: number;
  accent?: string;
  emptyColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  weeks = 53,
  empty,
  emptyTo,
  fillAt = 0,
  fillOver = 60,
  until,
  untilAt = 0,
  heat = 0.35,
  heatTo,
  heatAt = 0,
  months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  cell = 24,
  gap = 5,
  accent = C.neon,
  emptyColor = C.danger,
  seed = 7,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const ease = (f: number, d: number) =>
    interpolate(frame, [f, f + Math.max(1, d)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const total = weeks * 7;
  const cutoff = until !== undefined && frame >= untilAt ? until : total - 1;
  const cutIn = until !== undefined ? ease(untilAt, 14) : 0;

  // The empty weekdays, in a stable order; the first ones fill first.
  const weekdays = Array.from({ length: total }, (_, i) => i).filter((i) => i % 7 >= 1 && i % 7 <= 5);
  const order = [...weekdays].sort((a, b) => rnd(a, seed) - rnd(b, seed));
  const pool = order.filter((i) => until === undefined || i <= until).slice(0, empty);
  const fillN = emptyTo !== undefined ? empty - emptyTo : 0;
  const filled = Math.floor(
    interpolate(frame, [fillAt, fillAt + fillOver], [0, fillN], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );
  const zeroSet = new Set(pool.slice(filled));
  const justFilled = new Map(pool.slice(0, filled).map((i, k) => [i, fillAt + (k / Math.max(1, fillN)) * fillOver]));
  const h = heatTo !== undefined ? interpolate(ease(heatAt, 30), [0, 1], [heat, heatTo]) : heat;
  const pitch = cell + gap;

  return (
    <div style={{ position: "relative", width: 60 + weeks * pitch, height: 40 + 7 * pitch, ...style }}>
      {months.map((m, k) => (
        <div
          key={m}
          style={{
            position: "absolute",
            left: 60 + Math.round((k * weeks) / 12) * pitch,
            top: 0,
            fontFamily: F.mono,
            fontSize: 17,
            color: C.gray,
            opacity: ease(delay, 12),
          }}
        >
          {m}
        </div>
      ))}
      {["Mon", "Wed", "Fri"].map((d, k) => (
        <div key={d} style={{ position: "absolute", left: 0, top: 40 + (1 + k * 2) * pitch + 2, fontFamily: F.mono, fontSize: 16, color: C.gray }}>
          {d}
        </div>
      ))}
      <svg width={weeks * pitch} height={7 * pitch} style={{ position: "absolute", left: 60, top: 40 }}>
        {Array.from({ length: total }).map((_, i) => {
          const w = Math.floor(i / 7);
          const d = i % 7;
          const x = w * pitch;
          const y = d * pitch;
          const show = ease(delay + w * 0.6, 10);
          if (show <= 0) return null;
          const future = i > cutoff;
          if (future) {
            return (
              <rect key={i} x={x} y={y} width={cell} height={cell} rx={4} fill="none" stroke={C.gray} strokeOpacity={0.12 + 0.1 * (1 - cutIn)} />
            );
          }
          if (zeroSet.has(i)) {
            return (
              <rect key={i} x={x + 1} y={y + 1} width={cell - 2} height={cell - 2} rx={4} fill={C.bgDeep} stroke={emptyColor} strokeWidth={2} opacity={show} />
            );
          }
          const weekend = d === 0 || d === 6;
          const v = weekend ? rnd(i, seed + 4) * 0.5 : Math.min(1, 0.2 + rnd(i, seed + 5) * 0.55 + h * 0.6);
          const fillT = justFilled.get(i);
          const pop = fillT !== undefined ? ease(fillT, 6) : 1;
          const color = weekend && v < 0.12 ? C.panel : mixHex(C.teal, accent, v);
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={cell}
              height={cell}
              rx={4}
              fill={color}
              fillOpacity={(weekend ? 0.55 : 0.35 + v * 0.65) * show}
              stroke={fillT !== undefined ? accent : "none"}
              strokeOpacity={1 - pop * 0.6}
              opacity={fillT !== undefined ? 0.3 + pop * 0.7 : 1}
            />
          );
        })}
      </svg>
    </div>
  );
};
