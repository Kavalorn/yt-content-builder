import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * A press plate for the one line of full text this film is allowed to print.
 *
 * The rule for on-screen copy is that a whole sentence has to be a quote with
 * an attribution, and the leaked-memo headline is exactly that: the narration
 * quotes it, and the plate says where it came from. `QuoteBlock` would have
 * been the component for it, but that one reads its mark out of
 * `public/resources/`, and this video ships without a resources folder.
 */
export const Headline: React.FC<{
  text: string;
  /** Where the line comes from — never omitted. */
  source: string;
  delay?: number;
  width?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({ text, source, delay = 0, width = 1240, accent = C.danger, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const rule = interpolate(frame, [delay + 8, delay + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        padding: "38px 46px",
        borderRadius: 10,
        background: "rgba(14,17,21,0.9)",
        border: `1px solid ${accent}55`,
        opacity: p,
        translate: `0px ${(1 - p) * 18}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 5,
          color: C.gray,
        }}
      >
        <span>{source.toUpperCase()}</span>
        <span style={{ color: accent }}>■</span>
      </div>

      <div
        style={{
          height: 2,
          margin: "18px 0 26px",
          width: `${rule * 100}%`,
          background: `linear-gradient(90deg, ${accent}, transparent)`,
        }}
      />

      <div
        style={{
          fontFamily: F.bold,
          fontSize: 62,
          lineHeight: 1.12,
          color: C.white,
        }}
      >
        “{text}”
      </div>
    </div>
  );
};
