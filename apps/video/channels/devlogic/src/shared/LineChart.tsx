import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type Series = {
  label: string;
  color: string;
  /** y values, one per x tick */
  values: number[];
};

/**
 * Animated multi-series line chart in the channel palette.
 *
 * Exists because several primary sources publish their charts as PDF page
 * screenshots — unreadable at video scale. Redrawing from the underlying
 * numbers is both more legible and, per MANIFEST.md, the safer licensing
 * route for anything held on screen for more than a few seconds. Always keep
 * the source caption next to it.
 */
export const LineChart: React.FC<{
  series: Series[];
  xLabels: string[];
  min?: number;
  max: number;
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
  /** y-axis suffix on the end-point labels */
  suffix?: string;
}> = ({
  series,
  xLabels,
  min = 0,
  max,
  width = 1240,
  height = 420,
  delay = 0,
  drawDuration = 60,
  suffix = "%",
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + drawDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const n = xLabels.length;
  const x = (i: number) => (i / (n - 1)) * width;
  const y = (v: number) => height - ((v - min) / (max - min)) * height;

  return (
    <div style={{ width, paddingBottom: 46 }}>
      <div style={{ position: "relative", width, height }}>
        <svg width={width} height={height} style={{ overflow: "visible" }}>
          {/* gridlines */}
          {Array.from({ length: 5 }, (_, i) => {
            const v = min + ((max - min) / 4) * i;
            return (
              <g key={i}>
                <line
                  x1={0}
                  x2={width}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth={1}
                />
                <text
                  x={-16}
                  y={y(v) + 7}
                  textAnchor="end"
                  fill={C.gray}
                  fontSize={20}
                  fontFamily={F.mono}
                >
                  {Math.round(v)}
                </text>
              </g>
            );
          })}

          {series.map((s) => {
            // Reveal point by point so the crossing reads as it happens.
            const shown = Math.max(2, Math.ceil(p * n));
            const d = s.values
              .slice(0, shown)
              .map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`)
              .join(" ");
            return (
              <g key={s.label}>
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ filter: `drop-shadow(0 0 10px ${s.color}88)` }}
                />
                {s.values.slice(0, shown).map((v, i) => (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(v)}
                    r={7}
                    fill={C.bg}
                    stroke={s.color}
                    strokeWidth={4}
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {/* end-point value labels */}
        {series.map((s, si) => (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: width + 26,
              top: y(s.values[n - 1]) - 22 + si * 4,
              fontFamily: F.bold,
              fontSize: 30,
              color: s.color,
              whiteSpace: "nowrap",
              opacity: interpolate(
                frame,
                [delay + drawDuration - 10, delay + drawDuration + 6],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            {s.values[n - 1]}
            {suffix}
          </div>
        ))}

        {/* x axis */}
        <div
          style={{
            position: "absolute",
            top: height + 14,
            left: 0,
            width,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {xLabels.map((l) => (
            <div
              key={l}
              style={{
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 2,
                color: C.gray,
              }}
            >
              {l}
            </div>
          ))}
        </div>
      </div>

      {/* legend */}
      <div style={{ display: "flex", gap: 40, marginTop: 54 }}>
        {series.map((s) => (
          <div
            key={s.label}
            style={{ display: "flex", alignItems: "center", gap: 12 }}
          >
            <div
              style={{
                width: 30,
                height: 5,
                borderRadius: 3,
                background: s.color,
                boxShadow: `0 0 10px ${s.color}`,
              }}
            />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
