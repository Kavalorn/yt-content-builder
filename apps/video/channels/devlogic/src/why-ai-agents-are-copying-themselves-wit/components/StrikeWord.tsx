import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * A word that is on screen to be ruled out: it arrives at `delay`, a bar wipes
 * through it at `strikeAt`, and it greys down but stays legible — the viewer
 * has to be able to read what was crossed out.
 */
export const StrikeWord: React.FC<{
  children: React.ReactNode;
  delay?: number;
  strikeAt: number;
  size?: number;
  color?: string;
  strikeColor?: string;
  style?: React.CSSProperties;
}> = ({ children, delay = 0, strikeAt, size = 96, color = C.white, strikeColor = C.danger, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const e = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const s = interpolate(frame, [strikeAt, strikeAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        position: "relative",
        display: "inline-block",
        fontFamily: F.bold,
        fontSize: size,
        lineHeight: 1.1,
        color,
        opacity: e * (1 - s * 0.45),
        translate: `0px ${(1 - e) * 20}px`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          left: -12,
          right: -12,
          top: "54%",
          height: Math.max(4, size * 0.07),
          borderRadius: 4,
          background: strikeColor,
          boxShadow: `0 0 16px ${strikeColor}`,
          scale: `${s} 1`,
          transformOrigin: "left center",
        }}
      />
    </div>
  );
};
