import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * A model's parameters as a block of cells, either all resident (`dense`) or
 * with most of them parked off-card (`moe`).
 *
 * This is the load-bearing picture of the whole VRAM act, and it has to be a
 * picture rather than a sentence: "dense means the entire network sits in
 * memory at once" is an abstract claim, while a grid where every single cell is
 * lit — next to one where two rows are lit and the rest are hollow — is just
 * something the viewer sees. The film shows the two side by side in act 2 and
 * then re-lights the dense one alone in act 3, so the second appearance reads
 * as a consequence of the first rather than as new information.
 *
 * `TileField` is the wrong component here: it flips a share of tiles to
 * "failed", which is a story about a proportion going wrong. Nothing is wrong
 * with an MoE — it is simply a different residency rule.
 */
export const ExpertGrid: React.FC<{
  cols?: number;
  rows?: number;
  /** `dense` lights every cell; `moe` lights only `active` of them. */
  mode?: "dense" | "moe";
  /** Cells lit in `moe` mode. Ignored when dense. */
  active?: number;
  accent?: string;
  /** Caption under the grid — one short label, not a sentence. */
  label?: string;
  /** Second, quieter line: what happens to the unlit cells. */
  sub?: string;
  cell?: number;
  gap?: number;
  delay?: number;
  /** Frames between neighbouring cells igniting. */
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 10,
  rows = 6,
  mode = "dense",
  active = 12,
  accent = C.neon,
  label,
  sub,
  cell = 34,
  gap = 8,
  delay = 0,
  stagger = 0.7,
  style,
}) => {
  const frame = useCurrentFrame();
  const count = cols * rows;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 22,
        ...style,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap,
        }}
      >
        {Array.from({ length: count }).map((_, i) => {
          // Deterministic scatter: which cells are "hot" in an MoE has to be
          // spread across the block, not the first two rows, or it reads as a
          // progress bar. A fixed stride does that without a random seed.
          const lit = mode === "dense" || (i * 7) % count < active;
          const d = delay + i * stagger;
          const e = interpolate(frame, [d, d + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });

          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 7,
                background: lit ? `${accent}dd` : "transparent",
                border: `1px solid ${lit ? accent : C.gray + "3a"}`,
                boxShadow: lit ? `0 0 14px ${accent}66` : "none",
                opacity: lit ? e : e * 0.5,
              }}
            />
          );
        })}
      </div>

      {label ? (
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 30,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: mode === "dense" ? accent : C.gray,
            opacity: interpolate(
              frame,
              [delay + count * stagger, delay + count * stagger + 14],
              [0, 1],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              },
            ),
          }}
        >
          {label}
        </div>
      ) : null}

      {sub ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 24,
            lineHeight: 1.35,
            color: C.gray,
            textAlign: "center",
            maxWidth: cols * (cell + gap) + 60,
            opacity: interpolate(
              frame,
              [delay + count * stagger + 8, delay + count * stagger + 24],
              [0, 1],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              },
            ),
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
