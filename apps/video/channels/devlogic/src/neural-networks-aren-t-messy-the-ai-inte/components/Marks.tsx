import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The film's one recurring answer: a V drawn as a stroke, so it can "trace
 * itself" over whatever it lands on. Deliberately abstract — a mark laid over
 * a tile, not an outline of any feature in it.
 */
export const VMark: React.FC<{
  at?: number;
  over?: number;
  size?: number;
  color?: string;
  sw?: number;
  glow?: number;
  style?: React.CSSProperties;
}> = ({ at = 0, over = 16, size = 120, color = C.neon, sw = 7, glow = 1, style }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
  if (t <= 0) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ overflow: "visible", filter: `drop-shadow(0 0 ${8 * glow}px ${color})`, ...style }}
    >
      <path
        d="M18 20 L50 82 L82 20"
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 1"
        strokeDashoffset={1 - t}
      />
    </svg>
  );
};

/** The V's opposite pole: a round O, drawn the same way. */
export const OMark: React.FC<{
  at?: number;
  over?: number;
  size?: number;
  color?: string;
  sw?: number;
  style?: React.CSSProperties;
}> = ({ at = 0, over = 18, size = 120, color = C.danger, sw = 7, style }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
  if (t <= 0) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ overflow: "visible", filter: `drop-shadow(0 0 8px ${color})`, ...style }}
    >
      <circle
        cx={50}
        cy={50}
        r={32}
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={sw}
        strokeDasharray="1 1"
        strokeDashoffset={1 - t}
        transform="rotate(-90 50 50)"
      />
    </svg>
  );
};

/** A strike line drawn across whatever it is placed over (position: absolute). */
export const Strike: React.FC<{
  at: number;
  color?: string;
  thickness?: number;
  angle?: number;
}> = ({ at, color = C.danger, thickness = 6, angle = -8 }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        left: "-4%",
        top: "50%",
        width: "108%",
        height: thickness,
        marginTop: -thickness / 2,
        rotate: `${angle}deg`,
        transformOrigin: "left center",
        scale: `${t} 1`,
        background: color,
        borderRadius: thickness,
        boxShadow: `0 0 14px ${color}`,
        pointerEvents: "none",
      }}
    />
  );
};
