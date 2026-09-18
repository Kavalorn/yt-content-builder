import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

const Term: React.FC<{
  children: React.ReactNode;
  delay: number;
  size: number;
  color: string;
  glow?: boolean;
}> = ({ children, delay, size, color, glow = false }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <span
      style={{
        fontFamily: F.bold,
        fontSize: size,
        lineHeight: 1,
        color,
        whiteSpace: "nowrap",
        textShadow: glow ? textGlow(color, 1.4) : undefined,
        opacity: e,
        // Terms rise into place instead of scaling: at this type size a scale
        // ramp is a full-width element moving slowly, which is rule 5.
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      {children}
    </span>
  );
};

/**
 * The one claim in the VRAM act that stands on its own:
 * `bytes per parameter × parameters = weights in memory`.
 *
 * It exists as a component because the film runs the same multiplication three
 * times (BF16, FP8, 4-bit) and the viewer is meant to recognise the second and
 * third as the same operation — which only happens if the layout is identical
 * and only the numbers move. Showing the arithmetic rather than asserting the
 * result is also what keeps these scenes honest: unlike every other figure in
 * the film, this one the viewer can check while watching. See
 * `public/resources/yt-video-qwen-3.8/FACT-CHECK.md`.
 */
export const VramFormula: React.FC<{
  /** Parameter count, e.g. `"28B"`. */
  params: string;
  /** Bytes per parameter, e.g. `"2 bytes"`. */
  bytes: string;
  /** The product, e.g. `"56 GB"`. */
  result: string;
  /** Precision name shown above the line, e.g. `"BF16"`. */
  caption?: string;
  /** Small line under the result — the qualifier, never a second claim. */
  note?: string;
  accent?: string;
  /** Frame the caption and the parameter count appear on. */
  delay?: number;
  /**
   * Frame the bytes-per-parameter term appears on. Defaults to a beat after
   * `delay`; override it when the voice names the precision later than it
   * names the model.
   */
  bytesAt?: number;
  /**
   * Frame the product lands on. This is the one that matters: the answer has
   * to arrive on the word, not a second before the narration reaches it, so
   * every scene sets it explicitly.
   */
  resultAt?: number;
  /** Frame the qualifier under the rule appears on. */
  noteAt?: number;
  size?: number;
  style?: React.CSSProperties;
}> = ({
  params,
  bytes,
  result,
  caption,
  note,
  accent = C.neon,
  delay = 0,
  bytesAt,
  resultAt,
  noteAt,
  size = 96,
  style,
}) => {
  const frame = useCurrentFrame();
  const opSize = size * 0.5;
  const bytesFrame = bytesAt ?? delay + 16;
  const resultFrame = resultAt ?? delay + 30;
  const noteFrame = noteAt ?? resultFrame + 14;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 26,
        ...style,
      }}
    >
      {caption ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 24,
            letterSpacing: 7,
            textTransform: "uppercase",
            color: accent,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {caption}
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 30,
          flexWrap: "nowrap",
        }}
      >
        <Term delay={delay + 4} size={size} color={C.white}>
          {params}
        </Term>
        <Term delay={bytesFrame - 4} size={opSize} color={C.gray}>
          ×
        </Term>
        <Term delay={bytesFrame} size={size} color={C.white}>
          {bytes}
        </Term>
        <Term delay={resultFrame - 4} size={opSize} color={C.gray}>
          =
        </Term>
        <Term delay={resultFrame} size={size} color={accent} glow>
          {result}
        </Term>
      </div>

      {/* The rule wipes out from under the result, not the whole row: it is
          pointing at the answer, not underlining the sum. */}
      <div
        style={{
          height: 2,
          width: interpolate(frame, [resultFrame + 2, resultFrame + 22], [0, 620], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
          boxShadow: `0 0 16px ${accent}`,
        }}
      />

      {note ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: C.gray,
            textAlign: "center",
            opacity: interpolate(frame, [noteFrame, noteFrame + 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
