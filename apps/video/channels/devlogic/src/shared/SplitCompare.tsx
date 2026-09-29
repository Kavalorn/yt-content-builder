import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

/** Two-column comparison frame with a glowing centre divider.
 * `centerGlyph` (e.g. "VS") sits on the divider. */
export const SplitCompare: React.FC<{
  left: React.ReactNode;
  right: React.ReactNode;
  centerGlyph?: React.ReactNode;
  delay?: number;
  gap?: number;
  style?: React.CSSProperties;
}> = ({ left, right, centerGlyph, delay = 0, gap = 90, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        gap,
        position: "relative",
        ...style,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          translate: `${(1 - p) * -60}px 0px`,
          opacity: p,
        }}
      >
        {left}
      </div>

      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          alignSelf: "stretch",
        }}
      >
        <div
          style={{
            width: 1,
            height: `${p * 100}%`,
            background: `linear-gradient(180deg, transparent, ${C.neon}88, transparent)`,
          }}
        />
        {centerGlyph ? (
          <div
            style={{
              position: "absolute",
              fontFamily: F.bold,
              fontSize: 46,
              color: C.white,
              textShadow: textGlow(C.neon, 1.6),
              padding: "10px 18px",
              borderRadius: 999,
              background: `${C.bg}dd`,
              border: `1px solid ${C.neon}55`,
              opacity: interpolate(frame, [delay + 10, delay + 26], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              scale: interpolate(frame, [delay + 10, delay + 30], [0.6, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
                output: "perceptual-scale",
              }),
            }}
          >
            {centerGlyph}
          </div>
        ) : null}
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          translate: `${(1 - p) * 60}px 0px`,
          opacity: p,
        }}
      >
        {right}
      </div>
    </div>
  );
};
