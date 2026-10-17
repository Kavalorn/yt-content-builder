import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, glow, mixHex } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The value a list of timed steps has reached at `frame` (each eases in over 26 frames). */
export const stepValue = (frame: number, steps: { at: number; value: number }[]) => {
  let v = 0;
  for (const s of steps) {
    v = interpolate(frame, [s.at, s.at + 26], [v, s.value], { ...clamp, easing: EASE });
    if (frame < s.at) break;
  }
  return v;
};

/**
 * A layer as a 10×10 field of units, where the share that is readable is
 * literally the number of lit cells. Cells light in a scattered order so a
 * rising share never reads as a progress bar. `steps` move the lit count
 * over time (5 → 50 → 70 → 99); `groups` instead colour fixed shares, for a
 * breakdown like "90% one job, 7% two jobs, the rest unknown".
 */
export const NeuronGrid: React.FC<{
  cols?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  steps?: { at: number; value: number }[];
  groups?: { count: number; color: string; at: number }[];
  litColor?: string;
  seed?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 10,
  rows = 10,
  cell = 54,
  gap = 10,
  steps = [],
  groups,
  litColor = C.neon,
  seed = "ng",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = cols * rows;
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => random(`${seed}-${a}`) - random(`${seed}-${b}`),
  );
  const rank = new Array<number>(n);
  order.forEach((cellIndex, k) => {
    rank[cellIndex] = k;
  });

  const lit = stepValue(frame, steps);

  const groupOf = (k: number) => {
    if (!groups) return null;
    let acc = 0;
    for (const g of groups) {
      if (k < acc + g.count) return { g, k: k - acc };
      acc += g.count;
    }
    return null;
  };

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], clamp);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
        gap,
        opacity: enter,
        ...style,
      }}
    >
      {Array.from({ length: n }, (_, i) => {
        const k = rank[i];
        let color = litColor;
        let on = Math.max(0, Math.min(1, lit - k));
        const gk = groupOf(k);
        if (gk) {
          color = gk.g.color;
          on = interpolate(frame, [gk.g.at + gk.k * 0.6, gk.g.at + gk.k * 0.6 + 6], [0, 1], clamp);
        }
        return (
          <div
            key={i}
            style={{
              width: cell,
              height: cell,
              borderRadius: cell,
              border: `2px solid ${mixHex("#2E3740", color, on)}`,
              background: on > 0 ? `${color}${on > 0.5 ? "55" : "22"}` : "#161A1F",
              boxShadow: on > 0.8 ? glow(color, 0.35) : "none",
            }}
          />
        );
      })}
    </div>
  );
};
