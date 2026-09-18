import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/** Deterministic 0…1 hash — the raster has to be identical on every frame. */
const rnd = (a: number, b: number, seed: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Activity over time, one row per unit: who fired, and when.
 *
 * This is the one picture that separates an event-driven system from a clocked
 * one, and neither `TokenStream` nor `TrackLanes` can make it. `TokenStream` is
 * a single sequence with a statement about its history; `TrackLanes` draws
 * regions long enough to carry labels, which is the wrong shape for events that
 * have no duration. Here the claim is density: `dense` fills every cell in
 * every column, so a machine that touches all of its weights on every cycle is
 * a solid block of light, and a brain that answers the same question with a
 * scatter of dots is visibly the same grid with almost nothing in it.
 *
 * `clock` draws the column grid those events are forced onto, and `asyncAt`
 * is the frame it stops applying — the events drift off the ruled columns and
 * the ruler fades, which is precisely what "we removed the clock" means.
 */
export const SpikeRaster: React.FC<{
  /** Units — one row each. */
  rows?: number;
  /** Time slots across the width. */
  cols?: number;
  /** Every unit active in every slot. Overrides `density`. */
  dense?: boolean;
  /** Share of cells that fire, 0…1. */
  density?: number;
  /** Draw the clock columns the events are aligned to. */
  clock?: boolean;
  /** Frame the clock stops applying: events slip off the grid, the grid fades. */
  asyncAt?: number;
  /** Events smear horizontally — timing the instrument could not resolve. */
  blur?: number;
  blurAt?: number;
  /** Frames the field takes to fill in from the left. */
  revealOver?: number;
  label?: string;
  sub?: string;
  /** Caption under the time axis. */
  axisLabel?: string;
  accent?: string;
  /** Width of one event tick. */
  tick?: number;
  rowHeight?: number;
  colWidth?: number;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  rows = 18,
  cols = 44,
  dense = false,
  density = 0.045,
  clock = false,
  asyncAt,
  blur = 0,
  blurAt = 0,
  revealOver = 34,
  label,
  sub,
  axisLabel,
  accent = C.neon,
  tick = 5,
  rowHeight = 20,
  colWidth = 26,
  seed = 7,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const w = cols * colWidth;
  const h = rows * rowHeight;

  const reveal = interpolate(frame, [delay, delay + revealOver], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // 0 → clocked, 1 → free-running.
  const free =
    asyncAt === undefined
      ? 0
      : interpolate(frame, [asyncAt, asyncAt + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const smear =
    blur > 0
      ? blur *
        interpolate(frame, [blurAt, blurAt + 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        })
      : 0;

  const cells: { x: number; y: number; on: number }[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const v = rnd(r, c, seed);
      if (!dense && v > density) continue;
      const slip = (rnd(r, c, seed + 31) - 0.5) * colWidth * 0.8 * free;
      cells.push({
        x: c * colWidth + (colWidth - tick) / 2 + slip,
        y: r * rowHeight + 3,
        on: (c + 0.5) / cols,
      });
    }
  }

  return (
    <div style={{ width: w, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 30,
            color: C.white,
            marginBottom: 6,
            opacity: reveal > 0 ? 1 : 0,
          }}
        >
          {label}
        </div>
      ) : null}
      {sub ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 21,
            color: C.gray,
            marginBottom: 14,
          }}
        >
          {sub}
        </div>
      ) : null}

      <svg width={w} height={h} style={{ display: "block", filter: smear ? `blur(${smear}px)` : undefined }}>
        <rect
          x={0}
          y={0}
          width={w}
          height={h}
          fill={`${C.bgDeep}cc`}
          stroke={`${C.gray}33`}
          strokeWidth={1}
          rx={8}
        />
        {clock
          ? Array.from({ length: cols + 1 }, (_, c) => (
              <line
                key={c}
                x1={c * colWidth}
                y1={0}
                x2={c * colWidth}
                y2={h}
                stroke={`${C.gray}55`}
                strokeWidth={1}
                opacity={(1 - free) * (reveal > 0 ? 1 : 0)}
              />
            ))
          : null}
        {cells.map((cell, i) => (
          <rect
            key={i}
            x={cell.x}
            y={cell.y}
            width={tick}
            height={rowHeight - 6}
            rx={2}
            fill={accent}
            opacity={cell.on <= reveal ? (dense ? 0.85 : 1) : 0}
          />
        ))}
      </svg>

      {axisLabel ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginTop: 10,
            fontFamily: F.regular,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          <span style={{ flex: 1, height: 1, background: `${C.gray}44` }} />
          {axisLabel}
          <span style={{ flex: 1, height: 1, background: `${C.gray}44` }} />
        </div>
      ) : null}
    </div>
  );
};
