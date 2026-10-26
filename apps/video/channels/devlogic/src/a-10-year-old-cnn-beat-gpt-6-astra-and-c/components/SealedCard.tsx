import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** A frame no scene reaches. Not `Infinity`: `interpolate` rejects non-finite ranges. */
const NEVER = 1e9;

/**
 * The film's held-back number: a sealed envelope with a "?" that is planted at
 * the end of act 1 and opened in act 4. Same card both times, so the viewer
 * recognises the payoff. `tag` hangs an owner label off it at `tagAt`;
 * `openAt` folds the flap and swaps the "?" for `children`.
 */
export const SealedCard: React.FC<{
  kicker?: string;
  tag?: React.ReactNode;
  tagAt?: number;
  openAt?: number;
  children?: React.ReactNode;
  width?: number;
  accent?: string;
  delay?: number;
}> = ({ kicker, tag, tagAt = NEVER, openAt = NEVER, children, width = 560, accent = C.danger, delay = 0 }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const tagP = interpolate(frame, [tagAt, tagAt + 14], [0, 1], { ...clamp, easing: EASE });
  const fold = interpolate(frame, [openAt, openAt + 14], [0, 1], { ...clamp, easing: EASE_IO });
  const reveal = interpolate(frame, [openAt + 10, openAt + 26], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.65 + 0.35 * Math.sin(frame / 9);
  const height = width * 0.66;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 26,
        opacity: enter,
        translate: `0px ${interpolate(enter, [0, 1], [30, 0])}px`,
      }}
    >
      {kicker ? (
        <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 5, textTransform: "uppercase", color: C.gray }}>
          {kicker}
        </div>
      ) : null}
      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: 22,
          background: `linear-gradient(160deg, ${C.panel}, ${C.bgDeep})`,
          border: `2px solid ${accent}${fold > 0.5 ? "cc" : "88"}`,
          boxShadow: glow(accent, 0.6 + 0.6 * pulse * (1 - fold)),
          overflow: "hidden",
        }}
      >
        <svg
          width={width}
          height={height * 0.55}
          viewBox="0 0 100 55"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "top",
            scale: `1 ${1 - fold}`,
          }}
        >
          <path d="M 0 0 L 50 52 L 100 0 Z" fill={C.panel} stroke={`${accent}88`} strokeWidth="0.6" />
        </svg>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: height * 0.52,
            width: 96,
            height: 96,
            marginLeft: -48,
            marginTop: -48,
            borderRadius: 48,
            background: accent,
            opacity: 1 - fold,
            boxShadow: glow(accent, 1.2),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.display,
            fontSize: 62,
            color: C.bgDeep,
          }}
        >
          ?
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: reveal,
            translate: `0px ${interpolate(reveal, [0, 1], [20, 0])}px`,
          }}
        >
          {children}
        </div>
      </div>
      {tag ? (
        <div
          style={{
            opacity: tagP,
            translate: `0px ${interpolate(tagP, [0, 1], [-16, 0])}px`,
            fontFamily: F.mono,
            fontSize: 24,
            color: C.white,
            textShadow: textGlow(C.white, 0.3),
          }}
        >
          {tag}
        </div>
      ) : null}
    </div>
  );
};
