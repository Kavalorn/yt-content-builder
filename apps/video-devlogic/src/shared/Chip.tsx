import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/** Pill-shaped UI tag. */
export const Chip: React.FC<{
  children: React.ReactNode;
  delay?: number;
  accent?: string;
  solid?: boolean;
  size?: number;
}> = ({ children, delay = 0, accent = C.neon, solid = false, size = 24 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        padding: `${size * 0.42}px ${size * 0.95}px`,
        borderRadius: 999,
        fontFamily: F.regular,
        fontSize: size,
        letterSpacing: 1.5,
        whiteSpace: "nowrap",
        color: solid ? C.bg : accent,
        background: solid ? accent : `${accent}14`,
        border: `1px solid ${accent}${solid ? "" : "55"}`,
        boxShadow: solid ? `0 0 26px ${accent}55` : "none",
        opacity: p,
        scale: interpolate(p, [0, 1], [0.86, 1], {
          output: "perceptual-scale",
        }),
      }}
    >
      {children}
    </div>
  );
};

/** Staggered row / grid of chips. */
export const ChipRow: React.FC<{
  items: string[];
  delay?: number;
  stagger?: number;
  accent?: string;
  size?: number;
  justify?: React.CSSProperties["justifyContent"];
  style?: React.CSSProperties;
}> = ({
  items,
  delay = 0,
  stagger = 4,
  accent = C.neon,
  size = 24,
  justify = "center",
  style,
}) => (
  <div
    style={{
      display: "flex",
      flexWrap: "wrap",
      gap: 14,
      justifyContent: justify,
      ...style,
    }}
  >
    {items.map((item, i) => (
      <Chip key={item} delay={delay + i * stagger} accent={accent} size={size}>
        {item}
      </Chip>
    ))}
  </div>
);
