import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

type GraphNode = { label: string; icon: IconName; x: number; y: number };

const NODES: GraphNode[] = [
  { label: "Docs", icon: "file", x: 0.07, y: 0.5 },
  { label: "Prompt chain", icon: "chat", x: 0.28, y: 0.2 },
  { label: "Parser", icon: "code", x: 0.28, y: 0.8 },
  { label: "Retry logic", icon: "repeat", x: 0.5, y: 0.5 },
  { label: "Vector store", icon: "database", x: 0.72, y: 0.2 },
  { label: "Formatter", icon: "sliders", x: 0.72, y: 0.8 },
  { label: "Output", icon: "sparkle", x: 0.93, y: 0.5 },
];

const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 6],
  [5, 6],
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const NW = 210;
const NH = 84;

/**
 * The weekend project: a hand-built AI workflow, node by node, with the bugs
 * that appear and get fixed, until data pulses through it (`runAt`). On
 * `deadAt` the whole thing greys out — still there, worth nothing.
 */
export const BuildGraph: React.FC<{
  revealAt: number;
  revealEvery?: number;
  bugs?: { node: number; at: number; fixAt: number }[];
  runAt?: number;
  deadAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({ revealAt, revealEvery = 12, bugs = [], runAt, deadAt, width = 1500, height = 420, accent = C.neon, style }) => {
  const frame = useCurrentFrame();
  const pos = NODES.map((n) => ({ x: n.x * width, y: n.y * height }));
  const nodeAt = NODES.map((_, i) => revealAt + i * revealEvery);
  const dead = deadAt === undefined ? 0 : interpolate(frame, [deadAt, deadAt + 18], [0, 1], { ...clamp, easing: EASE });
  const running = runAt !== undefined && frame >= runAt ? 1 - dead : 0;

  const curve = (a: number, b: number) => {
    const p = pos[a];
    const q = pos[b];
    const x1 = p.x + NW / 2;
    const x2 = q.x - NW / 2;
    const k = (x2 - x1) * 0.5;
    return { x1, y1: p.y, c1: x1 + k, c2: x2 - k, x2, y2: q.y };
  };

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {EDGES.map(([a, b], i) => {
          const at = Math.max(nodeAt[a], nodeAt[b]) + 4;
          const t = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
          const c = curve(a, b);
          const d = `M ${c.x1} ${c.y1} C ${c.c1} ${c.y1}, ${c.c2} ${c.y2}, ${c.x2} ${c.y2}`;
          // Running pulse: a point on the same cubic.
          const u = runAt === undefined ? 0 : (((frame - runAt) / 26 + i * 0.37) % 1 + 1) % 1;
          const bx = (s: number) =>
            (1 - s) ** 3 * c.x1 + 3 * (1 - s) ** 2 * s * c.c1 + 3 * (1 - s) * s * s * c.c2 + s ** 3 * c.x2;
          const by = (s: number) =>
            (1 - s) ** 3 * c.y1 + 3 * (1 - s) ** 2 * s * c.y1 + 3 * (1 - s) * s * s * c.y2 + s ** 3 * c.y2;
          return (
            <g key={i}>
              <path
                d={d}
                fill="none"
                stroke={dead > 0.5 ? C.gray : C.teal}
                strokeWidth={3}
                pathLength={1}
                strokeDasharray={dead > 0.5 ? "0.02 0.02" : `${t} 1`}
                opacity={1 - dead * 0.6}
              />
              {running > 0 ? (
                <circle cx={bx(u)} cy={by(u)} r={7} fill={accent} opacity={running} style={{ filter: `drop-shadow(0 0 8px ${accent})` }} />
              ) : null}
            </g>
          );
        })}
      </svg>

      {NODES.map((n, i) => {
        const at = nodeAt[i];
        const t = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const bug = bugs.find((b) => b.node === i);
        const broken = bug !== undefined && frame >= bug.at && frame < bug.fixAt;
        const fixed = bug !== undefined && frame >= bug.fixAt;
        const lit = running > 0 ? 0.5 + 0.5 * Math.sin((frame - (runAt ?? 0)) / 6 - i * 0.9) : 0;
        const border = dead > 0.5 ? `${C.gray}55` : broken ? C.danger : running > 0 ? accent : `${C.teal}99`;
        return (
          <div
            key={n.label}
            style={{
              position: "absolute",
              left: pos[i].x - NW / 2,
              top: pos[i].y - NH / 2,
              width: NW,
              height: NH,
              borderRadius: 16,
              background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
              border: `2px solid ${border}`,
              boxShadow: broken ? glow(C.danger, 0.8) : running > 0 ? glow(accent, 0.3 + lit * 0.5) : "0 14px 30px rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "0 18px",
              opacity: t * (1 - dead * 0.55),
              translate: `0px ${(1 - t) * 18}px`,
              filter: dead > 0 ? `grayscale(${dead})` : undefined,
            }}
          >
            <Icon name={n.icon} size={34} color={broken ? C.danger : accent} />
            <div style={{ fontFamily: F.bold, fontSize: 25, color: C.white, lineHeight: 1.05 }}>{n.label}</div>
            {broken || fixed ? (
              <div
                style={{
                  position: "absolute",
                  right: -14,
                  top: -14,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  background: broken ? C.danger : accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: glow(broken ? C.danger : accent, 0.8),
                }}
              >
                <Icon name={broken ? "alert" : "check"} size={22} color={C.bgDeep} strokeWidth={2.6} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
