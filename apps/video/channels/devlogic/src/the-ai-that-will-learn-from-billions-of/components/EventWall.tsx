import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { CollisionEvent } from "../../shared/CollisionEvent";
import { Icon } from "../../shared/Icons";
import { C, EASE, F } from "../../shared/theme";

/**
 * A wall of small simulated collisions — the training set seen as what it is
 * made of. Tiles arrive from the centre outward (`at`, `every`), each one
 * firing its own event, and `stampAt` sweeps a "SIM" tag across them so the
 * whole wall is labelled as simulated in one gesture. `keyAt` adds a neon
 * tick to each tile: every one of them comes with its answer.
 */
export const EventWall: React.FC<{
  cols?: number;
  rows?: number;
  tile?: number;
  gap?: number;
  at?: number;
  every?: number;
  stampAt?: number;
  stampLabel?: string;
  keyAt?: number;
  /** 0–1 opacity of the tracks (the truth layer) in each tile. */
  truth?: number;
  dim?: number;
  seed?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  cols = 8,
  rows = 4,
  tile = 190,
  gap = 18,
  at = 0,
  every = 1.2,
  stampAt,
  stampLabel = "SIM",
  keyAt,
  truth = 1,
  dim = 1,
  seed = 40,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const cells = Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const d = Math.hypot(c - (cols - 1) / 2, (r - (rows - 1) / 2) * 1.4);
    return { i, c, r, d };
  });
  const maxD = Math.max(...cells.map((c) => c.d));

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${tile}px)`,
        gap,
        opacity: dim,
        ...style,
      }}
    >
      {cells.map((cell) => {
        const t0 = Math.round(at + cell.d * every * 6);
        const p = interpolate(frame, [t0, t0 + 10], [0, 1], { ...clamp, easing: EASE });
        const sweep = stampAt === undefined ? 0 : interpolate(frame, [stampAt + (cell.c / cols) * 16, stampAt + (cell.c / cols) * 16 + 8], [0, 1], clamp);
        const key = keyAt === undefined ? 0 : interpolate(frame, [keyAt + (cell.d / maxD) * 20, keyAt + (cell.d / maxD) * 20 + 8], [0, 1], clamp);
        return (
          <div
            key={cell.i}
            style={{
              position: "relative",
              width: tile,
              height: tile,
              borderRadius: 14,
              background: `${C.bgDeep}cc`,
              border: `1px solid ${sweep > 0 ? `${accent}88` : `${C.teal}33`}`,
              overflow: "hidden",
              opacity: p,
              translate: `0px ${(1 - p) * 10}px`,
            }}
          >
            <CollisionEvent seed={seed + cell.i * 7} count={6} size={tile} drawAt={t0} drawOver={16} truth={truth} detector={0.7} />
            {sweep > 0 ? (
              <div
                style={{
                  position: "absolute",
                  top: 8,
                  left: 8,
                  padding: "2px 8px",
                  borderRadius: 6,
                  background: accent,
                  color: C.bg,
                  fontFamily: F.mono,
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: 1.5,
                  opacity: sweep,
                }}
              >
                {stampLabel}
              </div>
            ) : null}
            {key > 0 ? (
              <div
                style={{
                  position: "absolute",
                  right: 8,
                  bottom: 8,
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  background: accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: key,
                }}
              >
                <Icon name="check" size={16} color={C.bg} strokeWidth={3.2} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
