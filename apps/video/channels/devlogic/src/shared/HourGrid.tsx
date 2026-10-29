import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

const rnd = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * When the work happens: weekday rows × hour-of-day columns, one dot per
 * cell, its size the amount of activity — the punch-card chart engineering
 * analytics tools draw from commit timestamps. The working-hours band is
 * drawn as a box, so the claim "more of it now lands outside the box" is a
 * thing the viewer sees rather than reads.
 *
 * `TimeRuler` and `ScheduleLanes` lay one day out in a line and cannot hold a
 * week's rhythm; `SpikeRaster` is units firing over time, with no notion of
 * office hours. Here `grow` (at `growAt`) swells the in-hours dots — more
 * output — and `spill` (at `spillAt`) adds activity outside the band in
 * `spillColor`, so "output went up" and "it leaked out of hours" can be told
 * as two separate beats on the same grid. Activity is a seeded pattern, not
 * data: the chart is the shape of the claim, the figure goes beside it.
 */
export const HourGrid: React.FC<{
  rows?: string[];
  /** Working hours, [start, end) in hours. */
  band?: [number, number];
  bandLabel?: string;
  /** Rows (indices) that are working days. */
  workdays?: number[];
  grow?: number;
  growAt?: number;
  spill?: number;
  spillAt?: number;
  cell?: number;
  accent?: string;
  spillColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  rows = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  band = [9, 18],
  bandLabel = "working hours",
  workdays = [0, 1, 2, 3, 4],
  grow = 0,
  growAt = 0,
  spill = 0,
  spillAt = 0,
  cell = 40,
  accent = C.neon,
  spillColor = C.danger,
  seed = 3,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const ease = (f: number, d: number) =>
    interpolate(frame, [f, f + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const enter = ease(delay, 20);
  const g = grow * ease(growAt, 24);
  const labelW = 90;
  const W = labelW + cell * 24;
  const H = cell * rows.length;
  const bandIn = ease(delay + 10, 16);

  return (
    <div style={{ position: "relative", width: W, height: H + 70, opacity: enter, ...style }}>
      <svg width={W} height={H + 70} style={{ position: "absolute", left: 0, top: 0 }}>
        {rows.map((_, ri) =>
          workdays.includes(ri) ? null : (
            <rect key={ri} x={labelW} y={ri * cell} width={cell * 24} height={cell} fill={C.panel} fillOpacity={0.35} />
          ),
        )}
        <rect
          x={labelW + band[0] * cell}
          y={-6}
          width={(band[1] - band[0]) * cell}
          height={Math.max(...workdays) * cell + cell + 12}
          rx={12}
          fill={accent}
          fillOpacity={0.06 * bandIn}
          stroke={accent}
          strokeOpacity={0.6 * bandIn}
          strokeWidth={2}
          strokeDasharray="8 6"
        />
        {rows.map((_, ri) =>
          Array.from({ length: 24 }).map((__, h) => {
            const i = ri * 24 + h;
            const work = workdays.includes(ri);
            const inside = work && h >= band[0] && h < band[1];
            const base = inside ? 0.45 + rnd(i, seed) * 0.4 : (work ? 0.04 : 0.02) + rnd(i, seed) * 0.08;
            const near = !inside && (h >= band[0] - 3 && h < band[1] + 5);
            const extra = inside ? 0 : spill * ease(spillAt + Math.floor(rnd(i, seed + 1) * 30), 12) * (near || !work ? 0.35 + rnd(i, seed + 2) * 0.5 : 0.1 * rnd(i, seed + 3));
            const v = inside ? base * (1 + g * 0.45) : base + extra;
            const rad = Math.sqrt(Math.min(1.2, v)) * cell * 0.42;
            const at = delay + 6 + h * 0.8;
            const show = ease(at, 10);
            const col = inside ? accent : extra > 0.08 ? spillColor : C.gray;
            return (
              <circle
                key={i}
                cx={labelW + h * cell + cell / 2}
                cy={ri * cell + cell / 2}
                r={Math.max(1.5, rad) * show}
                fill={col}
                fillOpacity={inside ? 0.85 : extra > 0.08 ? 0.9 : 0.4}
              />
            );
          }),
        )}
        {[0, 6, band[0], 12, band[1], 24].map((h) => (
          <text key={h} x={labelW + h * cell} y={H + 34} textAnchor="middle" fill={h === band[0] || h === band[1] ? accent : C.gray} fontFamily={F.mono} fontSize={18}>
            {`${String(h).padStart(2, "0")}:00`}
          </text>
        ))}
      </svg>
      {rows.map((d, ri) => (
        <div
          key={d}
          style={{
            position: "absolute",
            left: 0,
            top: ri * cell,
            height: cell,
            display: "flex",
            alignItems: "center",
            fontFamily: F.mono,
            fontSize: 18,
            color: C.gray,
          }}
        >
          {d}
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          left: labelW + band[0] * cell,
          width: (band[1] - band[0]) * cell,
          top: H + 46,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 17,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: accent,
          opacity: bandIn,
        }}
      >
        {bandLabel}
      </div>
    </div>
  );
};
