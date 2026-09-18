import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

const rnd = (i: number, k: number, seed: number) => {
  const x = Math.sin(i * 39.7 + k * 83.1 + seed * 27.5) * 43758.5453;
  return x - Math.floor(x);
};

const blob = (cx: number, cy: number, r: number, id: number, seed: number) => {
  const pts: string[] = [];
  const n = 14;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.66 + rnd(id, i, seed) * 0.5);
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
};

/**
 * A patch of electron micrograph: membranes as grey closed contours on noise.
 * This is what the whole field is actually looking at, and the reason the work
 * took decades — `trace` draws the outline a human used to have to put there
 * by hand, `tiles` draws the seams of the field of view it was stitched from.
 */
export const Micrograph: React.FC<{
  size?: number;
  seed?: number;
  cells?: number;
  /** The hand-drawn contour, and the frame it is traced. */
  trace?: boolean;
  traceAt?: number;
  traceColor?: string;
  traceOver?: number;
  /** Tile seams per side — the frame is stitched, not photographed. */
  tiles?: number;
  tilesAt?: number;
  caption?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  size = 420,
  seed = 2,
  cells = 26,
  trace = false,
  traceAt = 0,
  traceColor = C.neon,
  traceOver = 40,
  tiles = 0,
  tilesAt = 0,
  caption,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const traceP = interpolate(frame, [traceAt, traceAt + traceOver], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tilesP = interpolate(frame, [tilesAt, tilesAt + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const shapes = Array.from({ length: cells }, (_, i) => ({
    cx: rnd(i, 1, seed) * size,
    cy: rnd(i, 2, seed) * size,
    r: size * (0.045 + rnd(i, 3, seed) * 0.07),
    id: i,
  }));
  const hero = blob(size * 0.5, size * 0.46, size * 0.17, 99, seed);

  return (
    <div style={{ width: size, opacity: enter, ...style }}>
      <svg width={size} height={size} style={{ display: "block", borderRadius: 10 }}>
        <rect x={0} y={0} width={size} height={size} fill="#171a1e" />
        {Array.from({ length: 220 }, (_, i) => (
          <circle
            key={i}
            cx={rnd(i, 11, seed) * size}
            cy={rnd(i, 12, seed) * size}
            r={1 + rnd(i, 13, seed) * 1.4}
            fill="#ffffff"
            opacity={0.05 + rnd(i, 14, seed) * 0.08}
          />
        ))}
        {shapes.map((s) => (
          <path
            key={s.id}
            d={blob(s.cx, s.cy, s.r, s.id, seed)}
            fill="rgba(255,255,255,0.035)"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth={2}
          />
        ))}
        <path d={hero} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.42)" strokeWidth={2} />
        {trace ? (
          <path
            d={hero}
            fill="none"
            stroke={traceColor}
            strokeWidth={3.5}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - traceP}
            style={{ filter: `drop-shadow(0 0 8px ${traceColor})` }}
          />
        ) : null}
        {tiles > 0
          ? Array.from({ length: tiles - 1 }, (_, i) => (
              <g key={i} opacity={tilesP * 0.7}>
                <line
                  x1={((i + 1) * size) / tiles}
                  y1={0}
                  x2={((i + 1) * size) / tiles}
                  y2={size}
                  stroke={C.neon}
                  strokeWidth={1}
                  strokeDasharray="5 6"
                />
                <line
                  x1={0}
                  y1={((i + 1) * size) / tiles}
                  x2={size}
                  y2={((i + 1) * size) / tiles}
                  stroke={C.neon}
                  strokeWidth={1}
                  strokeDasharray="5 6"
                />
              </g>
            ))
          : null}
        <rect
          x={0.5}
          y={0.5}
          width={size - 1}
          height={size - 1}
          fill="none"
          stroke={`${C.gray}55`}
          strokeWidth={1}
        />
      </svg>
      {caption ? (
        <div
          style={{
            marginTop: 12,
            fontFamily: F.regular,
            fontSize: 20,
            letterSpacing: 2,
            color: C.gray,
            textAlign: "center",
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};
