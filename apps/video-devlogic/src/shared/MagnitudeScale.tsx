import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type MagnitudeItem = {
  label: string;
  /** Short qualifier under the label. */
  sub?: string;
  /** Value in the unit of the axis. Must be greater than zero. */
  value: number;
  /** How that value is written on screen — "20 W", "1.6 ZB", "$50B". */
  display: string;
  accent?: string;
  /** Frame the pin lands. Defaults to its stagger slot. */
  at?: number;
};

const SUPERS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

const sup = (n: number) =>
  (n < 0 ? "⁻" : "") +
  String(Math.abs(n))
    .split("")
    .map((d) => SUPERS[Number(d)])
    .join("");

/**
 * Quantities that differ by orders of magnitude, pinned to one logarithmic
 * axis, with the distance between two of them named.
 *
 * `BarCompare` is the right picture only while the numbers are comparable: it
 * divides everything by the largest value, so a microwatt next to a gigawatt
 * is a full-width bar next to a bar one pixel wide — which reads as a
 * rendering bug, not as a claim. `MagnitudeScale` is for the case where the
 * ratio *is* the argument. The axis is decades, so "fifteen orders of
 * magnitude" stops being an adjective and becomes a measured distance the
 * viewer can see, and the two things being compared are both legible at the
 * same time. Use it when the smaller quantity would otherwise vanish; use
 * `BarCompare` when the viewer is meant to compare heights.
 */
export const MagnitudeScale: React.FC<{
  items: MagnitudeItem[];
  /** Decade exponents the axis spans — `from={-6} to={9}` is µ to giga. */
  from: number;
  to: number;
  /** Printed under the right-hand end of the axis. */
  unit?: string;
  /** Label every n-th decade. Raise it when the axis gets crowded. */
  tickEvery?: number;
  /** Bracket between two items (indices), and what that distance is called. */
  gap?: { from: number; to: number; label: string; at?: number };
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  from,
  to,
  unit,
  tickEvery = 1,
  gap,
  width = 1540,
  height = 470,
  accent = C.neon,
  delay = 0,
  stagger = 16,
  style,
}) => {
  const frame = useCurrentFrame();
  const pad = 90;
  const axisY = height - 100;
  const bandY = axisY - 62;
  const flagBottom = [axisY - 112, axisY - 250];

  const px = (v: number) =>
    pad + ((Math.log10(v) - from) / (to - from)) * (width - pad * 2);

  const axis = interpolate(frame, [delay, delay + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const decades: number[] = [];
  for (let e = from; e <= to; e += 1) decades.push(e);

  const gapAt = gap?.at ?? delay + items.length * stagger + 16;
  const gapP = interpolate(frame, [gapAt, gapAt + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {/* the axis itself */}
        <line
          x1={pad}
          y1={axisY}
          x2={pad + (width - pad * 2) * axis}
          y2={axisY}
          stroke={`${C.gray}88`}
          strokeWidth={2}
        />
        {decades.map((e) => {
          const x = pad + ((e - from) / (to - from)) * (width - pad * 2);
          const shown = (e - from) % tickEvery === 0;
          // `>=` matters at the far end: the last decade sits exactly at 1.
          const on = axis >= (e - from) / (to - from) - 0.001;
          return (
            <g key={e} opacity={on ? 1 : 0}>
              <line
                x1={x}
                y1={axisY}
                x2={x}
                y2={axisY + (shown ? 12 : 6)}
                stroke={`${C.gray}${shown ? "99" : "55"}`}
                strokeWidth={shown ? 2 : 1}
              />
              {shown ? (
                <text
                  x={x}
                  y={axisY + 40}
                  fill={C.gray}
                  fontFamily={F.mono}
                  fontSize={22}
                  textAnchor="middle"
                >
                  {`10${sup(e)}`}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* stems */}
        {items.map((it, i) => {
          const d = it.at ?? delay + 18 + i * stagger;
          const p = interpolate(frame, [d, d + 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const x = px(it.value);
          const color = it.accent ?? accent;
          const top = flagBottom[i % 2];
          return (
            <g key={it.label} opacity={p}>
              <line
                x1={x}
                y1={axisY}
                x2={x}
                y2={axisY - (axisY - top) * p}
                stroke={color}
                strokeWidth={2}
                strokeDasharray="6 7"
              />
              <circle cx={x} cy={axisY} r={9} fill={color} opacity={0.22} />
              <circle cx={x} cy={axisY} r={5} fill={color} />
            </g>
          );
        })}

        {/* the distance between two of them */}
        {gap ? (
          <g opacity={gapP}>
            <line
              x1={px(items[gap.from].value)}
              y1={bandY}
              x2={px(items[gap.from].value) +
                (px(items[gap.to].value) - px(items[gap.from].value)) * gapP}
              y2={bandY}
              stroke={accent}
              strokeWidth={3}
            />
            {[gap.from, gap.to].map((k) => (
              <line
                key={k}
                x1={px(items[k].value)}
                y1={bandY - 12}
                x2={px(items[k].value)}
                y2={bandY + 12}
                stroke={accent}
                strokeWidth={3}
              />
            ))}
          </g>
        ) : null}
      </svg>

      {items.map((it, i) => {
        const d = it.at ?? delay + 18 + i * stagger;
        const p = interpolate(frame, [d, d + 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const color = it.accent ?? accent;
        // A pin sitting on the last decade would hang its flag off the end of
        // the box, so the flag stays inside and lets the stem run to it.
        const flagX = Math.max(160, Math.min(width - 160, px(it.value)));
        return (
          <div
            key={it.label}
            style={{
              position: "absolute",
              left: flagX,
              top: flagBottom[i % 2] - 104,
              width: 300,
              marginLeft: -150,
              textAlign: "center",
              opacity: p,
              transform: `translateY(${(1 - p) * 14}px)`,
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 58,
                color,
                textShadow: textGlow(color, 0.9),
                lineHeight: 1.05,
              }}
            >
              {it.display}
            </div>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 26,
                color: C.white,
                marginTop: 8,
              }}
            >
              {it.label}
            </div>
            {it.sub ? (
              <div
                style={{
                  fontFamily: F.regular,
                  fontSize: 21,
                  color: C.gray,
                  marginTop: 4,
                }}
              >
                {it.sub}
              </div>
            ) : null}
          </div>
        );
      })}

      {gap ? (
        <div
          style={{
            position: "absolute",
            left:
              (px(items[gap.from].value) + px(items[gap.to].value)) / 2,
            top: bandY - 26,
            marginLeft: -260,
            width: 520,
            textAlign: "center",
            opacity: gapP,
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 30,
              color: accent,
              background: `${C.bgDeep}ee`,
              border: `1px solid ${accent}55`,
              borderRadius: 999,
              padding: "10px 26px",
              boxShadow: glow(accent, 0.4),
              whiteSpace: "nowrap",
            }}
          >
            {gap.label}
          </span>
        </div>
      ) : null}

      {unit ? (
        <div
          style={{
            position: "absolute",
            right: pad - 30,
            top: axisY + 62,
            fontFamily: F.regular,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            opacity: axis,
          }}
        >
          {unit}
        </div>
      ) : null}
    </div>
  );
};
