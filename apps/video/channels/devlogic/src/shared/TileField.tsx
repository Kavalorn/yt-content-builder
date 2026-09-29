import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "./theme";

const hash = (i: number, seed: number) => {
  const s = Math.sin(i * 91.7 + seed * 47.3 + 12.9) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A field of tiles standing in for a population, where a given `ratio` flips
 * to the "fail" colour. Proportion and scale read at the same time, which a
 * bar chart cannot do — this is the one place the geometry *is* the data.
 *
 * Tiles flip in a deterministic scattered order, not row by row, so the
 * result looks like a survey rather than a progress bar.
 */
export const TileField: React.FC<{
  cols?: number;
  rows?: number;
  /** 0..1 share that ends up marked as failing */
  ratio: number;
  /** frames over which the flip happens */
  from: number;
  to: number;
  failColor?: string;
  passColor?: string;
  gap?: number;
  seed?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 76,
  rows = 30,
  ratio,
  from,
  to,
  failColor = C.danger,
  passColor = C.neon,
  gap = 4,
  seed = 5,
  style,
}) => {
  const frame = useCurrentFrame();
  const total = cols * rows;

  // Stable random order + which tiles are in the failing set.
  const tiles = useMemo(
    () =>
      Array.from({ length: total }, (_, i) => ({
        r: hash(i, seed),
        order: hash(i, seed + 31),
      })),
    [total, seed],
  );

  const progress = interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap,
        width: "100%",
        ...style,
      }}
    >
      {tiles.map((t, i) => {
        const fails = t.r < ratio;
        // Each tile flips once the wave passes its own slot in the order.
        const flipped = fails && progress > t.order;
        return (
          <div
            key={i}
            style={{
              aspectRatio: "1 / 1",
              borderRadius: 2,
              background: flipped
                ? failColor
                : fails
                  ? "#232B33"
                  : passColor,
              opacity: flipped ? 0.9 : fails ? 0.5 : 0.95,
              boxShadow: flipped
                ? `0 0 6px ${failColor}55`
                : fails
                  ? undefined
                  : `0 0 6px ${passColor}66`,
            }}
          />
        );
      })}
    </div>
  );
};
