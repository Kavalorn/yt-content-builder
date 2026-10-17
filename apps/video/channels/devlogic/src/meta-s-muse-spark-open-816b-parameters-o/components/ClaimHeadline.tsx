import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "./Mark";

const WORDS = ["the", "most", "capable", "US", "open-weight", "model", "to", "date"];
const KEY = 3;

/**
 * Meta's headline claim, verbatim, with its attribution always on screen.
 * `litAt` singles out "US": the word lifts into a neon box and the rest of the
 * sentence drains to grey — the film's thesis is that this one word carries
 * the claim, so it is the only thing that moves.
 */
export const ClaimHeadline: React.FC<{
  size?: number;
  delay?: number;
  litAt?: number;
  /** Swap the closing quote for a question mark. */
  question?: boolean;
  maxWidth?: number;
}> = ({ size = 64, delay = 0, litAt, question = false, maxWidth = 1500 }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const inP = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const lit = litAt === undefined ? 0 : interpolate(frame, [litAt, litAt + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 30,
        maxWidth,
        opacity: inP,
        translate: `0px ${(1 - inP) * 20}px`,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: size,
          lineHeight: 1.3,
          textAlign: "center",
          color: C.white,
        }}
      >
        <span style={{ color: C.teal }}>“</span>
        {WORDS.map((w, i) => {
          const key = i === KEY;
          return (
            <React.Fragment key={i}>
              {i > 0 ? " " : null}
              <span
                style={
                  key
                    ? {
                        display: "inline-block",
                        padding: `0 ${size * 0.22}px`,
                        borderRadius: size * 0.14,
                        color: lit > 0.5 ? C.neon : C.white,
                        background: `rgba(21, 242, 214, ${0.12 * lit})`,
                        border: `2px solid rgba(21, 242, 214, ${lit})`,
                        boxShadow: lit > 0.1 ? glow(C.neon, lit) : "none",
                        textShadow: lit > 0.1 ? textGlow(C.neon, lit) : "none",
                        translate: `0px ${-lit * 6}px`,
                      }
                    : { color: lit > 0 ? `rgba(160, 170, 178, ${1 - lit * 0.45})` : C.white }
                }
              >
                {w}
              </span>
            </React.Fragment>
          );
        })}
        <span style={{ color: C.teal }}>{question ? "?" : "”"}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Mark name="meta" size={44} delay={delay + 6} />
        <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
          Meta · launch post
        </span>
      </div>
    </div>
  );
};
