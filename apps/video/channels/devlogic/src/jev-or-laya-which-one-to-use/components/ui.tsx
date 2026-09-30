import React from "react";
import { interpolate } from "remotion";
import { C, EASE, F } from "../../shared/theme";

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 → 1 eased ramp from an arbitrary frame; the non-hook twin of `useEnter`,
 * usable inside `.map()`. */
export const ramp = (frame: number, from: number, dur = 14) =>
  interpolate(frame, [from, from + dur], [0, 1], { ...CLAMP, easing: EASE });

/** 1 → 0 fade-out window. */
export const fadeOut = (frame: number, from: number, dur = 12) =>
  interpolate(frame, [from, from + dur], [1, 0], CLAMP);

/** Mono uppercase caption — axis names, column heads, tags. */
export const Caps: React.FC<{
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, color = C.gray, size = 20, style }) => (
  <div
    style={{
      fontFamily: F.mono,
      fontSize: size,
      letterSpacing: 3,
      textTransform: "uppercase",
      color,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);
