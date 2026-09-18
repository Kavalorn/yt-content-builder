import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../shared/Logo";
import { C, EASE, F, textGlow } from "../shared/theme";
import { LOGO_DIR, type Platform } from "./platforms";

/**
 * A platform's identity on screen.
 *
 * Local to this film rather than shared, because it encodes a fact specific to
 * it: two of the three brands have a licence-clean mark in Simple Icons and
 * one does not. Udio therefore always appears as type in its own accent, and
 * the component makes that substitution automatic so no scene quietly invents
 * a logo to keep a row symmetrical. The wordmark under the icon is always
 * drawn, so a logo row and a type row line up at the same baseline.
 */
export const Mark: React.FC<{
  platform: Platform;
  size?: number;
  delay?: number;
  /** Small line under the name — the role, a verdict, a price. */
  sub?: string;
  /** Drain it back to grey: present, but not the subject of the scene. */
  dim?: boolean;
  style?: React.CSSProperties;
}> = ({ platform, size = 76, delay = 0, sub, dim = false, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const accent = dim ? C.gray : platform.accent;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        opacity: e * (dim ? 0.45 : 1),
        translate: `0px ${(1 - e) * 16}px`,
        ...style,
      }}
    >
      {platform.logo ? (
        <Logo name={platform.logo} dir={LOGO_DIR} size={size} delay={delay} />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: size * 0.24,
            border: `2px solid ${accent}66`,
            fontFamily: F.bold,
            fontSize: size * 0.52,
            color: accent,
            textShadow: dim ? undefined : textGlow(accent, 0.8),
          }}
        >
          {platform.name.charAt(0)}
        </div>
      )}
      <div
        style={{
          fontFamily: F.bold,
          fontSize: Math.max(22, size * 0.36),
          letterSpacing: 3,
          color: dim ? C.gray : C.white,
        }}
      >
        {platform.name}
      </div>
      {sub ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: Math.max(15, size * 0.22),
            letterSpacing: 2,
            textTransform: "uppercase",
            color: accent,
            whiteSpace: "nowrap",
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
