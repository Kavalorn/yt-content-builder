import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/** Deterministic pseudo-score so the same cell always has the same weight. */
const weight = (r: number, c: number) => {
  const v = Math.sin((r + 1) * 12.9898 + (c + 1) * 78.233) * 43758.5453;
  const f = v - Math.floor(v);
  // Attention leans on the token just before it, so bias towards the diagonal.
  return Math.min(1, 0.18 + f * 0.55 + (c === r ? 0.3 : 0) + (c === r - 1 ? 0.22 : 0));
};

/**
 * The causal attention score grid: one row per query, one column per key, the
 * upper triangle empty because a token cannot look forward.
 *
 * Specific to this film — `ScoreGrid` is a comparison matrix with labelled
 * criteria, and nothing about it is triangular or per-token.
 */
export const AttentionMatrix: React.FC<{
  n: number;
  /** Query row that is lit; the rest sit dim. */
  litRow?: number | null;
  litAt?: number;
  /** Rows before this index are drawn as "already computed, held in memory". */
  cachedRows?: number;
  cell?: number;
  delay?: number;
  stagger?: number;
  accent?: string;
  label?: string;
}> = ({
  n,
  litRow = null,
  litAt = 0,
  cachedRows = 0,
  cell = 62,
  delay = 0,
  stagger = 1.6,
  accent = C.neon,
  label,
}) => {
  const frame = useCurrentFrame();
  const lit = litRow !== null && frame >= litAt;

  return (
    <div>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 14,
          }}
        >
          {label}
        </div>
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${n}, ${cell}px)`, gap: 8 }}>
        {Array.from({ length: n * n }, (_, k) => {
          const r = Math.floor(k / n);
          const c = k % n;
          const masked = c > r;
          const at = delay + (r * n + c) * stagger;
          const p = interpolate(frame, [at, at + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const w = masked ? 0 : weight(r, c);
          const dim = lit && r !== litRow ? 0.22 : 1;
          const cached = r < cachedRows;

          return (
            <div
              key={k}
              style={{
                width: cell,
                height: cell,
                borderRadius: 8,
                opacity: p * dim,
                background: masked
                  ? "rgba(42, 50, 58, 0.28)"
                  : `${cached ? C.teal : accent}${Math.round(0x14 + w * 0x9b).toString(16)}`,
                border: `1px ${masked ? "dashed" : "solid"} ${
                  masked ? "rgba(160,170,178,0.18)" : `${cached ? C.teal : accent}${lit && r === litRow ? "" : "66"}`
                }`,
                boxShadow:
                  lit && r === litRow && !masked ? `0 0 14px ${accent}66` : "none",
                transform: `scale(${0.75 + p * 0.25})`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
