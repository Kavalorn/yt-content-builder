import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

const hash = (i: number, seed: number) => {
  const s = Math.sin(i * 157.31 + seed * 71.9) * 43758.5453;
  return s - Math.floor(s);
};

/** Which cells of the pool this token lights. Deterministic, so the same
 *  token lights the same circuit every time it appears in the film. */
const circuitOf = (token: number, count: number, active: number) => {
  const set = new Set<number>();
  let i = 0;
  while (set.size < active && i < active * 12) {
    set.add(Math.floor(hash(i, token + 1) * count));
    i++;
  }
  return set;
};

/**
 * The pool of experts, and a different handful of it lighting up for every
 * token of one sentence.
 *
 * `ExpertGrid` states the residency rule once — this many cells are hot, the
 * rest are parked — and it is the right picture for "a sparse model is mostly
 * asleep". It cannot state the thing this film turns on twice: that the set
 * changes on *every token*, so the circuit is assembled per fragment and
 * nothing about it can be cached. That claim only exists in time, so it is
 * drawn in time: one grid, one moving token, and a pattern that never repeats.
 */
export const RouteMosaic: React.FC<{
  tokens: string[];
  cols?: number;
  rows?: number;
  /** Cells lit per token. */
  active?: number;
  /** Frame the first token lands. */
  startAt?: number;
  /** Frames each token holds. */
  every?: number;
  label?: string;
  accent?: string;
  cell?: number;
  gap?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  tokens,
  cols = 16,
  rows = 16,
  active = 8,
  startAt = 0,
  every = 18,
  label,
  accent = C.neon,
  cell = 26,
  gap = 5,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const count = cols * rows;

  const step = Math.floor((frame - startAt) / every);
  const index = Math.max(-1, Math.min(tokens.length - 1, step));
  const lit = index >= 0 ? circuitOf(index, count, active) : new Set<number>();
  const since = frame - (startAt + index * every);

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 64,
        opacity: enter,
        ...style,
      }}
    >
      <div style={{ width: 460 }}>
        {label ? (
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 22,
            }}
          >
            {label}
          </div>
        ) : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {tokens.map((t, i) => {
            const on = i === index;
            const past = i < index;
            return (
              <div
                key={`${t}-${i}`}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  fontFamily: F.mono,
                  fontSize: 28,
                  color: on ? C.white : past ? C.gray : `${C.gray}55`,
                  background: on ? `${accent}22` : "transparent",
                  border: `1px solid ${on ? `${accent}aa` : "transparent"}`,
                  boxShadow: on ? glow(accent, 0.35) : "none",
                }}
              >
                {t}
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap,
        }}
      >
        {Array.from({ length: count }).map((_, i) => {
          const on = lit.has(i);
          const pop = on
            ? interpolate(since, [0, 5], [0.35, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })
            : 0;
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 4,
                background: on ? `${accent}${pop > 0.8 ? "dd" : "88"}` : `${C.panel}55`,
                border: `1px solid ${on ? accent : `${C.panel}`}`,
                boxShadow: on ? glow(accent, 0.5 * pop) : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
