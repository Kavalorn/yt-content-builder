import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/** Seeded PRNG (mulberry32) — same layout on every frame and every render. */
const prng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type Node = { x: number; y: number; d: number; phase: number; speed: number };

/**
 * Many agents working as one system: a cloud of nodes, each wired to its
 * nearest neighbours, twinkling as they work and passing pulses along the
 * wires — optionally around a shared job in the middle (`core`).
 *
 * `CircuitGraph` is a layered network with one route lit, `AllToAll` is a
 * handful of devices exchanging in phases, `UnitGrid` counts units in a
 * neat block. A swarm has none of that order — no layers, no single route,
 * no count you can read — and its point is exactly that: too many busy
 * workers to follow. Nodes fill in from the centre outward over
 * `revealOver`, so the swarm visibly *grows* rather than appearing whole.
 */
export const AgentSwarm: React.FC<{
  nodes?: number;
  width?: number;
  height?: number;
  /** Links per node, to its nearest neighbours. */
  links?: number;
  seed?: number;
  revealAt?: number;
  revealOver?: number;
  /** Something the swarm works on, drawn in a clearing at the centre. */
  core?: React.ReactNode;
  coreRadius?: number;
  /** Frame the wire pulses start. */
  pulseAt?: number;
  label?: string;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  nodes = 180,
  width = 1200,
  height = 640,
  links = 2,
  seed = 7,
  revealAt = 0,
  revealOver = 40,
  core,
  coreRadius = 150,
  pulseAt,
  label,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const hasCore = Boolean(core);
  const { pts, edges } = useMemo(() => {
    const rand = prng(seed);
    const cx = width / 2;
    const cy = height / 2;
    const hole = hasCore ? coreRadius : 0;
    const list: Node[] = [];
    let guard = 0;
    while (list.length < nodes && guard < nodes * 60) {
      guard++;
      const x = rand() * width;
      const y = rand() * height;
      const ex = (x - cx) / (width / 2);
      const ey = (y - cy) / (height / 2);
      const d = Math.sqrt(ex * ex + ey * ey);
      if (d > 0.98) continue;
      if (Math.hypot(x - cx, (y - cy) * (width / height) * 0.6) < hole * 1.2) continue;
      if (list.some((p) => Math.hypot(p.x - x, p.y - y) < 22)) continue;
      list.push({ x, y, d, phase: rand() * Math.PI * 2, speed: 0.05 + rand() * 0.09 });
    }
    list.sort((a, b) => a.d - b.d);
    const seen = new Set<string>();
    const out: [number, number][] = [];
    list.forEach((p, i) => {
      const near = list
        .map((q, j) => ({ j, dist: Math.hypot(q.x - p.x, q.y - p.y) }))
        .filter((o) => o.j !== i)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, links);
      near.forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push([i, j]);
      });
    });
    return { pts: list, edges: out };
  }, [nodes, width, height, links, seed, hasCore, coreRadius]);

  const enter = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  const shown = (i: number) => {
    const at = revealAt + (revealOver * i) / Math.max(1, pts.length);
    return interpolate(frame, [at, at + 10], [0, 1], clamp);
  };

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {edges.map(([a, b], k) => {
          const s = Math.min(shown(a), shown(b));
          if (s <= 0) return null;
          return (
            <line
              key={k}
              x1={pts[a].x}
              y1={pts[a].y}
              x2={pts[b].x}
              y2={pts[b].y}
              stroke={C.teal}
              strokeWidth={1.2}
              opacity={0.42 * s}
            />
          );
        })}
        {pulseAt !== undefined && frame >= pulseAt
          ? edges.map(([a, b], k) => {
              if (k % 3 !== 0) return null;
              const s = Math.min(shown(a), shown(b));
              if (s <= 0) return null;
              const period = 36 + (k % 7) * 6;
              const t = (((frame - pulseAt) + k * 11) % period) / period;
              return (
                <circle
                  key={`p${k}`}
                  cx={pts[a].x + (pts[b].x - pts[a].x) * t}
                  cy={pts[a].y + (pts[b].y - pts[a].y) * t}
                  r={2.6}
                  fill={accent}
                  opacity={s * Math.sin(t * Math.PI)}
                />
              );
            })
          : null}
        {pts.map((p, i) => {
          const s = shown(i);
          if (s <= 0) return null;
          const tw = Math.pow(Math.max(0, Math.sin(frame * p.speed + p.phase)), 6);
          return (
            <g key={i} opacity={s}>
              <circle cx={p.x} cy={p.y} r={6 + tw * 2} fill={accent} opacity={0.12 + tw * 0.25} />
              <circle cx={p.x} cy={p.y} r={3.4} fill={tw > 0.4 ? C.white : accent} opacity={0.55 + tw * 0.45} />
            </g>
          );
        })}
      </svg>

      {core ? (
        <div
          style={{
            position: "absolute",
            left: width / 2,
            top: height / 2,
            transform: "translate(-50%, -50%)",
          }}
        >
          {core}
        </div>
      ) : null}

      {label ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: -46,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
