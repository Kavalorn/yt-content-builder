import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

/** One activation vector: 26 magnitudes across a hidden dimension. */
export const VALUES = [
  0.22, 0.71, 0.14, 0.45, 0.93, 0.08, 0.36, 0.62, 0.18, 0.5, 0.27, 0.84, 0.11,
  0.4, 0.68, 0.05, 0.31, 0.57, 0.24, 0.79, 0.16, 0.47, 0.9, 0.09, 0.34, 0.6,
];

/**
 * Activation magnitudes across a hidden dimension, and the rule that decides
 * which of them survive.
 *
 * The act's whole argument is a *count* — how many entries of this vector are
 * exactly zero — so the vector has to be drawn as its own entries. A
 * `BarCompare` row would rank named quantities against each other, which is a
 * different sentence; `TileField` gives a proportion but throws away the
 * magnitudes, and the magnitudes are what the top-K rule reads.
 *
 * The three modes are the act in order: `raw` (a smooth non-linearity leaves
 * almost everything non-zero), `squared` (weak signals collapse, strong ones
 * pull ahead), `topk` (an explicit K survives and the rest are set to zero).
 */
export const ActivationBars: React.FC<{
  values?: number[];
  mode?: "raw" | "squared" | "topk";
  /** `topk`: how many entries survive. */
  keep?: number;
  /** `squared`: entries under this collapse to exactly zero. */
  zeroBelow?: number;
  /** Frame the rule is applied. Before it, every bar is at its raw height. */
  transformAt?: number;
  accent?: string;
  deadColor?: string;
  label?: string;
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  values = VALUES,
  mode = "raw",
  keep = 6,
  zeroBelow = 0.32,
  transformAt,
  accent = C.minimax,
  deadColor = C.gray,
  label,
  note,
  noteAt,
  width = 660,
  height = 300,
  delay = 0,
  stagger = 1.4,
  style,
}) => {
  const frame = useCurrentFrame();

  const n = values.length;
  const gap = 8;
  const barW = (width - gap * (n - 1)) / n;

  const applied =
    transformAt === undefined
      ? 0
      : interpolate(frame, [transformAt, transformAt + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const cutoff = [...values].sort((a, b) => b - a)[Math.min(keep, n) - 1] ?? 0;

  const survives = (v: number) => {
    if (mode === "topk") return v >= cutoff;
    if (mode === "squared") return v >= zeroBelow;
    return true;
  };
  // Squaring is normalised against the peak so the tallest bar keeps its
  // height: the claim is that the gap between strong and weak widens, not
  // that the whole vector shrinks.
  const maxV = Math.max(...values);
  const target = (v: number) => {
    if (!survives(v)) return 0;
    return mode === "squared" ? (v * v) / maxV : v;
  };

  return (
    <div style={{ width, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 2,
            color: C.gray,
            marginBottom: 16,
            opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {label}
        </div>
      ) : null}

      <div
        style={{
          height,
          display: "flex",
          alignItems: "flex-end",
          gap,
          borderBottom: `1px solid ${C.gray}33`,
        }}
      >
        {values.map((v, i) => {
          const at = delay + i * stagger;
          const p = interpolate(frame, [at, at + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const h = (v + (target(v) - v) * applied) * (height - 16);
          const dead = !survives(v) && applied > 0.5;
          const tone = dead ? deadColor : accent;
          return (
            <div
              key={i}
              style={{
                width: barW,
                height: Math.max(2, h * p),
                borderRadius: 3,
                background: dead
                  ? `${tone}22`
                  : `linear-gradient(180deg, ${tone}, ${tone}55)`,
                boxShadow: dead ? "none" : glow(tone, 0.35),
                opacity: dead ? 0.5 : 1,
              }}
            />
          );
        })}
      </div>

      {mode === "topk" && transformAt !== undefined ? (
        <div
          style={{
            position: "relative",
            height: 0,
            // The row sits on the baseline, so lifting it by the cutoff's own
            // height lands the line exactly where the surviving bars start.
            top: -(cutoff * (height - 16)),
            opacity: applied,
          }}
        >
          <div
            style={{
              height: 1,
              width: "100%",
              borderTop: `2px dashed ${C.neon}88`,
            }}
          />
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 24,
            color: C.gray,
            marginTop: 18,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 30, (noteAt ?? delay + 30) + 16],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
