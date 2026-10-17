import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, mixHex } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A bundle of threads that is either a knot or a set of parallel lines — and
 * the move between the two.
 *
 * Every "it looks like a mess" claim in a film is a claim about this picture,
 * and the interesting ones are about which way it moves: a network said to be
 * a knot that turns out to be neat threads once you stop pulling, or clean
 * lines that a bad tool ties up. `FlowChain`, `CircuitGraph` and `Multiplex`
 * all draw *routes*; none of them can draw the same strands being tangled and
 * then not, which is the whole argument here. The threads keep their identity
 * through the morph (same count, same order at the ends), so the viewer can
 * see that nothing was added or removed — only the arrangement changed.
 *
 * `from` → `to` is the tangle level (1 = knot, 0 = parallel), animated over
 * `at` … `at + over`. Colour follows the level, from `color` to `knotColor`.
 */
export const Tangle: React.FC<{
  threads?: number;
  width?: number;
  height?: number;
  from?: number;
  to?: number;
  at?: number;
  over?: number;
  drawAt?: number;
  drawOver?: number;
  color?: string;
  knotColor?: string;
  strokeWidth?: number;
  seed?: number;
  style?: React.CSSProperties;
}> = ({
  threads = 7,
  width = 1000,
  height = 420,
  from = 1,
  to = 1,
  at = 0,
  over = 40,
  drawAt,
  drawOver = 30,
  color = C.neon,
  knotColor = C.danger,
  strokeWidth = 4,
  seed = 7,
  style,
}) => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [at, at + over], [from, to], { ...clamp, easing: EASE_IO });
  const draw =
    drawAt === undefined
      ? 1
      : interpolate(frame, [drawAt, drawAt + drawOver], [0, 1], { ...clamp, easing: EASE });
  const n = Math.max(2, threads);
  const spacing = (height * 0.72) / (n - 1);
  const cy = height / 2;
  const samples = 150;
  const stroke = mixHex(color, knotColor, k);

  const paths = Array.from({ length: n }, (_, i) => {
    const yPar = cy + (i - (n - 1) / 2) * spacing;
    const r = (j: number) => random(`tangle-${seed}-${i}-${j}`);
    const f1 = 2 + r(1) * 2.5;
    const f2 = 1.5 + r(2) * 2;
    const f3 = 0.8 + r(3) * 1.6;
    const p1 = r(4) * Math.PI * 2;
    const p2 = r(5) * Math.PI * 2;
    const p3 = r(6) * Math.PI * 2;
    let d = "";
    for (let j = 0; j <= samples; j++) {
      const s = j / samples;
      const e = Math.pow(Math.sin(Math.PI * s), 1.4);
      const dx = e * width * 0.1 * Math.sin(2 * Math.PI * f1 * s + p1);
      const dy =
        e * (cy - yPar) * 0.85 +
        e * height * 0.3 * Math.sin(2 * Math.PI * f2 * s + p2) * Math.cos(2 * Math.PI * f3 * s + p3);
      const x = s * width + k * dx;
      const y = yPar + k * dy;
      d += `${j === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return d;
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: "visible", filter: `drop-shadow(0 0 6px ${stroke}88)`, ...style }}
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          fill="none"
          stroke={stroke}
          strokeOpacity={0.55 + 0.45 * ((i % 3) / 2)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 1"
          strokeDashoffset={1 - draw}
        />
      ))}
    </svg>
  );
};
