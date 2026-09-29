import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

const hash = (i: number, seed: number) => {
  const s = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * One solid block coming apart into the pieces it was always made of.
 *
 * The film's first act makes a claim about a substitution — the industry did
 * not shrink the monolith, it replaced it with a swarm — and the only honest
 * way to show a substitution is to keep the material constant. Same number of
 * squares, same total area, before and after: nothing was added and nothing
 * was thrown away, the parts just stopped being one thing. Two separate
 * diagrams side by side would let the viewer suspect the second one is smaller.
 *
 * The break is translation only. The pieces slide apart on their own offsets;
 * nothing scales, so the web renderer never has to resample a growing box
 * (CLAUDE.md rule 5).
 */
export const MonolithBreak: React.FC<{
  /** Frame the block comes apart. */
  at: number;
  breakDuration?: number;
  side?: number;
  /** Size of one piece, in pixels. */
  piece?: number;
  beforeLabel?: string;
  afterLabel?: string;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  at,
  breakDuration = 26,
  side = 8,
  piece = 46,
  beforeLabel,
  afterLabel,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const count = side * side;

  const enter = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const apart = interpolate(frame, [at, at + breakDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const span = side * piece;
  const box = span + 260;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 34,
        opacity: enter,
        ...style,
      }}
    >
      <div style={{ position: "relative", width: box, height: box }}>
        {Array.from({ length: count }).map((_, i) => {
          const col = i % side;
          const row = Math.floor(i / side);
          // Outward drift plus a deterministic wobble, so the swarm reads as
          // scattered rather than as a grid with wider gutters.
          const dx = (col - (side - 1) / 2) * 15 + (hash(i, 1) - 0.5) * 42;
          const dy = (row - (side - 1) / 2) * 15 + (hash(i, 2) - 0.5) * 42;
          const lit = apart > 0.2 ? hash(i, 5) > 0.72 : true;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (box - span) / 2 + col * piece,
                top: (box - span) / 2 + row * piece,
                width: piece - (apart > 0 ? 4 : 0),
                height: piece - (apart > 0 ? 4 : 0),
                transform: `translate(${dx * apart}px, ${dy * apart}px)`,
                background: lit ? `${accent}${apart > 0.4 ? "55" : "3a"}` : `${C.panel}55`,
                border: `1px solid ${lit ? `${accent}${apart > 0.4 ? "cc" : "55"}` : `${C.panel}`}`,
                borderRadius: apart > 0 ? 5 : 0,
                boxShadow: lit && apart > 0.4 ? glow(accent, 0.3) : "none",
              }}
            />
          );
        })}
      </div>

      <div style={{ height: 40, position: "relative", width: box }}>
        {[
          { text: beforeLabel, show: 1 - apart },
          { text: afterLabel, show: apart },
        ].map((l, i) =>
          l.text ? (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                textAlign: "center",
                fontFamily: F.bold,
                fontSize: 34,
                color: i === 0 ? C.gray : C.white,
                opacity: Math.max(0, l.show * 1.6 - 0.6),
              }}
            >
              {l.text}
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
};
