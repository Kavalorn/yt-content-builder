import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE_IO, mixHex } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type FieldPattern = "psych" | "v" | "rings" | ((x: number, y: number) => number);

const PRESETS: Record<"psych" | "v" | "rings", (x: number, y: number) => number> = {
  psych: (x, y) =>
    0.5 +
    0.5 *
      Math.sin(11 * x + 3 * Math.sin(7 * y)) *
      Math.cos(9 * y + 2.4 * Math.sin(6 * x)),
  v: (x, y) => {
    // Distance to the two strokes of a V spanning the field.
    const seg = (ax: number, ay: number, bx: number, by: number) => {
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
    };
    const d = Math.min(seg(0.18, 0.15, 0.5, 0.85), seg(0.82, 0.15, 0.5, 0.85));
    return Math.exp(-(d * d) / 0.006) * 0.9 + 0.08 * Math.sin(30 * d);
  },
  rings: (x, y) => 0.5 + 0.5 * Math.cos(Math.hypot(x - 0.5, y - 0.5) * 34),
};

/**
 * Random static turning into a picture step by step — the optimisation loop
 * behind feature visualisation, diffusion denoising, or any "nudge the pixels
 * until the number goes up" process.
 *
 * `PixelGrid` reveals bits that were always there with a scan line;
 * `DenoiseField` shows a picture that does not exist yet being *found*: every
 * cell starts as noise that re-rolls each iteration (`stepEvery` frames), and
 * the noise shrinks while the target pattern grows as `at` → `at + over`
 * runs. `murky` leaves a floor of noise and flat contrast in the finished
 * picture — the same neuron, seen through a worse instrument — so a
 * before/after pair is the same component with one number changed.
 */
export const DenoiseField: React.FC<{
  cols?: number;
  rows?: number;
  cell?: number;
  pattern?: FieldPattern;
  palette?: [string, string, string];
  at?: number;
  over?: number;
  /** Fixed progress 0…1; overrides `at`/`over`. */
  progress?: number;
  stepEvery?: number;
  murky?: number;
  seed?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 48,
  rows = 32,
  cell = 12,
  pattern = "psych",
  palette = ["#0E1115", C.teal, C.neon],
  at = 0,
  over = 90,
  progress,
  stepEvery = 3,
  murky = 0,
  seed = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const t =
    progress ?? interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE_IO });
  const f = typeof pattern === "function" ? pattern : PRESETS[pattern];
  const step = Math.floor(Math.max(0, frame) / Math.max(1, stepEvery));
  const noiseAmp = Math.max(murky * 0.45, 1 - t);
  const contrast = 1 - murky * 0.55;

  const tone = (v: number) => {
    const k = Math.max(0, Math.min(1, v));
    return k < 0.5 ? mixHex(palette[0], palette[1], k * 2) : mixHex(palette[1], palette[2], (k - 0.5) * 2);
  };

  const cells: React.ReactNode[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const target = 0.5 + (f((i + 0.5) / cols, (j + 0.5) / rows) - 0.5) * contrast;
      // Murky noise is frozen in place: a bad picture, not a live process.
      const nKey = murky > 0 && t >= 1 ? 0 : step;
      const noise = random(`df-${seed}-${i}-${j}-${nKey}`);
      const v = target * (1 - noiseAmp) + noise * noiseAmp;
      cells.push(
        <rect key={`${i}-${j}`} x={i * cell} y={j * cell} width={cell + 0.5} height={cell + 0.5} fill={tone(v)} />,
      );
    }
  }

  return (
    <svg
      width={cols * cell}
      height={rows * cell}
      viewBox={`0 0 ${cols * cell} ${rows * cell}`}
      style={{ display: "block", filter: murky > 0 ? `blur(${murky * 2.5}px)` : undefined, ...style }}
    >
      {cells}
    </svg>
  );
};
