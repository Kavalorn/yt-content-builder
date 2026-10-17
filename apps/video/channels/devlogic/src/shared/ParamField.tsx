import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** `k` distinct cell indices out of `n`, the same on every render. */
const pick = (n: number, k: number, key: string) => {
  const out = new Set<number>();
  let j = 0;
  while (out.size < Math.min(k, n)) {
    out.add(Math.floor(random(`${key}-${j}`) * n));
    j += 1;
  }
  return out;
};

/**
 * A whole model's parameters at true count — one cell per unit (816 cells for
 * 816B) — and the scattered sliver of them that one token actually wakes.
 *
 * With `rerouteEvery`, a new token passes every so many frames and lights a
 * different `active` set while the last one fades as an afterglow, so the
 * field shimmers: every part gets used, never more than the sliver at once.
 * `denseAt` flips it to the other rule — a sweep lights every cell, the
 * picture of a dense model dragging all of its weights through the chip.
 *
 * `ExpertGrid` is a small, static residency diagram (dozens of cells, one lit
 * set that never changes) and cannot carry a ratio like 42 / 816 honestly.
 * `MoeLayer` is one layer's routing with a router and wires — the mechanism,
 * not the mass. This is the mass: drawn in SVG so a thousand cells stay cheap.
 */
export const ParamField: React.FC<{
  /** Total cells. Pick a unit so this is the real number (816 → 1B each). */
  cells?: number;
  cols?: number;
  cell?: number;
  gap?: number;
  /** Cells one token lights. */
  active?: number;
  /** Frame the first token passes. Before it, the field is all idle. */
  routeAt?: number;
  /** A new token every N frames. Omit for a single, held pick. */
  rerouteEvery?: number;
  /** Frame the rerouting stops and the last pick holds. */
  holdAt?: number;
  /** Frame every cell lights — the dense rule. */
  denseAt?: number;
  denseColor?: string;
  /** Frames the dense sweep takes to cross the field. */
  denseOver?: number;
  /** Cells fade in over this many frames, in a diagonal wave. */
  revealOver?: number;
  /** Opacity of an idle cell's outline (0…1). */
  idle?: number;
  accent?: string;
  label?: string;
  sub?: string;
  seed?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cells = 816,
  cols = 48,
  cell = 22,
  gap = 6,
  active = 42,
  routeAt,
  rerouteEvery,
  holdAt,
  denseAt,
  denseColor = C.neon,
  denseOver = 18,
  revealOver = 30,
  idle = 0.45,
  accent = C.neon,
  label,
  sub,
  seed = "field",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const rows = Math.ceil(cells / cols);
  const pitch = cell + gap;
  const w = cols * pitch - gap;
  const h = rows * pitch - gap;

  const routed = routeAt !== undefined && frame >= routeAt;
  const clock = holdAt !== undefined ? Math.min(frame, holdAt) : frame;
  const round =
    routed && rerouteEvery ? Math.max(0, Math.floor((clock - (routeAt ?? 0)) / rerouteEvery)) : 0;
  const roundStart = (routeAt ?? 0) + round * (rerouteEvery ?? 0);
  const lit = routed ? pick(cells, active, `${seed}-${round}`) : new Set<number>();
  const prev = routed && round > 0 ? pick(cells, active, `${seed}-${round - 1}`) : new Set<number>();
  const since = frame - roundStart;
  const flash = interpolate(since, [0, 4, 14], [0.35, 1, 0.82], clamp);
  const trail = interpolate(since, [0, 10], [0.55, 0], clamp);

  const textP = interpolate(frame, [delay + revealOver, delay + revealOver + 14], [0, 1], {
    ...clamp,
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 26,
        ...style,
      }}
    >
      <svg width={w} height={h} style={{ overflow: "visible" }}>
        {Array.from({ length: cells }, (_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const wave = (col / cols + row / rows) / 2;
          const appear = interpolate(
            frame,
            [delay + wave * revealOver, delay + wave * revealOver + 10],
            [0, 1],
            clamp,
          );
          const dense =
            denseAt === undefined
              ? 0
              : interpolate(frame, [denseAt + (col / cols) * denseOver, denseAt + (col / cols) * denseOver + 6], [0, 1], clamp);
          const on = lit.has(i) ? flash : prev.has(i) ? trail : 0;
          const heat = Math.max(on, dense);
          const color = dense > on ? denseColor : accent;
          return (
            <rect
              key={i}
              x={col * pitch}
              y={row * pitch}
              width={cell}
              height={cell}
              rx={cell * 0.22}
              fill={heat > 0 ? color : C.panel}
              fillOpacity={heat > 0 ? 0.25 + heat * 0.7 : 0.35}
              stroke={heat > 0.3 ? color : C.gray}
              strokeOpacity={heat > 0.3 ? 1 : idle * 0.6}
              strokeWidth={1}
              opacity={appear}
              style={heat > 0.6 ? { filter: `drop-shadow(0 0 5px ${color})` } : undefined}
            />
          );
        })}
      </svg>

      {label ? (
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 30,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.white,
            opacity: textP,
          }}
        >
          {label}
        </div>
      ) : null}
      {sub ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: C.gray,
            opacity: textP,
            marginTop: -12,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
