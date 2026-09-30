import React, { useMemo } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE } from "../../shared/theme";

type Kind = "right" | "wrong" | "signal";

/**
 * The screening pool, one cell per question. Three moments:
 * `appearAt` sweeps the pool in; `firstTryAt` colours every cell by its first
 * attempt (teal right, red wrong); `sortAt` drains every question that gave
 * the same result on all four tries and leaves only the ones that flipped —
 * the panel that was kept — lit in neon.
 *
 * Category counts are chosen so the first-try accuracy of the drawing matches
 * the source (≈93%): always-right + half of the signal questions.
 */
export const QuestionField: React.FC<{
  cols: number;
  rows: number;
  right: number;
  signal: number;
  cell?: number;
  gap?: number;
  appearAt?: number;
  firstTryAt?: number;
  sortAt?: number;
  seed?: string;
}> = ({ cols, rows, right, signal, cell = 15, gap = 4, appearAt = 0, firstTryAt = 60, sortAt = 120, seed = "qf" }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const total = cols * rows;

  const kinds = useMemo(() => {
    const order = Array.from({ length: total }, (_, i) => i).sort(
      (a, b) => random(`${seed}-${a}`) - random(`${seed}-${b}`),
    );
    const k: Kind[] = new Array(total).fill("wrong");
    order.forEach((idx, rank) => {
      k[idx] = rank < signal ? "signal" : rank < signal + right ? "right" : "wrong";
    });
    return k;
  }, [total, right, signal, seed]);

  const pitch = cell + gap;
  const sort = interpolate(frame, [sortAt, sortAt + 24], [0, 1], { ...clamp, easing: EASE });

  return (
    <svg width={cols * pitch - gap} height={rows * pitch - gap} style={{ overflow: "visible" }}>
      {kinds.map((k, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const appear = interpolate(frame, [appearAt + c * 0.35, appearAt + c * 0.35 + 10], [0, 1], clamp);
        const tried = interpolate(frame, [firstTryAt + r * 0.6, firstTryAt + r * 0.6 + 8], [0, 1], clamp);
        const firstRight = k === "right" || (k === "signal" && random(`${seed}-f-${i}`) > 0.5);
        const base = tried > 0.5 ? (firstRight ? C.teal : C.danger) : `${C.gray}`;
        const fill = k === "signal" && sort > 0.5 ? C.neon : base;
        const opacity =
          appear * (tried > 0.5 ? 0.9 : 0.28) * (k === "signal" ? 1 : interpolate(sort, [0, 1], [1, 0.22]));
        return (
          <rect
            key={i}
            x={c * pitch}
            y={r * pitch}
            width={cell}
            height={cell}
            rx={3}
            fill={fill}
            opacity={opacity}
          />
        );
      })}
    </svg>
  );
};
