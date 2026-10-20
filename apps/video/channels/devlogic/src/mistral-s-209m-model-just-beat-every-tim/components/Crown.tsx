import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * First place as a crown. On `doubtAt` it flickers like a failing sign and
 * settles into an amber question mark — the film's "is the win as clean as
 * it sounds" beat. `restoreAt` brings the crown back.
 */
export const Crown: React.FC<{
  size?: number;
  color?: string;
  at?: number;
  doubtAt?: number;
  restoreAt?: number;
  style?: React.CSSProperties;
}> = ({ size = 48, color = C.neon, at = 0, doubtAt, restoreAt, style }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  let doubt = 0;
  if (doubtAt !== undefined && frame >= doubtAt) {
    const t = frame - doubtAt;
    // Four hard flickers, then the question mark holds.
    doubt = t > 14 ? 1 : [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1][t] ?? 1;
  }
  if (restoreAt !== undefined) {
    doubt *= interpolate(frame, [restoreAt, restoreAt + 10], [1, 0], clamp);
  }

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        opacity: enter,
        translate: `0 ${(1 - enter) * -12}px`,
        flexShrink: 0,
        ...style,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        style={{ position: "absolute", inset: 0, opacity: 1 - doubt, filter: `drop-shadow(0 0 8px ${color})` }}
      >
        <path d="M3 18 L2 7 L7.5 11 L12 4 L16.5 11 L22 7 L21 18 Z" fill={`${color}33`} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M3.5 21 L20.5 21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.bold,
          fontSize: size * 0.95,
          lineHeight: 1,
          color: C.qwen,
          textShadow: textGlow(C.qwen, 0.8),
          opacity: doubt,
        }}
      >
        ?
      </div>
    </div>
  );
};
