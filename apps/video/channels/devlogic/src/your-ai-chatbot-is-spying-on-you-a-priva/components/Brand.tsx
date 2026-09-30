import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";

const DIR = "yt-video-38";

type BrandDef = { label: string; logo?: string; plate?: boolean; mono?: string };

/**
 * Every company and product this film names. Marks come from
 * public/resources/yt-video-38/logos; dark marks (X, OpenAI) sit on the
 * light plate `Logo` provides rather than being recoloured. Names with no
 * file in the library get a neutral monogram tile of the same size, so a row
 * of brands stays one rhythm.
 *
 * Copilot is deliberately a monogram: the library's matched mark is GitHub
 * Copilot, and the study tested Microsoft's Copilot chatbot.
 */
export const BRANDS = {
  chatgpt: { label: "ChatGPT", logo: "openai", plate: true },
  openai: { label: "OpenAI", logo: "openai", plate: true },
  claude: { label: "Claude", logo: "claude" },
  gemini: { label: "Gemini", logo: "googlegemini" },
  copilot: { label: "Copilot", mono: "Co" },
  grok: { label: "Grok", mono: "Gk" },
  deepseek: { label: "DeepSeek", logo: "deepseek" },
  perplexity: { label: "Perplexity", logo: "perplexity" },
  lechat: { label: "Le Chat", logo: "mistralai" },
  metaai: { label: "Meta AI", logo: "meta" },
  meta: { label: "Meta", logo: "meta" },
  facebook: { label: "Facebook", logo: "meta" },
  tiktok: { label: "TikTok", mono: "Tt" },
  twitter: { label: "Twitter", logo: "x", plate: true },
  google: { label: "Google", logo: "google" },
  googleads: { label: "Google Ads", logo: "google" },
  reddit: { label: "Reddit", logo: "reddit" },
  linkedin: { label: "LinkedIn", mono: "in" },
  datadog: { label: "Datadog", mono: "Dd" },
  appsflyer: { label: "AppsFlyer", mono: "Af" },
  singular: { label: "Singular", mono: "Si" },
  xai: { label: "xAI", mono: "xAI" },
} satisfies Record<string, BrandDef>;

export type BrandId = keyof typeof BRANDS;

/** The mark alone: logo file, plated logo, or monogram tile. */
export const Mark: React.FC<{ id: BrandId; size?: number; delay?: number; mute?: number }> = ({
  id,
  size = 72,
  delay = 0,
  mute = 0,
}) => {
  const frame = useCurrentFrame();
  const b: BrandDef = BRANDS[id];
  if (b.logo) return <Logo name={b.logo} dir={DIR} size={size} delay={delay} plate={b.plate} mute={mute} />;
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
        borderRadius: size * 0.22,
        background: C.panel,
        border: `2px solid ${C.gray}55`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.bold,
        fontSize: size * (b.mono && b.mono.length > 2 ? 0.3 : 0.4),
        color: C.white,
        opacity: e * (1 - mute * 0.5),
        translate: `0px ${(1 - e) * 14}px`,
        flexShrink: 0,
      }}
    >
      {b.mono}
    </div>
  );
};

/** Mark above its name — for rows of brands. */
export const BrandTile: React.FC<{
  id: BrandId;
  size?: number;
  delay?: number;
  mute?: number;
  nameSize?: number;
  nameColor?: string;
}> = ({ id, size = 96, delay = 0, mute = 0, nameSize = 30, nameColor = C.white }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay + 4, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <Mark id={id} size={size} delay={delay} mute={mute} />
      <div
        style={{
          fontFamily: F.bold,
          fontSize: nameSize,
          color: mute ? C.gray : nameColor,
          opacity: e,
          whiteSpace: "nowrap",
        }}
      >
        {BRANDS[id].label}
      </div>
    </div>
  );
};

/** Mark beside its name — for cards and nodes. */
export const BrandInline: React.FC<{ id: BrandId; size?: number; nameSize?: number; label?: string }> = ({
  id,
  size = 52,
  nameSize = 32,
  label,
}) => (
  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
    <Mark id={id} size={size} />
    <span style={{ fontFamily: F.bold, fontSize: nameSize, color: C.white, whiteSpace: "nowrap" }}>
      {label ?? BRANDS[id].label}
    </span>
  </div>
);
