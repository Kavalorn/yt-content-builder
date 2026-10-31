import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { C, EASE, F } from "../../shared/theme";

/**
 * The film's engineer: one person glyph with a caption, optionally crowned
 * (prophecy one), lit (sharp) or greyed out (rusted / frozen). Every act puts
 * the same figure on screen so the viewer follows one person through it.
 */
export const Figure: React.FC<{
  size?: number;
  color?: string;
  label?: string;
  sub?: string;
  crown?: boolean;
  crownAt?: number;
  /** Glow strength, 0…1. */
  lit?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ size = 160, color = C.white, label, sub, crown = false, crownAt = 0, lit = 0, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const crownK = interpolate(frame, [crownAt, crownAt + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
        ...style,
      }}
    >
      <div style={{ position: "relative", width: size, height: size }}>
        {crown ? (
          <svg
            width={size * 0.5}
            height={size * 0.3}
            viewBox="0 0 40 24"
            style={{
              position: "absolute",
              left: size * 0.25,
              top: -size * 0.22 - (1 - crownK) * 20,
              opacity: crownK,
              filter: `drop-shadow(0 0 10px ${C.neon})`,
            }}
          >
            <path d="M3 21 L6 5 L14 13 L20 2 L26 13 L34 5 L37 21 Z" fill={C.neon} fillOpacity={0.25} stroke={C.neon} strokeWidth={2} strokeLinejoin="round" />
          </svg>
        ) : null}
        <PersonGlyph
          size={size}
          color={color}
          fill={0.75}
          style={{ filter: lit > 0 ? `drop-shadow(0 0 ${22 * lit}px ${color})` : undefined }}
        />
      </div>
      {label ? (
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, marginTop: 14, whiteSpace: "nowrap" }}>{label}</div>
      ) : null}
      {sub ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: C.gray,
            marginTop: 6,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
