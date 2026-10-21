import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, mixHex, textGlow } from "../../shared/theme";

/** This video's resource folder — the only place its logos exist. */
export const DIR = "yt-video-65";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Anthropic's mark is black: it sits on a light plate, never inverted. */
export const AnthropicMark: React.FC<{ size?: number; delay?: number }> = ({ size = 56, delay = 0 }) => (
  <Logo name="anthropic" dir={DIR} plate size={size} delay={delay} />
);

/** The Claude mark stands next to the model name, Mythos. */
export const ClaudeMark: React.FC<{ size?: number; delay?: number }> = ({ size = 48, delay = 0 }) => (
  <Logo name="claude" dir={DIR} size={size} delay={delay} />
);

/**
 * A partner with no logo file on disk, written as a plain wordmark on the same
 * light plate the dark marks use, so a row of partners reads as one row.
 */
export const WordTile: React.FC<{ text: string; size?: number; delay?: number }> = ({ text, size = 84, delay = 0 }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        height: size,
        minWidth: size,
        padding: "0 18px",
        borderRadius: size * 0.22,
        background: "#F4F6F8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 6px 22px rgba(0,0,0,0.35)",
        fontFamily: F.bold,
        fontSize: size * 0.26,
        color: C.bg,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

/** Words inside a quote that light up when the voice leans on them. */
export const Lit: React.FC<{ children: React.ReactNode; at: number; accent?: string }> = ({
  children,
  at,
  accent = C.neon,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <span
      style={{
        position: "relative",
        color: mixHex(C.white, accent, t),
        textShadow: t > 0 ? textGlow(accent, t * 0.8) : "none",
      }}
    >
      {children}
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: -6,
          height: 4,
          borderRadius: 4,
          background: accent,
          boxShadow: `0 0 14px ${accent}`,
          scale: `${t} 1`,
          transformOrigin: "left center",
        }}
      />
    </span>
  );
};

/** A rubber stamp landing on the picture: tilted, bordered, no scaling. */
export const Stamp: React.FC<{
  children: React.ReactNode;
  at: number;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, at, color = C.qwen, size = 64, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "inline-block",
        padding: `${size * 0.18}px ${size * 0.5}px`,
        border: `${Math.max(4, size * 0.08)}px solid ${color}`,
        borderRadius: size * 0.2,
        color,
        fontFamily: F.bold,
        fontSize: size,
        letterSpacing: size * 0.08,
        textTransform: "uppercase",
        rotate: "-6deg",
        opacity: e,
        translate: `0px ${(1 - e) * -24}px`,
        textShadow: textGlow(color, 0.5),
        background: "rgba(26, 30, 35, 0.85)",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
