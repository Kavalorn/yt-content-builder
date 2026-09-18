import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

/** Pulsing voice orb — stands in for a TTS model / a "voice". */
export const VoiceOrb: React.FC<{
  accent?: string;
  size?: number;
  delay?: number;
  speed?: number;
  children?: React.ReactNode;
}> = ({ accent = C.neon, size = 190, delay = 0, speed = 1, children }) => {
  const frame = useCurrentFrame();
  const t = (frame - delay) / 30;
  const appear = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width: size,
        height: size,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: appear,
        scale: interpolate(appear, [0, 1], [0.7, 1], {
          output: "perceptual-scale",
        }),
      }}
    >
      {[0, 1, 2].map((ring) => {
        const phase = (t * 0.55 * speed + ring / 3) % 1;
        return (
          <div
            key={ring}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `2px solid ${accent}`,
              opacity: (1 - phase) * 0.5,
              scale: (1 + phase * 0.55).toString(),
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: `radial-gradient(circle at 50% 40%, ${accent}55 0%, ${accent}18 45%, transparent 72%)`,
          boxShadow: `0 0 70px ${accent}44, inset 0 0 50px ${accent}22`,
          border: `1px solid ${accent}66`,
        }}
      />
      <div
        style={{
          position: "relative",
          fontFamily: F.bold,
          fontSize: size * 0.2,
          color: accent,
          textShadow: textGlow(accent, 1.4),
          textAlign: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Orb + model name + one-line descriptor. */
export const ModelBadge: React.FC<{
  name: string;
  sub?: string;
  accent?: string;
  delay?: number;
  orbSize?: number;
  glyph?: React.ReactNode;
  nameSize?: number;
}> = ({
  name,
  sub,
  accent = C.neon,
  delay = 0,
  orbSize = 190,
  glyph,
  nameSize = 46,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay + 8, delay + 24], [0, 1], {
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
        gap: 22,
      }}
    >
      <VoiceOrb accent={accent} size={orbSize} delay={delay}>
        {glyph}
      </VoiceOrb>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: nameSize,
          color: C.white,
          opacity: p,
          translate: `0px ${(1 - p) * 18}px`,
          textAlign: "center",
        }}
      >
        {name}
      </div>
      {sub ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: accent,
            opacity: p,
            translate: `0px ${(1 - p) * 14}px`,
            textAlign: "center",
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
