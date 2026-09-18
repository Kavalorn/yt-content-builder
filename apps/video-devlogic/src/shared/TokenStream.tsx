import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type StreamToken = { text: string; kind?: "prompt" | "generated" };

/**
 * A sequence being produced one token at a time, with a visible statement about
 * what happens to the tokens that are already there.
 *
 * `Terminal` types characters into a box, which is the wrong unit: the claim in
 * an autoregressive-generation film is never about characters, it is about the
 * fact that step N+1 has to do something with all N tokens before it. Here each
 * token is its own cell, so "the past is re-read on every step" (`recompute`,
 * every earlier cell re-fires the moment a new one lands) and "the past is read
 * once and kept" (`cached`, earlier cells settle into a filled state and never
 * move again) are the same layout differing only in what the old cells do —
 * which is exactly the comparison the viewer has to make.
 *
 * `ChipRow` is the neighbour to reach for when the row is a set of tags with no
 * order and no clock; it staggers once and stops.
 */
export const TokenStream: React.FC<{
  tokens: (StreamToken | string)[];
  /** How many leading tokens are the prompt — on screen before generation. */
  prompt?: number;
  delay?: number;
  /** Frame the first generated token lands. */
  emitAt?: number;
  /** Frames between generated tokens. */
  emitEvery?: number;
  /** Every already-visible cell flashes on each emission: redundant work. */
  recompute?: boolean;
  /** Past cells take a filled "held in memory" state instead of flashing. */
  cached?: boolean;
  accent?: string;
  size?: number;
  width?: number | string;
  label?: string;
  style?: React.CSSProperties;
}> = ({
  tokens,
  prompt = 0,
  delay = 0,
  emitAt = 0,
  emitEvery = 14,
  recompute = false,
  cached = false,
  accent = C.neon,
  size = 30,
  width = 1360,
  label,
  style,
}) => {
  const frame = useCurrentFrame();
  const items = tokens.map((t) => (typeof t === "string" ? { text: t } : t));
  const generated = Math.max(0, items.length - prompt);

  const emitted = Math.max(
    0,
    Math.min(generated, Math.floor((frame - emitAt) / emitEvery) + 1),
  );
  const lastEvent = emitAt + (emitted - 1) * emitEvery;
  const pulse =
    emitted > 0
      ? interpolate(frame, [lastEvent, lastEvent + 3, lastEvent + 11], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  return (
    <div style={{ width, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: C.gray,
            textTransform: "uppercase",
            marginBottom: 16,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {label}
        </div>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        {items.map((token, i) => {
          const isPrompt = i < prompt;
          const appear = isPrompt ? delay + i * 2 : emitAt + (i - prompt) * emitEvery;
          const enter = interpolate(frame, [appear, appear + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (enter <= 0) return null;

          // The newest cell is the one that just arrived; everything before it
          // is "the past", and the past is what the two modes disagree about.
          const isNewest = !isPrompt && i - prompt === emitted - 1;
          const isPast = !isNewest;
          const hot = recompute && isPast ? pulse : 0;
          const held = cached && isPast;

          const tone = isPrompt ? C.gray : accent;
          const border = hot > 0 ? C.danger : held ? accent : tone;

          return (
            <div
              key={`${token.text}-${i}`}
              style={{
                fontFamily: F.mono,
                fontSize: size,
                lineHeight: 1,
                padding: `${Math.round(size * 0.42)}px ${Math.round(size * 0.6)}px`,
                borderRadius: 10,
                color: hot > 0 ? C.white : isPrompt ? C.gray : C.white,
                border: `1px solid ${border}${hot > 0 ? "" : "88"}`,
                background:
                  hot > 0
                    ? `${C.danger}${Math.round(20 + hot * 40).toString(16)}`
                    : held
                      ? `${accent}1F`
                      : isNewest
                        ? `${accent}26`
                        : "rgba(42, 50, 58, 0.45)",
                boxShadow: isNewest ? glow(accent, 0.5) : hot > 0 ? glow(C.danger, hot * 0.6) : "none",
                opacity: enter,
                transform: `translateY(${(1 - enter) * 14}px)`,
              }}
            >
              {token.text}
            </div>
          );
        })}

        {/* Caret: the row is still producing, and it is producing at the end. */}
        {emitted < generated ? (
          <div
            style={{
              width: 4,
              height: size * 1.4,
              borderRadius: 2,
              background: accent,
              opacity: frame % 24 < 12 ? 0.9 : 0.15,
              boxShadow: glow(accent, 0.5),
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
