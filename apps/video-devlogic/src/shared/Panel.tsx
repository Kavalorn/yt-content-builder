import React from "react";
import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "./theme";

/**
 * Glass UI card. The base surface for nearly every scene.
 * Rises + fades in at `delay`, optional neon accent border/glow.
 */
export const Panel: React.FC<{
  children?: React.ReactNode;
  delay?: number;
  accent?: string;
  active?: boolean;
  padding?: number;
  width?: number | string;
  height?: number | string;
  name?: string;
  style?: React.CSSProperties;
}> = ({
  children,
  delay = 0,
  accent = C.teal,
  active = false,
  padding = 40,
  width,
  height,
  name = "Panel",
  style,
}) => {
  const frame = useCurrentFrame();

  return (
    <Interactive.Div
      name={name}
      style={{
        width,
        height,
        padding,
        borderRadius: 24,
        background: `linear-gradient(160deg, rgba(42,50,58,0.92) 0%, rgba(26,30,35,0.86) 100%)`,
        border: `1px solid ${active ? accent + "cc" : accent + "44"}`,
        boxShadow: active
          ? `0 0 0 1px ${accent}22, 0 24px 60px rgba(0,0,0,0.55), 0 0 60px ${accent}33`
          : `0 24px 60px rgba(0,0,0,0.45)`,
        backdropFilter: "blur(6px)",
        display: "flex",
        flexDirection: "column",
        opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        }),
        translate: `0px ${interpolate(frame, [delay, delay + 20], [34, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        })}px`,
        ...style,
      }}
    >
      {children}
    </Interactive.Div>
  );
};
