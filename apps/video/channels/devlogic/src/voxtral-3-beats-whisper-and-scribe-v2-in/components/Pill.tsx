import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F } from "../../shared/theme";

/**
 * Mono status pill that fades up on `at`: "on Mistral's chart", "just behind".
 * `dashed` is for what is absent or withheld — a missing score, a name the
 * headline leaves out.
 */
export const Pill: React.FC<{ at: number; color?: string; icon?: IconName; dashed?: boolean; size?: number; children: React.ReactNode }> = ({
  at,
  color = C.neon,
  icon,
  dashed,
  size = 22,
  children,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 26px",
        borderRadius: 999,
        border: `${dashed ? "2px dashed" : "1px solid"} ${color}`,
        background: `${color}14`,
        fontFamily: F.mono,
        fontSize: size,
        letterSpacing: 2,
        textTransform: "uppercase",
        color,
        whiteSpace: "nowrap",
        opacity: p,
        translate: `0 ${(1 - p) * 12}px`,
      }}
    >
      {icon ? <Icon name={icon} size={size + 4} color={color} /> : null}
      {children}
    </div>
  );
};
