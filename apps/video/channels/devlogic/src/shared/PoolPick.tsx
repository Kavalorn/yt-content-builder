import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type PoolPickItem = {
  index: number;
  label: string;
  icon?: IconName;
  color?: string;
};

/**
 * A large pool of interchangeable units — MCP servers, tools, plugins — and
 * the few of them one task actually reaches for, wired to the thing that uses
 * them.
 *
 * `UnitGrid` states a size and fills in reading order, like a progress bar;
 * `ExpertGrid` says how much of a network is resident; `TopKGate` ranks a
 * short scored list. None of them shows "everything is connected, almost
 * nothing is used": here every tile is a small server face with its own tool
 * pips, the pool comes alive in random order (things being plugged in, not a
 * bar filling), and on `pickAt` the named `picks` light up with callouts while
 * the rest drop to `dimTo` — still drawn, still there. `sink` is a point in
 * the component's own coordinates the picks wire into on `wireAt` (a script,
 * an agent), so the selection reads as "composed into one thing".
 */
export const PoolPick: React.FC<{
  cols?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  /** Tool marks drawn on each tile. */
  pips?: number;
  fillAt?: number;
  fillOver?: number;
  /** How many tiles end up connected. Defaults to all. */
  lit?: number;
  picks?: PoolPickItem[];
  pickAt?: number;
  pickEvery?: number;
  dimTo?: number;
  sink?: { x: number; y: number };
  wireAt?: number;
  /** Live connected-count over the top-right corner, e.g. "servers". */
  counterLabel?: string;
  accent?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 50,
  rows = 20,
  cell = 24,
  gap = 7,
  pips = 3,
  fillAt = 0,
  fillOver = 60,
  lit,
  picks = [],
  pickAt,
  pickEvery = 6,
  dimTo = 0.2,
  sink,
  wireAt,
  counterLabel,
  accent = C.neon,
  seed = 7,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const count = cols * rows;
  const target = lit ?? count;
  const W = cols * (cell + gap) - gap;
  const H = rows * (cell + gap) - gap;
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], clamp);

  // Seeded shuffle → each tile's place in the connection order.
  const rank = React.useMemo(() => {
    const keys = Array.from({ length: count }, (_, i) => random(`pool-${seed}-${i}`));
    const order = keys.map((_, i) => i).sort((a, b) => keys[a] - keys[b]);
    const r = new Array<number>(count);
    order.forEach((tile, k) => {
      r[tile] = k;
    });
    return r;
  }, [count, seed]);

  const filled = interpolate(frame, [fillAt, fillAt + fillOver], [0, target], clamp);
  const dim =
    pickAt === undefined ? 1 : interpolate(frame, [pickAt, pickAt + 16], [1, dimTo], { ...clamp, easing: EASE });
  const pickP = picks.map((_, k) =>
    pickAt === undefined
      ? 0
      : interpolate(frame, [pickAt + k * pickEvery, pickAt + k * pickEvery + 12], [0, 1], { ...clamp, easing: EASE }),
  );
  const pickedSet = new Map(picks.map((p, k) => [p.index, k]));
  const center = (i: number) => ({
    x: (i % cols) * (cell + gap) + cell / 2,
    y: Math.floor(i / cols) * (cell + gap) + cell / 2,
  });

  const pipW = cell * 0.46;
  const pipStep = (cell - 8) / (pips + 1);

  return (
    <div style={{ position: "relative", width: W, height: H, opacity: enter, ...style }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {Array.from({ length: count }, (_, i) => {
          const k = pickedSet.get(i);
          const pk = k === undefined ? 0 : pickP[k];
          const on = Math.max(0, Math.min(1, filled - rank[i]));
          const tint = k === undefined ? accent : (picks[k].color ?? accent);
          const x = (i % cols) * (cell + gap);
          const y = Math.floor(i / cols) * (cell + gap);
          const o = (0.22 + on * 0.78) * (k === undefined ? dim : 1);
          return (
            <g key={i} opacity={o}>
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                rx={3}
                fill={`${tint}${pk > 0 ? "99" : on > 0 ? "26" : "0c"}`}
                stroke={`${tint}${pk > 0 ? "ff" : on > 0 ? "99" : "26"}`}
                strokeWidth={pk > 0 ? 2 : 1}
              />
              {on > 0
                ? Array.from({ length: pips }, (__, j) => (
                    <rect
                      key={j}
                      x={x + 4}
                      y={y + 4 + pipStep * (j + 1) - 1}
                      width={pipW}
                      height={2}
                      fill={pk > 0 ? C.white : `${tint}aa`}
                    />
                  ))
                : null}
              {on > 0 ? <circle cx={x + cell - 5} cy={y + 5} r={2} fill={pk > 0 ? C.white : tint} /> : null}
            </g>
          );
        })}

        {sink && wireAt !== undefined
          ? picks.map((p, k) => {
              const a = center(p.index);
              const w = interpolate(frame, [wireAt + k * 4, wireAt + k * 4 + 16], [0, 1], { ...clamp, easing: EASE });
              const len = Math.hypot(sink.x - a.x, sink.y - a.y) * 1.2;
              const midY = (a.y + sink.y) / 2;
              return (
                <path
                  key={k}
                  d={`M ${a.x} ${a.y} C ${a.x} ${midY}, ${sink.x} ${midY}, ${sink.x} ${sink.y}`}
                  fill="none"
                  stroke={p.color ?? accent}
                  strokeWidth={3}
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - w)}
                  opacity={w > 0 ? 0.9 : 0}
                  style={{ filter: `drop-shadow(0 0 6px ${p.color ?? accent})` }}
                />
              );
            })
          : null}
      </svg>

      {picks.map((p, k) => {
        const c = center(p.index);
        const tint = p.color ?? accent;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: c.x,
              top: c.y - cell / 2 - 14,
              transform: "translate(-50%, -100%)",
              opacity: pickP[k],
              translate: `0px ${(1 - pickP[k]) * 12}px`,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 16px",
              borderRadius: 10,
              background: `${C.bgDeep}ee`,
              border: `1.5px solid ${tint}`,
              boxShadow: glow(tint, 0.5),
              whiteSpace: "nowrap",
            }}
          >
            {p.icon ? <Icon name={p.icon} size={26} color={tint} /> : null}
            <span style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>{p.label}</span>
          </div>
        );
      })}

      {counterLabel ? (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: -64,
            display: "flex",
            alignItems: "baseline",
            gap: 12,
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 46,
              color: accent,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {Math.round(filled).toLocaleString("en-US")}
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{counterLabel}</span>
        </div>
      ) : null}
    </div>
  );
};
