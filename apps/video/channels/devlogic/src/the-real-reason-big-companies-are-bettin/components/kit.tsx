import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/** 0 → 1 over `dur` frames from `from`, clamped, eased. */
export const ramp = (frame: number, from: number, dur = 14) =>
  interpolate(frame, [from, from + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

/** Draws a line through its children at `at` and lets them sink back. */
export const Strike: React.FC<{
  at: number;
  color?: string;
  dimTo?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ at, color = C.danger, dimTo = 0.45, children, style }) => {
  const frame = useCurrentFrame();
  const s = ramp(frame, at, 10);
  return (
    <div style={{ position: "relative", display: "inline-flex", ...style }}>
      <div style={{ opacity: 1 - (1 - dimTo) * s }}>{children}</div>
      <div
        style={{
          position: "absolute",
          left: -12,
          right: -12,
          top: "50%",
          height: 5,
          marginTop: -2,
          borderRadius: 3,
          background: color,
          boxShadow: `0 0 12px ${color}88`,
          transform: `scaleX(${s})`,
          transformOrigin: "left center",
        }}
      />
    </div>
  );
};

/** A short mono tag: what a thing is, in two to four words. */
export const Tag: React.FC<{
  children: React.ReactNode;
  color?: string;
  size?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ children, color = C.gray, size = 22, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, delay, 12);
  return (
    <div
      style={{
        fontFamily: F.mono,
        fontSize: size,
        letterSpacing: 1.5,
        color,
        opacity: e,
        translate: `0px ${(1 - e) * 10}px`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
