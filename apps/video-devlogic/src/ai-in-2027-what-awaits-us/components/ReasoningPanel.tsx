import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

const GLYPHS = "⌁⋔⟊∎⊹⧫⟐⌖⩫⊸⋈⟡⊞⌗⟁⊻⋉⟒⌾⊛";

/**
 * The chain of thought, as something a person can either read or not read.
 *
 * Neon means "you can check this" everywhere in this film, so the readable
 * state is drawn as ordered neon lines with a gutter — the universal shape of
 * text — and the unreadable state replaces those lines with glyphs that are
 * plainly not a language anyone in the room speaks. Neither state contains
 * real sentences on purpose: writing plausible model reasoning would be
 * inventing evidence, and the argument is about legibility, not content.
 *
 * The swap is a hard cut with a two-frame blink, never a tween. A slow morph
 * would say the reasoning drifted out of English gradually; the document says
 * it stopped.
 */
export const ReasoningPanel: React.FC<{
  /** Frame English gives out. Omit to stay readable. */
  scrambleAt?: number;
  /** Frame it comes back — act 7's rollback. */
  restoreAt?: number;
  rows?: number;
  width?: number;
  delay?: number;
  accent?: string;
  lostAccent?: string;
  /** Small label above the panel. */
  title?: string;
  style?: React.CSSProperties;
}> = ({
  scrambleAt,
  restoreAt,
  rows = 7,
  width = 780,
  delay = 0,
  accent = C.neon,
  lostAccent = C.gray,
  title = "CHAIN OF THOUGHT",
  style,
}) => {
  const frame = useCurrentFrame();

  const scrambled =
    scrambleAt !== undefined &&
    frame >= scrambleAt &&
    !(restoreAt !== undefined && frame >= restoreAt);

  const swapFrames = [scrambleAt, restoreAt].filter(
    (f): f is number => f !== undefined,
  );
  const blink = swapFrames.reduce((acc, f) => {
    const b = interpolate(frame, [f - 1, f, f + 2], [1, 0.15, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return Math.min(acc, b);
  }, 1);

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const color = scrambled ? lostAccent : accent;

  return (
    <div
      style={{
        width,
        padding: 30,
        borderRadius: 18,
        background: "rgba(26,30,35,0.72)",
        border: `1px solid ${color}55`,
        opacity: enter * blink,
        translate: `0px ${(1 - enter) * 16}px`,
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 19,
          letterSpacing: 4,
          color: C.gray,
          marginBottom: 20,
        }}
      >
        {title}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {Array.from({ length: rows }).map((_, i) => {
          const w = 0.45 + random(`row-${i}`) * 0.5;
          return (
            <div
              key={i}
              style={{ display: "flex", alignItems: "center", gap: 16 }}
            >
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 18,
                  color: `${C.gray}88`,
                  width: 26,
                }}
              >
                {i + 1}
              </span>
              {scrambled ? (
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 3,
                    color: lostAccent,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {Array.from({
                    length: Math.round(w * 26),
                  })
                    .map(
                      (_unused, k) =>
                        GLYPHS[
                          Math.floor(random(`g-${i}-${k}`) * GLYPHS.length)
                        ],
                    )
                    .join(" ")}
                </span>
              ) : (
                <span
                  style={{
                    height: 12,
                    width: `${w * 100}%`,
                    borderRadius: 6,
                    background: `linear-gradient(90deg, ${accent}cc, ${accent}44)`,
                    boxShadow: `0 0 12px ${accent}44`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
