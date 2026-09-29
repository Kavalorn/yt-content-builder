import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type UnitMark = {
  /** Index of the cell, counted left to right, top to bottom. */
  index: number;
  color?: string;
  at?: number;
  label?: string;
};

/**
 * A number too large to picture, drawn as the cells it is made of, with a
 * legend saying what one cell is worth.
 *
 * `TileField` flips a random share of a population to "failed" and `ExpertGrid`
 * says how much of a network is resident — both answer questions about a
 * *proportion*, and neither states a quantity, because neither has an exchange
 * rate. The claim here is the size itself: ten thousand agents, two million
 * accelerators, figures the viewer nods at and does not feel. One cell with a
 * printed worth turns them back into something countable, and the same grid
 * can then light up gradually, so "ten thousand of them, coordinated" is
 * something that visibly takes time to fill rather than a label on a box.
 *
 * `marks` recolour individual cells — one agent out of a thousand going its own
 * way is only legible when the other nine hundred and ninety-nine are drawn.
 */
export const UnitGrid: React.FC<{
  cols?: number;
  rows?: number;
  /** What a single cell stands for. Printed under the grid. */
  unit?: string;
  /** Headline count above the grid. */
  label?: string;
  sub?: string;
  /** Cells lit, out of `cols * rows`. Defaults to all of them. */
  lit?: number;
  /** Frames the fill takes, measured from `delay`. */
  litOver?: number;
  marks?: UnitMark[];
  accent?: string;
  cell?: number;
  gap?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 50,
  rows = 20,
  unit,
  label,
  sub,
  lit,
  litOver = 42,
  marks = [],
  accent = C.neon,
  cell = 18,
  gap = 5,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const count = cols * rows;
  const target = lit ?? count;

  const filled = interpolate(frame, [delay, delay + litOver], [0, target], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const marked = new Map<number, UnitMark>();
  for (const m of marks) {
    if (frame >= (m.at ?? delay)) marked.set(m.index, m);
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        ...style,
      }}
    >
      {label ? (
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 56,
              color: C.white,
              opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {label}
          </div>
          {sub ? (
            <div style={{ fontFamily: F.regular, fontSize: 28, color: C.gray, marginTop: 8 }}>
              {sub}
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap,
        }}
      >
        {Array.from({ length: count }, (_, i) => {
          const m = marked.get(i);
          // A soft edge on the fill front: without it the grid fills in
          // visible columns and reads as a progress bar with extra steps.
          const on = m ? 1 : Math.max(0, Math.min(1, filled - i));
          const c = m?.color ?? accent;
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 3,
                background: m ? `${c}bb` : `${accent}${on > 0 ? "33" : "10"}`,
                border: `1px solid ${c}${m ? "ff" : on > 0 ? "88" : "1c"}`,
                opacity: m ? 1 : 0.25 + on * 0.75,
                boxShadow: m ? glow(c, 0.5) : "none",
              }}
            />
          );
        })}
      </div>

      {unit ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            opacity: interpolate(frame, [delay + 8, delay + 22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div
            style={{
              width: cell,
              height: cell,
              borderRadius: 3,
              background: `${accent}33`,
              border: `1px solid ${accent}88`,
            }}
          />
          {unit}
        </div>
      ) : null}
    </div>
  );
};
