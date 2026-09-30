import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

export type ProbRow = {
  label: string;
  /** 0…1 */
  p: number;
  color?: string;
  at?: number;
  /** Drop the printed percentage — for bars that only show a shape. */
  bare?: boolean;
  /** Light this row. */
  lit?: boolean;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A model's answer as the probability it puts on each option: one row per
 * option, a bar and a counted-up percentage. It is how this film draws every
 * answer a classifier gives, from Jev's snap judgement in act 1 to the shoe
 * ticket's final read-out in act 2, so the viewer learns the shape once.
 *
 * `to` + `shiftAt` move every bar in place — the same answer before and after
 * a temperature is applied.
 */
export const ProbBars: React.FC<{
  rows: ProbRow[];
  to?: number[];
  shiftAt?: number;
  width?: number;
  barHeight?: number;
  labelWidth?: number;
  size?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  to,
  shiftAt = 0,
  width = 900,
  barHeight = 46,
  labelWidth = 230,
  size = 34,
  accent = C.neon,
  delay = 0,
  stagger = 5,
  style,
}) => {
  const frame = useCurrentFrame();
  const valueW = 150;
  const trackW = width - labelWidth - valueW;
  const shift = to ? interpolate(frame, [shiftAt, shiftAt + 20], [0, 1], { ...clamp, easing: EASE }) : 0;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 20, ...style }}>
      {rows.map((r, i) => {
        const at = r.at ?? delay + i * stagger;
        const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const g = interpolate(frame, [at + 2, at + 22], [0, 1], { ...clamp, easing: EASE });
        const p = r.p + ((to?.[i] ?? r.p) - r.p) * shift;
        const tint = r.color ?? accent;
        return (
          <div
            key={r.label}
            style={{
              display: "flex",
              alignItems: "center",
              height: barHeight,
              opacity: e,
              translate: `0px ${(1 - e) * 14}px`,
            }}
          >
            <div
              style={{
                width: labelWidth,
                fontFamily: F.bold,
                fontSize: size,
                color: r.lit ? C.white : C.gray,
                textShadow: r.lit ? textGlow(tint, 0.6) : "none",
                whiteSpace: "nowrap",
              }}
            >
              {r.label}
            </div>
            <div
              style={{
                position: "relative",
                width: trackW,
                height: barHeight,
                borderRadius: 10,
                background: `${C.panel}99`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: trackW * p,
                  borderRadius: 10,
                  background: `linear-gradient(90deg, ${tint}66, ${tint})`,
                  boxShadow: r.lit ? glow(tint, 0.9) : "none",
                  transformOrigin: "left center",
                  scale: `${g} 1`,
                }}
              />
            </div>
            <div
              style={{
                width: valueW,
                paddingLeft: 24,
                fontFamily: F.bold,
                fontSize: size * 1.25,
                color: r.lit ? tint : C.white,
                textShadow: r.lit ? textGlow(tint, 0.8) : "none",
                opacity: r.bare ? 0 : interpolate(g, [0.3, 1], [0, 1], clamp),
              }}
            >
              {Math.round(p * 100 * g)}%
            </div>
          </div>
        );
      })}
    </div>
  );
};
