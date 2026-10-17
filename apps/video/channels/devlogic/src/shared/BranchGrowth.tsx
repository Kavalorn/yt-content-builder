import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type GrowthNode = {
  label?: React.ReactNode;
  /** Index of the node this one grew from; omit for the root. */
  parent?: number;
  x: number;
  y: number;
  /** Frame the node lands; its branch grows during the `growOver` frames before. */
  at: number;
  color?: string;
  icon?: React.ReactNode;
};

/**
 * A meaning spreading the way a branch grows: a root, offshoots toward
 * nearby things, and offshoots of the offshoots — each step attached to the
 * one it grew from, so the path back to the root is always on screen.
 *
 * `CircuitGraph` and `FlowChain` draw wiring that exists all at once; this
 * draws *growth in order*, which is the whole claim when a film says an odd
 * grouping is the end of a chain of small, sensible steps ("yellow flowers →
 * green things → balls", "iy → DIY → do it yourself"). Every branch is a curve
 * from its parent's position to its own, drawn in over `growOver` frames
 * before the node appears; nodes are placed by hand (`x`, `y` in the
 * component's own box) because the layout is part of the argument.
 */
export const BranchGrowth: React.FC<{
  nodes: GrowthNode[];
  width?: number;
  height?: number;
  growOver?: number;
  accent?: string;
  branchWidth?: number;
  nodeSize?: number;
  style?: React.CSSProperties;
}> = ({
  nodes,
  width = 1500,
  height = 700,
  growOver = 18,
  accent = C.neon,
  branchWidth = 5,
  nodeSize = 30,
  style,
}) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {nodes.map((n, i) => {
          if (n.parent === undefined) return null;
          const p = nodes[n.parent];
          const t = interpolate(frame, [n.at - growOver, n.at], [0, 1], { ...clamp, easing: EASE });
          if (t <= 0) return null;
          const mx = (p.x + n.x) / 2;
          const c = n.color ?? accent;
          return (
            <path
              key={i}
              d={`M${p.x} ${p.y} C ${mx} ${p.y}, ${mx} ${n.y}, ${n.x} ${n.y}`}
              pathLength={1}
              fill="none"
              stroke={c}
              strokeWidth={branchWidth}
              strokeLinecap="round"
              strokeDasharray="1 1"
              strokeDashoffset={1 - t}
              style={{ filter: `drop-shadow(0 0 6px ${c}88)` }}
            />
          );
        })}
      </svg>
      {nodes.map((n, i) => {
        const e = interpolate(frame, [n.at, n.at + 12], [0, 1], { ...clamp, easing: EASE });
        if (e <= 0) return null;
        const c = n.color ?? accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: n.x,
              top: n.y,
              translate: `-50% -50%`,
              opacity: e,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: n.label || n.icon ? "10px 20px" : 0,
              width: n.label || n.icon ? undefined : nodeSize,
              height: n.label || n.icon ? undefined : nodeSize,
              borderRadius: 999,
              background: "#161A1F",
              border: `3px solid ${c}`,
              boxShadow: glow(c, 0.5),
              fontFamily: F.mono,
              fontSize: 30,
              color: C.white,
              whiteSpace: "nowrap",
            }}
          >
            {n.icon}
            {n.label}
          </div>
        );
      })}
    </div>
  );
};
