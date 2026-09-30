import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, textGlow, useEnter } from "../../shared/theme";

/** This video's resource folder under public/resources/. */
export const DIR = "yt-video-36";

/**
 * One hue per contender for the whole film, so no chart needs a legend twice:
 * the new Sol owns the channel neon, the old Sol is the same line one release
 * back (dark teal), Astra is the flagship violet, Opus takes the hue of the
 * Claude mark it stands next to, and anything that is money is amber.
 */
export const SOL = C.neon;
export const OLD = C.teal;
export const ASTRA = C.minimax;
export const OPUS = "#D97757";
export const MONEY = C.qwen;

export const OpenAIMark: React.FC<{ size?: number; delay?: number }> = ({ size = 56, delay = 0 }) => (
  <Logo name="openai" dir={DIR} plate size={size} delay={delay} />
);

export const AnthropicMark: React.FC<{ size?: number; delay?: number }> = ({ size = 56, delay = 0 }) => (
  <Logo name="anthropic" dir={DIR} plate size={size} delay={delay} />
);

export const ClaudeMark: React.FC<{ size?: number; delay?: number }> = ({ size = 56, delay = 0 }) => (
  <Logo name="claude" dir={DIR} size={size} delay={delay} />
);

/** A model name with its maker's mark beside it. */
export const ModelTag: React.FC<{
  name: string;
  color: string;
  sub?: string;
  mark?: "openai" | "claude" | "none";
  size?: number;
  delay?: number;
  glowing?: boolean;
  style?: React.CSSProperties;
}> = ({ name, color, sub, mark = "openai", size = 44, delay = 0, glowing = false, style }) => {
  const e = useEnter(delay, 14);
  const markSize = Math.round(size * 1.25);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.4,
        opacity: e,
        translate: `0 ${(1 - e) * 18}px`,
        ...style,
      }}
    >
      {mark === "openai" ? <OpenAIMark size={markSize} delay={delay} /> : null}
      {mark === "claude" ? <ClaudeMark size={markSize} delay={delay} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: size,
            lineHeight: 1.05,
            color,
            textShadow: glowing ? textGlow(color, 0.8) : "none",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </span>
        {sub ? (
          <span
            style={{
              fontFamily: F.mono,
              fontSize: Math.max(18, size * 0.44),
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
              whiteSpace: "nowrap",
            }}
          >
            {sub}
          </span>
        ) : null}
      </div>
    </div>
  );
};

/** Text that is struck through at `at` — a thing the voice rules out. */
export const Struck: React.FC<{
  children: React.ReactNode;
  at: number;
  delay?: number;
  size?: number;
  color?: string;
  strikeColor?: string;
  style?: React.CSSProperties;
}> = ({ children, at, delay = 0, size = 48, color = C.white, strikeColor = C.danger, style }) => {
  const frame = useCurrentFrame();
  const e = useEnter(delay, 12);
  const s = interpolate(frame, [at, at + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        position: "relative",
        display: "inline-block",
        fontFamily: F.bold,
        fontSize: size,
        color: s > 0 ? `${C.gray}` : color,
        opacity: e * (1 - s * 0.35),
        translate: `0 ${(1 - e) * 14}px`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          left: -8,
          right: -8,
          top: "54%",
          height: Math.max(4, size * 0.08),
          borderRadius: 4,
          background: strikeColor,
          boxShadow: `0 0 12px ${strikeColor}`,
          transformOrigin: "left center",
          scale: `${s} 1`,
        }}
      />
    </div>
  );
};

/** Hero number: a big neon figure with a small unit beside it. */
export const Hero: React.FC<{
  children: React.ReactNode;
  unit?: string;
  size?: number;
  color?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ children, unit, size = 300, color = C.neon, delay = 0, style }) => {
  const e = useEnter(delay, 12);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: size * 0.08,
        opacity: e,
        translate: `0 ${(1 - e) * 40}px`,
        ...style,
      }}
    >
      <span
        style={{
          fontFamily: F.display,
          fontSize: size,
          lineHeight: 0.9,
          color,
          textShadow: textGlow(color, 1.4),
          letterSpacing: -size * 0.02,
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </span>
      {unit ? (
        <span
          style={{
            fontFamily: F.mono,
            fontSize: size * 0.16,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
            whiteSpace: "nowrap",
          }}
        >
          {unit}
        </span>
      ) : null}
    </div>
  );
};
