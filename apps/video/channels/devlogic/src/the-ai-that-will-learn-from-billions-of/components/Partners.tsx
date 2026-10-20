import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, textGlow } from "../../shared/theme";

/** Library folder this video's brand marks were copied into. */
export const RES = "yt-video-62";

/**
 * CERN as a set name, not a logo: there is no CERN mark in this video's
 * library, and drawing one by hand would be a copy of a trademark. Type in
 * the channel's own face reads as "the lab" without pretending to be its badge.
 */
export const CernMark: React.FC<{ size?: number; sub?: string; delay?: number }> = ({
  size = 96,
  sub,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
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
        gap: 10,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: size,
          letterSpacing: size * 0.12,
          color: C.white,
          lineHeight: 1,
          textShadow: textGlow(C.neon, 0.5),
        }}
      >
        CERN
      </div>
      {sub ? (
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
};

/** Mistral's own mark from the library, with the name set beside it. */
export const MistralMark: React.FC<{ size?: number; sub?: string; delay?: number }> = ({
  size = 96,
  sub,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: size * 0.22 }}>
        <Logo name="mistralai" dir={RES} size={size * 0.9} delay={delay} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: size * 0.82,
            color: C.white,
            lineHeight: 1,
            opacity: e,
            translate: `0px ${(1 - e) * 14}px`,
          }}
        >
          Mistral AI
        </div>
      </div>
      {sub ? (
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, textTransform: "uppercase", opacity: e }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
};
