import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/** A day-by-day measurement: `base` plus seeded noise of `amp`, with an
 * optional permanent step of `drop` from day `stepAt` on. */
export const noisy = (
  n: number,
  base: number,
  amp: number,
  seed: string,
  step?: { at: number; drop: number },
) =>
  Array.from({ length: n }, (_, i) => {
    const v = base + (random(`${seed}-${i}`) * 2 - 1) * amp;
    return step && i >= step.at ? v - step.drop : v;
  });

export type TraceLine = {
  value: number;
  /** Value at `to`, for a sloped line; defaults to `value`. */
  valueTo?: number;
  from?: number;
  to?: number;
  color?: string;
  dashed?: boolean;
  at?: number;
  label?: string;
};

/**
 * One series of daily readings, drawn as dots joined by a thin line, over a
 * plain 0…1 plot. `lines` are horizontal reference segments (a mean, a fitted
 * "trend") that draw in on their own frame; `marker` is a vertical rule on a
 * day — the moment something was changed on purpose.
 */
export const DailyTrace: React.FC<{
  values: number[];
  min?: number;
  max?: number;
  width?: number;
  height?: number;
  color?: string;
  drawAt?: number;
  drawDuration?: number;
  lines?: TraceLine[];
  marker?: { day: number; label?: string; at?: number; color?: string };
  label?: string;
  labelColor?: string;
  dim?: number;
  style?: React.CSSProperties;
}> = ({
  values,
  min = 0,
  max = 1,
  width = 1400,
  height = 300,
  color = C.neon,
  drawAt = 0,
  drawDuration = 40,
  lines = [],
  marker,
  label,
  labelColor,
  dim = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const n = values.length;
  const padX = 24;
  const x = (i: number) => padX + (i / Math.max(1, n - 1)) * (width - padX * 2);
  const y = (v: number) => height - ((v - min) / (max - min)) * height;
  const shown = interpolate(frame, [drawAt, drawAt + drawDuration], [0, n], clamp);
  const pts = values
    .slice(0, Math.max(1, Math.ceil(shown)))
    .map((v, i) => `${x(i)},${y(v)}`)
    .join(" ");

  return (
    <div style={{ position: "relative", width, height, opacity: 1 - dim * 0.7, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <line x1={0} x2={width} y1={height} y2={height} stroke={`${C.gray}55`} strokeWidth={2} />
        {marker ? (
          <line
            x1={x(marker.day)}
            x2={x(marker.day)}
            y1={-20}
            y2={height}
            stroke={marker.color ?? C.danger}
            strokeWidth={3}
            strokeDasharray="8 8"
            opacity={interpolate(frame, [marker.at ?? 0, (marker.at ?? 0) + 12], [0, 1], clamp)}
          />
        ) : null}
        {shown > 0 ? (
          <polyline points={pts} fill="none" stroke={`${color}77`} strokeWidth={2.5} />
        ) : null}
        {values.map((v, i) => {
          const o = Math.max(0, Math.min(1, shown - i));
          return o > 0 ? <circle key={i} cx={x(i)} cy={y(v)} r={7} fill={color} opacity={o} /> : null;
        })}
        {lines.map((l, i) => {
          const at = l.at ?? drawAt + drawDuration;
          const e = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });
          const x1 = x(l.from ?? 0);
          const x2 = x(l.to ?? n - 1);
          const y1 = y(l.value);
          const y2 = y(l.valueTo ?? l.value);
          return (
            <line
              key={i}
              x1={x1}
              x2={x1 + (x2 - x1) * e}
              y1={y1}
              y2={y1 + (y2 - y1) * e}
              stroke={l.color ?? C.white}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={l.dashed ? "14 12" : undefined}
              opacity={e}
            />
          );
        })}
      </svg>
      {lines.map((l, i) =>
        l.label ? (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x(l.to ?? n - 1) + 18,
              top: y(l.valueTo ?? l.value),
              translate: "0px -50%",
              fontFamily: F.bold,
              fontSize: 24,
              color: l.color ?? C.white,
              whiteSpace: "nowrap",
              opacity: interpolate(frame, [(l.at ?? drawAt + drawDuration) + 10, (l.at ?? drawAt + drawDuration) + 24], [0, 1], clamp),
            }}
          >
            {l.label}
          </div>
        ) : null,
      )}
      {marker?.label ? (
        <div
          style={{
            position: "absolute",
            left: x(marker.day),
            top: -58,
            translate: "-50% 0px",
            fontFamily: F.mono,
            fontSize: 22,
            color: marker.color ?? C.danger,
            whiteSpace: "nowrap",
            opacity: interpolate(frame, [marker.at ?? 0, (marker.at ?? 0) + 12], [0, 1], clamp),
          }}
        >
          {marker.label}
        </div>
      ) : null}
      {label ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: -44,
            fontFamily: F.bold,
            fontSize: 26,
            color: labelColor ?? color,
            letterSpacing: 2,
            textTransform: "uppercase",
            opacity: interpolate(frame, [drawAt - 10, drawAt + 4], [0, 1], clamp),
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
