import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";

/** This video's resource folder — the only place its logos exist. */
const DIR = "yt-video-52";

export const MetaLogo: React.FC<{ size?: number; delay?: number; label?: string; style?: React.CSSProperties }> = ({
  size = 64,
  delay = 0,
  label,
  style,
}) => <Logo name="meta" dir={DIR} size={size} delay={delay} label={label} style={style} />;

export const ClaudeLogo: React.FC<{ size?: number; delay?: number; label?: string; style?: React.CSSProperties }> = ({
  size = 64,
  delay = 0,
  label,
  style,
}) => <Logo name="claude" dir={DIR} size={size} delay={delay} label={label} style={style} />;

/**
 * GPT has no mark in this video's library, so it gets a neutral monogram tile
 * of the same footprint as a logo — never a lookalike of OpenAI's mark.
 */
export const GptMark: React.FC<{ size?: number; delay?: number }> = ({ size = 64, delay = 0 }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        border: `2px solid ${C.white}AA`,
        background: C.panel,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.bold,
        fontSize: size * 0.32,
        letterSpacing: 1,
        color: C.white,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      GPT
    </div>
  );
};

/** Meta mark + model name on one line — how every Muse model is named on screen. */
export const MuseName: React.FC<{
  name: string;
  size?: number;
  delay?: number;
  color?: string;
}> = ({ name, size = 40, delay = 0, color = C.white }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.4, opacity: e }}>
      <MetaLogo size={size * 1.1} delay={delay} />
      <span style={{ fontFamily: F.bold, fontSize: size, color, whiteSpace: "nowrap" }}>{name}</span>
    </div>
  );
};
