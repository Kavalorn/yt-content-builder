import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * A batch of cases, each one resolving to right, wrong, or not answered.
 *
 * `TileField` has two states, pass and fail, which is enough for an error
 * rate and exactly one state short for selective prediction: a model that
 * declines a case is neither right nor wrong about it, and accuracy quietly
 * leaves those cases out of its denominator. Here an abstention is its own
 * mark — a hollow, dashed cell that stays on the grid — so "95% right" and
 * "half the grid is empty" are visible in the same picture. With `abstain`
 * at zero it is a plain reliability picture ("of the cases it was 80% sure
 * about, eight in ten were right").
 *
 * Cells enter as neutral pending squares and resolve in a left-to-right
 * sweep at `resolveAt`, so the verdict lands on the line that gives it.
 */
export const CoverageGrid: React.FC<{
  cols?: number;
  rows?: number;
  correct: number;
  wrong: number;
  /** Frame the cells resolve. Before it every cell is pending. */
  resolveAt?: number;
  /** Frames the left-to-right resolve sweep takes. */
  sweep?: number;
  cell?: number;
  gap?: number;
  seed?: number;
  accent?: string;
  wrongColor?: string;
  legend?: boolean;
  correctLabel?: string;
  wrongLabel?: string;
  abstainLabel?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 20,
  rows = 10,
  correct,
  wrong,
  resolveAt = 30,
  sweep = 24,
  cell = 34,
  gap = 8,
  seed = 7,
  accent = C.neon,
  wrongColor = C.danger,
  legend = true,
  correctLabel = "right",
  wrongLabel = "wrong",
  abstainLabel = "no answer",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const total = cols * rows;
  const kinds = shuffledKinds(total, correct, wrong, seed);
  const legendIn = interpolate(frame, [resolveAt + sweep, resolveAt + sweep + 12], [0, 1], clamp);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, ...style }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap,
        }}
      >
        {kinds.map((k, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const inAt = delay + col * 0.6 + row * 0.8;
          const e = interpolate(frame, [inAt, inAt + 10], [0, 1], { ...clamp, easing: EASE });
          const rAt = resolveAt + (col / Math.max(1, cols - 1)) * sweep;
          const r = interpolate(frame, [rAt, rAt + 8], [0, 1], clamp);
          const done = r > 0.5;
          const fill = !done ? C.panel : k === "right" ? accent : k === "wrong" ? wrongColor : "transparent";
          const border = !done
            ? "2px solid rgba(160,170,178,0.25)"
            : k === "skip"
              ? "2px dashed rgba(160,170,178,0.45)"
              : `2px solid ${fill}`;
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 6,
                background: fill,
                border,
                boxSizing: "border-box",
                opacity: e * (done && k === "right" ? 0.92 : 1),
                boxShadow: done && k !== "skip" ? `0 0 10px ${fill}66` : "none",
              }}
            />
          );
        })}
      </div>

      {legend ? (
        <div
          style={{
            display: "flex",
            gap: 40,
            opacity: legendIn,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          <Swatch color={accent} label={correctLabel} />
          <Swatch color={wrongColor} label={wrongLabel} />
          {total - correct - wrong > 0 ? <Swatch label={abstainLabel} /> : null}
        </div>
      ) : null}
    </div>
  );
};

const Swatch: React.FC<{ color?: string; label: string }> = ({ color, label }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <div
      style={{
        width: 20,
        height: 20,
        borderRadius: 4,
        boxSizing: "border-box",
        background: color ?? "transparent",
        border: color ? `2px solid ${color}` : "2px dashed rgba(160,170,178,0.6)",
      }}
    />
    {label}
  </div>
);

type Kind = "right" | "wrong" | "skip";

/** Deterministic Fisher–Yates over a mulberry32 stream. */
const shuffledKinds = (total: number, correct: number, wrong: number, seed: number): Kind[] => {
  const out: Kind[] = Array.from({ length: total }, (_, i) =>
    i < correct ? "right" : i < correct + wrong ? "wrong" : "skip",
  );
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
