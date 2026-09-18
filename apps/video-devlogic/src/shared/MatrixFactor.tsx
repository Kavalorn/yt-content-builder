import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type MatrixBlock = {
  rows: number;
  cols: number;
  label: string;
  sub?: string;
  accent?: string;
  /** Dims the block to read as untrained / not updated this step. */
  frozen?: boolean;
};

const Grid: React.FC<{
  block: MatrixBlock;
  cell: number;
  gap: number;
  delay: number;
  accent: string;
}> = ({ block, cell, gap, delay, accent }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const color = block.accent ?? accent;
  const count = block.rows * block.cols;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${block.cols}, ${cell}px)`,
          gap,
        }}
      >
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            style={{
              width: cell,
              height: cell,
              borderRadius: 4,
              background: block.frozen ? `${C.gray}1c` : `${color}cc`,
              border: `1px solid ${block.frozen ? C.gray + "44" : color}`,
              boxShadow: block.frozen ? "none" : `0 0 10px ${color}55`,
            }}
          />
        ))}
      </div>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 26,
          color: block.frozen ? C.gray : color,
        }}
      >
        {block.label}
      </div>
      {block.sub ? (
        <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{block.sub}</div>
      ) : null}
    </div>
  );
};

/**
 * The one picture the whole LoRA family shares: a frozen base matrix next to
 * the small trainable piece(s) that ride alongside it — two skinny factors
 * for LoRA/PiSSA's `A × B`, a single thin strip for DoRA's magnitude vector,
 * or a frozen pair plus a sliver for VeRA. `ExpertGrid` and `TernaryGrid`
 * draw *one* matrix's occupancy; this draws the relationship between two or
 * three matrices of different shapes, which is the thing every PEFT method in
 * this film actually changes.
 */
export const MatrixFactor: React.FC<{
  big: MatrixBlock;
  factors: MatrixBlock[];
  op?: "×" | "+";
  cell?: number;
  gap?: number;
  delay?: number;
  stagger?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  big,
  factors,
  op = "×",
  cell = 20,
  gap = 5,
  delay = 0,
  stagger = 16,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();
  const symOpacity = (d: number) =>
    interpolate(frame, [d, d + 10], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 34,
        ...style,
      }}
    >
      <Grid block={big} cell={cell} gap={gap} delay={delay} accent={accent} />
      <div style={{ fontSize: 44, color: C.gray, opacity: symOpacity(delay + stagger - 6) }}>
        ≈
      </div>
      {factors.map((f, i) => (
        <React.Fragment key={f.label}>
          {i > 0 ? (
            <div
              style={{
                fontSize: 44,
                color: C.gray,
                opacity: symOpacity(delay + stagger * (i + 1) - 6),
              }}
            >
              {op}
            </div>
          ) : null}
          <Grid
            block={f}
            cell={cell}
            gap={gap}
            delay={delay + stagger * (i + 1)}
            accent={accent}
          />
        </React.Fragment>
      ))}
    </div>
  );
};
