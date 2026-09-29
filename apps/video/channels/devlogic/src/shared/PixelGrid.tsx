import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * Data drawn as the pixels it was smuggled through: a grid of cells, a subset
 * of them lit, resolved top-to-bottom by a scan line as if a screenshot were
 * being decoded row by row.
 *
 * `TileField` flips a *fraction* of a population to a fail colour and says
 * nothing about arrangement; `UnitGrid` counts one large number as cells;
 * `TernaryGrid` carries signed weights. None of them is a bitmap — a field
 * whose exact on/off arrangement *is* the message, revealed by a sweep rather
 * than staggered in. That is the whole shape of a covert channel or any
 * "the picture is the payload" claim (steganography, QR, a framebuffer), so it
 * lives here rather than in one video's folder.
 *
 * `bits` pins the pattern exactly (row-major); otherwise a seeded field is
 * drawn at `density`. `scanAt` sweeps a resolve line down the grid over
 * `scanDuration`; cells above the line are lit per the pattern, cells below it
 * are dim noise, which reads as "not decoded yet".
 */
export const PixelGrid: React.FC<{
  cols?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  /** Explicit row-major on/off pattern. Overrides `density`/`seed`. */
  bits?: boolean[];
  density?: number;
  seed?: number;
  accent?: string;
  /** Colour of an unresolved (below the scan line) cell. */
  ghost?: string;
  /** Frame the resolve line starts sweeping from the top. */
  scanAt?: number;
  scanDuration?: number;
  label?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 32,
  rows = 18,
  cell = 15,
  gap = 3,
  bits,
  density = 0.46,
  seed = 7,
  accent = C.neon,
  ghost = C.panel,
  scanAt,
  scanDuration = 40,
  label,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const total = cols * rows;
  // Deterministic on/off, so the "message" is stable across every played frame.
  const on = (i: number) => {
    if (bits) return Boolean(bits[i]);
    const x = Math.sin((i + 1) * (12.9898 + seed)) * 43758.5453;
    return x - Math.floor(x) < density;
  };

  // Scan line: 0 → rows over its window. Everything above is resolved.
  const scan =
    scanAt === undefined
      ? rows
      : interpolate(frame, [scanAt, scanAt + scanDuration], [0, rows], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const gridW = cols * cell + (cols - 1) * gap;

  return (
    <div style={{ opacity: appear, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: C.gray,
            textTransform: "uppercase",
            marginBottom: 14,
          }}
        >
          {label}
        </div>
      ) : null}
      <div
        style={{
          position: "relative",
          width: gridW,
          padding: 16,
          borderRadius: 12,
          background: "rgba(11,16,22,0.9)",
          border: `1px solid ${accent}33`,
          boxShadow: `0 24px 70px rgba(0,0,0,0.55), inset 0 0 40px ${accent}0c`,
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
            gap,
          }}
        >
          {Array.from({ length: total }, (_, i) => {
            const rowI = Math.floor(i / cols);
            const resolved = rowI < scan - 0.001;
            const lit = on(i);
            const bg = resolved
              ? lit
                ? accent
                : "rgba(160,170,178,0.10)"
              : `${ghost}88`;
            const isEdge = resolved && rowI > scan - 1.4;
            return (
              <div
                key={i}
                style={{
                  width: cell,
                  height: cell,
                  borderRadius: 2,
                  background: bg,
                  boxShadow: resolved && lit ? glow(accent, 0.25) : "none",
                  opacity: resolved ? 1 : 0.5,
                  outline: isEdge ? `1px solid ${accent}` : "none",
                }}
              />
            );
          })}
        </div>

        {/* The resolve line itself, drawn only while it is inside the grid. */}
        {scan > 0.02 && scan < rows - 0.02 ? (
          <div
            style={{
              position: "absolute",
              left: 8,
              right: 8,
              top: 16 + scan * (cell + gap) - gap / 2,
              height: 2,
              background: accent,
              boxShadow: glow(accent, 0.9),
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
