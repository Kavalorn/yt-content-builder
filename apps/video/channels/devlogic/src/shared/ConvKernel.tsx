import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/** Deterministic 0…1 per cell, so a feature map looks like data. */
const hash = (i: number) => {
  const x = Math.sin(i * 78.233 + 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A convolution drawn as what it is: a window walking an input grid and
 * writing one number per position into a feature map.
 *
 * `ExpertGrid` and `TernaryGrid` also draw matrices of cells, but both are
 * statements about *storage* — which weights exist and where they live. A
 * convolution is a statement about work: the same small window applied over
 * and over, and the cost is the number of times "over and over" happens. That
 * only reads if the window visibly moves and the output visibly fills behind
 * it.
 *
 * `instantAt` fills the whole map in a single frame instead. That is the
 * cheapest possible way to say "the same result, in one pass" — the identical
 * picture with the walk deleted — so an analog or optical claim can be
 * compared against the digital one without a second diagram.
 */
export const ConvKernel: React.FC<{
  rows?: number;
  cols?: number;
  /** Window size, k × k. */
  kernel?: number;
  cell?: number;
  gap?: number;
  /** Frame the window takes its first position. */
  stepAt?: number;
  /** Frames per window position. */
  stepEvery?: number;
  /** Cut the walk short — for when the point is made before the map is full. */
  steps?: number;
  /** Fill the entire map on this frame instead of walking it. */
  instantAt?: number;
  inLabel?: string;
  outLabel?: string;
  /** Caption under the arrow between the two grids. */
  note?: string;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  rows = 8,
  cols = 8,
  kernel = 3,
  cell = 34,
  gap = 4,
  stepAt,
  stepEvery = 7,
  steps,
  instantAt,
  inLabel,
  outLabel,
  note,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const pitch = cell + gap;
  const outRows = rows - kernel + 1;
  const outCols = cols - kernel + 1;
  const total = steps ?? outRows * outCols;

  const inW = cols * pitch - gap;
  const inH = rows * pitch - gap;
  const outW = outCols * pitch - gap;
  const outH = outRows * pitch - gap;
  const arrowW = 190;
  const width = inW + arrowW + outW;
  const height = Math.max(inH, outH) + 62;
  const inTop = (height - 30 - inH) / 2 + 30;
  const outTop = (height - 30 - outH) / 2 + 30;
  const outLeft = inW + arrowW;

  const instant = instantAt !== undefined && frame >= instantAt;
  const walked =
    stepAt === undefined
      ? 0
      : Math.max(0, Math.min(total, Math.floor((frame - stepAt) / stepEvery) + 1));
  const done = instant ? total : walked;
  const cursor = Math.min(total - 1, Math.max(0, walked - 1));

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const winR = Math.floor(cursor / outCols);
  const winC = cursor % outCols;
  const showWindow = stepAt !== undefined && frame >= stepAt && !instant && walked < total + 1;

  return (
    <div style={{ width, opacity: appear, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {inLabel ? (
          <text
            x={0}
            y={20}
            fill={C.gray}
            style={{ fontFamily: F.regular, fontSize: 23 }}
          >
            {inLabel}
          </text>
        ) : null}
        {outLabel ? (
          <text
            x={outLeft}
            y={20}
            fill={C.gray}
            style={{ fontFamily: F.regular, fontSize: 23 }}
          >
            {outLabel}
          </text>
        ) : null}

        {/* input */}
        {Array.from({ length: rows * cols }, (_, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const v = 0.12 + hash(i) * 0.4;
          return (
            <rect
              key={`in-${i}`}
              x={c * pitch}
              y={inTop + r * pitch}
              width={cell}
              height={cell}
              rx={4}
              fill={`${C.gray}${Math.round(v * 255)
                .toString(16)
                .padStart(2, "0")}`}
            />
          );
        })}

        {showWindow ? (
          <rect
            x={winC * pitch - 3}
            y={inTop + winR * pitch - 3}
            width={kernel * pitch - gap + 6}
            height={kernel * pitch - gap + 6}
            rx={6}
            fill={`${accent}22`}
            stroke={accent}
            strokeWidth={2.5}
            style={{ filter: `drop-shadow(0 0 12px ${accent}aa)` }}
          />
        ) : null}

        {/* arrow */}
        <line
          x1={inW + 34}
          y1={height / 2 + 12}
          x2={outLeft - 34}
          y2={height / 2 + 12}
          stroke={`${accent}88`}
          strokeWidth={2}
        />
        <path
          d={`M ${outLeft - 34} ${height / 2 + 12} l -13 -8 M ${outLeft - 34} ${height / 2 + 12} l -13 8`}
          stroke={accent}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
        {note ? (
          <text
            x={inW + arrowW / 2}
            y={height / 2 + 52}
            textAnchor="middle"
            fill={C.gray}
            style={{ fontFamily: F.mono, fontSize: 21 }}
          >
            {note}
          </text>
        ) : null}

        {/* feature map */}
        {Array.from({ length: outRows * outCols }, (_, i) => {
          const r = Math.floor(i / outCols);
          const c = i % outCols;
          const filled = i < done;
          const v = 0.25 + hash(i + 999) * 0.75;
          return (
            <rect
              key={`out-${i}`}
              x={outLeft + c * pitch}
              y={outTop + r * pitch}
              width={cell}
              height={cell}
              rx={4}
              fill={filled ? accent : C.panel}
              opacity={filled ? v : 0.4}
              style={filled ? { filter: `drop-shadow(0 0 6px ${accent}55)` } : undefined}
            />
          );
        })}
      </svg>
    </div>
  );
};
