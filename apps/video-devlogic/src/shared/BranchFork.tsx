import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type ForkBranch = {
  label: string;
  sub?: string;
  accent?: string;
};

/**
 * One trunk, two mutually exclusive outcomes, and a moment where one of them
 * is taken.
 *
 * `RouteSplit` is the wrong diagram for this: its lane thickness encodes a
 * *share*, so it says "most of the traffic goes here and a little goes there".
 * A fork in a forecast is the opposite claim — the two futures are drawn at
 * equal weight precisely because the document refuses to weight them, and
 * exactly one of them happens. Until `activeAt`, both branches are dashed and
 * dim: an undecided fork has to look undecided, not like a diagram with the
 * answer greyed out.
 */
export const BranchFork: React.FC<{
  trunk: { label: string; sub?: string; accent?: string };
  branches: [ForkBranch, ForkBranch];
  /** Which branch is taken. `null` keeps the fork undecided. */
  active?: 0 | 1 | null;
  /** Frame the decision lands on. Before it, the fork reads as undecided. */
  activeAt?: number;
  width?: number;
  height?: number;
  nodeWidth?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  trunk,
  branches,
  active = null,
  activeAt = 0,
  width = 1420,
  height = 430,
  nodeWidth = 400,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const decided = active !== null && frame >= activeAt;
  const midY = height / 2;
  const startX = nodeWidth;
  const endX = width - nodeWidth;
  const span = endX - startX;
  const targetY = [height * 0.15, height * 0.85];

  const draw = interpolate(frame, [delay + 10, delay + 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const box = (
    label: string,
    sub: string | undefined,
    accent: string,
    on: boolean,
  ) => (
    <div
      style={{
        width: nodeWidth,
        padding: "26px 30px",
        borderRadius: 18,
        background: on ? `${accent}18` : "rgba(42,50,58,0.5)",
        border: `1px solid ${accent}${on ? "cc" : "44"}`,
        boxShadow: on ? glow(accent, 0.8) : "none",
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 38,
          lineHeight: 1.1,
          color: on ? accent : C.white,
        }}
      >
        {label}
      </div>
      {sub ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 23,
            lineHeight: 1.3,
            color: C.gray,
            marginTop: 8,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        opacity: enter,
        ...style,
      }}
    >
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {branches.map((b, i) => {
          const accent = b.accent ?? C.neon;
          const on = decided && active === i;
          const off = decided && active !== i;
          const y = targetY[i];
          const d = `M ${startX} ${midY} C ${startX + span * 0.45} ${midY}, ${startX + span * 0.55} ${y}, ${endX} ${y}`;
          return (
            <path
              key={`p-${i}`}
              d={d}
              fill="none"
              stroke={accent}
              strokeWidth={on ? 7 : 3}
              strokeDasharray={decided ? undefined : "10 12"}
              strokeLinecap="round"
              opacity={(off ? 0.22 : decided ? 1 : 0.5) * draw}
              style={
                on
                  ? { filter: `drop-shadow(0 0 12px ${accent}aa)` }
                  : undefined
              }
            />
          );
        })}
        <circle
          cx={startX}
          cy={midY}
          r={9}
          fill={trunk.accent ?? C.white}
          opacity={draw}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: 0,
          top: midY,
          translate: "0 -50%",
        }}
      >
        {box(trunk.label, trunk.sub, trunk.accent ?? C.white, true)}
      </div>

      {branches.map((b, i) => (
        <div
          key={`b-${i}`}
          style={{
            position: "absolute",
            left: endX,
            top: targetY[i],
            translate: "0 -50%",
            opacity: decided && active !== i ? 0.35 : 1,
          }}
        >
          {box(
            b.label,
            b.sub,
            b.accent ?? C.neon,
            decided ? active === i : false,
          )}
        </div>
      ))}
    </div>
  );
};
