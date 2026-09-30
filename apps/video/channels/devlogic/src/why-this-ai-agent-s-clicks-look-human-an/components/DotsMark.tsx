import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

/**
 * The project's name as a drawn wordmark: "dots" plus three dots that light
 * one after another. No logo file exists for the project, so the mark is type.
 */
export const DotsMark: React.FC<{
  size?: number;
  delay?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({ size = 180, delay = 0, accent = C.neon, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: size * 0.08,
        opacity: e,
        translate: `0px ${(1 - e) * 24}px`,
        ...style,
      }}
    >
      <span
        style={{
          fontFamily: F.display,
          fontSize: size,
          lineHeight: 1,
          color: C.white,
          letterSpacing: -2,
          textShadow: textGlow(accent, 0.5),
        }}
      >
        dots
      </span>
      <span style={{ display: "flex", gap: size * 0.07 }}>
        {[0, 1, 2].map((i) => {
          const on = interpolate(frame, [delay + 10 + i * 5, delay + 16 + i * 5], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <span
              key={i}
              style={{
                width: size * 0.14,
                height: size * 0.14,
                borderRadius: "50%",
                background: accent,
                opacity: 0.25 + on * 0.75,
                boxShadow: `0 0 ${size * 0.12 * on}px ${accent}`,
              }}
            />
          );
        })}
      </span>
    </div>
  );
};
