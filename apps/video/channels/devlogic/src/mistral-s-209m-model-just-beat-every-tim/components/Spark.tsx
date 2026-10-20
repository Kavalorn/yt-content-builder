import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "../../shared/theme";
import { sparkPath } from "./series";

/** A bare series line that draws itself left to right from `at`. */
export const Spark: React.FC<{
  values: number[];
  width: number;
  height: number;
  color?: string;
  at?: number;
  over?: number;
  strokeWidth?: number;
  dashed?: boolean;
  glowOn?: boolean;
  style?: React.CSSProperties;
}> = ({ values, width, height, color = C.neon, at = 0, over = 24, strokeWidth = 3, dashed, glowOn = true, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + over], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <svg width={width} height={height} style={{ overflow: "visible", ...style }}>
      {dashed ? (
        <path
          d={sparkPath(values, width, height)}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray="10 8"
          opacity={p}
        />
      ) : (
        <path
          d={sparkPath(values, width, height)}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
          style={glowOn ? { filter: `drop-shadow(0 0 6px ${color}99)` } : undefined}
        />
      )}
    </svg>
  );
};
