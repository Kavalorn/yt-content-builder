import React from "react";
import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

/**
 * Full-screen pull quote with attribution. Used whenever a source's own words
 * are stronger than any paraphrase — see public/resources/yt-video-2/QUOTES.md.
 * Keep the attribution visible: it is what makes the claim checkable.
 */
export const QuoteBlock: React.FC<{
  children: React.ReactNode;
  source: string;
  delay?: number;
  accent?: string;
  size?: number;
  maxWidth?: number;
}> = ({
  children,
  source,
  delay = 0,
  accent = C.neon,
  size = 62,
  maxWidth = 1520,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ maxWidth, textAlign: "center" }}>
      <Interactive.Div
        name="Quote"
        style={{
          fontFamily: F.bold,
          fontSize: size,
          lineHeight: 1.24,
          color: C.white,
          opacity: e,
          translate: `0px ${interpolate(e, [0, 1], [26, 0])}px`,
          textShadow: "0 8px 40px rgba(0,0,0,0.7)",
        }}
      >
        <span style={{ color: accent, textShadow: textGlow(accent, 1.2) }}>
          “
        </span>
        {children}
        <span style={{ color: accent, textShadow: textGlow(accent, 1.2) }}>
          ”
        </span>
      </Interactive.Div>

      <div
        style={{
          marginTop: 34,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          opacity: interpolate(frame, [delay + 16, delay + 32], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <div
          style={{
            width: interpolate(frame, [delay + 16, delay + 38], [0, 54], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            height: 2,
            background: C.gray,
          }}
        />
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {source}
        </div>
      </div>
    </div>
  );
};
