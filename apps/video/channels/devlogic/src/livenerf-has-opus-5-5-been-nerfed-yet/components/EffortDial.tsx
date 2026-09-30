import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, mixHex } from "../../shared/theme";

/**
 * A segmented "thinking effort" control. The thumb steps between levels at the
 * frames in `steps`; its colour walks from neon (full effort) to danger (the
 * lowest level), so a turned-down dial reads as a planted handicap.
 */
export const EffortDial: React.FC<{
  levels?: string[];
  /** Index the thumb starts on. */
  from?: number;
  steps?: { at: number; to: number }[];
  label?: string;
  width?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ levels = ["low", "medium", "high"], from = 2, steps = [], label, width = 1100, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const e = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  let pos = from;
  for (const s of steps) {
    pos = interpolate(frame, [s.at, s.at + 14], [pos, s.to], { ...clamp, easing: EASE_IO });
  }
  const n = levels.length;
  const seg = width / n;
  const t = 1 - pos / Math.max(1, n - 1);
  const color = mixHex(C.neon, C.danger, t);

  return (
    <div style={{ width, opacity: e, translate: `0px ${interpolate(e, [0, 1], [20, 0])}px`, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            color: C.gray,
            letterSpacing: 3,
            textTransform: "uppercase",
            marginBottom: 18,
          }}
        >
          {label}
        </div>
      ) : null}
      <div
        style={{
          position: "relative",
          height: 110,
          borderRadius: 24,
          background: `${C.bgDeep}ee`,
          border: `2px solid ${C.teal}88`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: pos * seg + 8,
            top: 8,
            width: seg - 16,
            height: 94,
            borderRadius: 18,
            background: `${color}26`,
            border: `3px solid ${color}`,
            boxShadow: glow(color, 1),
          }}
        />
        {levels.map((l, i) => {
          const near = Math.max(0, 1 - Math.abs(pos - i));
          return (
            <div
              key={l}
              style={{
                position: "absolute",
                left: i * seg,
                top: 0,
                width: seg,
                height: 110,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 40,
                color: near > 0.5 ? C.white : `${C.gray}aa`,
              }}
            >
              {l}
            </div>
          );
        })}
      </div>
    </div>
  );
};
