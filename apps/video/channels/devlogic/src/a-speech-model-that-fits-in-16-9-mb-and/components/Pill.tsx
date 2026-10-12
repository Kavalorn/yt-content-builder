import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/** A large icon + label tag — the film's unit for a short fact on screen. */
export const Pill: React.FC<{
  icon?: IconName;
  children: React.ReactNode;
  accent?: string;
  delay?: number;
  size?: number;
  solid?: boolean;
  style?: React.CSSProperties;
}> = ({ icon, children, accent = C.neon, delay = 0, size = 34, solid = false, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.45,
        padding: `${size * 0.42}px ${size * 0.85}px`,
        borderRadius: 999,
        fontFamily: F.bold,
        fontSize: size,
        whiteSpace: "nowrap",
        color: solid ? C.bg : C.white,
        background: solid ? accent : `${accent}16`,
        border: `1.5px solid ${accent}${solid ? "" : "77"}`,
        boxShadow: solid ? glow(accent, 0.5) : "none",
        opacity: p,
        translate: `0px ${(1 - p) * 16}px`,
        ...style,
      }}
    >
      {icon ? <Icon name={icon} size={size * 1.05} color={solid ? C.bg : accent} /> : null}
      {children}
    </div>
  );
};
