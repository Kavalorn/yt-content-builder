import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, mixHex } from "./theme";

export type MeterStep = { at: number; value: number };

/**
 * One human quantity — skill, practice, attention, intuition — as a single
 * horizontal bar that moves through `steps`, with no number on it.
 *
 * `LevelGauges` moves several quantities together to show a trade-off and
 * `Slider` is a parameter somebody sets; this is a level that *happens to*
 * a person. Two things carry the story without a figure: as the bar falls
 * under `warnBelow` its colour slides from `accent` to `decayColor` (rust),
 * and `ghost` leaves a notch where it started, so a drained bar still shows
 * what was lost. `empty` draws the bar as a dashed outline that was never
 * filled — the difference between losing a skill and never having had it.
 */
export const MeterBar: React.FC<{
  label: React.ReactNode;
  sub?: string;
  value?: number;
  steps?: MeterStep[];
  over?: number;
  warnBelow?: number;
  ghost?: boolean;
  empty?: boolean;
  emptyLabel?: string;
  /** Short state word at the right end ("rusted", "fresh"). */
  status?: string;
  statusAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  decayColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  label,
  sub,
  value = 0.8,
  steps = [],
  over = 30,
  warnBelow = 0.45,
  ghost = false,
  empty = false,
  emptyLabel,
  status,
  statusAt = 0,
  width = 760,
  height = 30,
  accent = C.neon,
  decayColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  let v = value;
  for (const s of steps) {
    const k = interpolate(frame, [s.at, s.at + over], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    v = v + (s.value - v) * k;
  }
  const fillW = empty ? 0 : v * enter;
  const color = mixHex(decayColor, accent, v / warnBelow);
  const statusK = status
    ? interpolate(frame, [statusAt, statusAt + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  return (
    <div style={{ width, opacity: enter, transform: `translateY(${(1 - enter) * 16}px)`, ...style }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
          <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{label}</span>
          {sub ? <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1 }}>{sub}</span> : null}
        </div>
        {status ? (
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: empty ? C.gray : color,
              opacity: statusK,
            }}
          >
            {status}
          </span>
        ) : null}
      </div>
      <div
        style={{
          position: "relative",
          height,
          borderRadius: height / 2,
          background: empty ? "transparent" : `${C.panel}aa`,
          border: empty ? `2px dashed ${C.gray}99` : `1px solid ${C.panel}`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${fillW * 100}%`,
            borderRadius: height / 2,
            background: `linear-gradient(90deg, ${color}aa, ${color})`,
            boxShadow: fillW > 0 ? glow(color, 0.6) : undefined,
          }}
        />
        {ghost && !empty ? (
          <div
            style={{
              position: "absolute",
              left: `${value * 100}%`,
              top: -2,
              bottom: -2,
              width: 3,
              background: C.white,
              opacity: 0.55 * interpolate(Math.abs(value - v), [0.02, 0.08], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          />
        ) : null}
        {empty && emptyLabel ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: Math.min(20, height - 8),
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
            }}
          >
            {emptyLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
};
