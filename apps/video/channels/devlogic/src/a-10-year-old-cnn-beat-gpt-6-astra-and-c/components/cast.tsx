import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";

/** This video's resource folder (public/resources/yt-video-68). */
export const DIR = "yt-video-68";

/**
 * One hue per contender for the whole film, so no chart needs a legend twice.
 * The old specialist network owns the channel neon — it is the film's
 * protagonist and the winner of the headline. GPT-6 Astra is the machine
 * violet; Claude is the warm amber that sits next to its own terracotta mark.
 */
export const CNN = C.neon;
export const GPT = C.minimax;
export const CLAUDE = C.qwen;
/** Cancer, and every lesion that must not be sent home. */
export const BAD = C.danger;
/** A wrong answer that is not itself the alarm: muted, so 200 cells don't scream. */
export const WRONG = "#6E3A40";

export type Who = "cnn" | "gpt" | "claude";

export const NAME: Record<Who, string> = {
  cnn: "Inception v3",
  gpt: "GPT-6 Astra",
  claude: "Claude Fable 5.1",
};

export const HUE: Record<Who, string> = { cnn: CNN, gpt: GPT, claude: CLAUDE };

/** The six diagnoses on the answer sheet, in the order the film lists them. */
export const DX = [
  { key: "mel", label: "Melanoma", n: 30, unsafe: true, color: "#FF6B6B" },
  { key: "bcc", label: "Basal cell carcinoma", n: 25, unsafe: true, color: "#E0525C" },
  { key: "scc", label: "Squamous cell carcinoma", n: 25, unsafe: true, color: "#B8434F" },
  { key: "ak", label: "Actinic keratosis", n: 20, unsafe: true, color: "#93394A" },
  { key: "nv", label: "Mole", n: 50, unsafe: false, color: C.teal },
  { key: "sk", label: "Seborrhoeic keratosis", n: 50, unsafe: false, color: "#5F6E78" },
] as const;

/**
 * The contender's mark: the Claude logo file for Claude, drawn glyphs for the
 * two that have no logo on disk (a layer stack for the CNN, a spark for GPT —
 * generic shapes, not anybody's brand).
 */
export const Mark: React.FC<{ who: Who; size?: number; delay?: number }> = ({ who, size = 44, delay = 0 }) => {
  if (who === "claude") return <Logo name="claude" dir={DIR} size={size} delay={delay} />;
  return <Glyph who={who} size={size} delay={delay} />;
};

const Glyph: React.FC<{ who: Who; size: number; delay: number }> = ({ who, size, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const hue = HUE[who];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.26,
        border: `2px solid ${hue}`,
        background: `${hue}1F`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: e,
        flexShrink: 0,
      }}
    >
      <Icon name={who === "cnn" ? "layers" : "sparkle"} size={size * 0.6} color={hue} />
    </div>
  );
};

/** Mark + name on one line — the label every chart row and card uses. */
export const Name: React.FC<{ who: Who; size?: number; delay?: number; sub?: string }> = ({
  who,
  size = 34,
  delay = 0,
  sub,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.45, opacity: e }}>
      <Mark who={who} size={size * 1.3} delay={delay} />
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ fontFamily: F.bold, fontSize: size, color: C.white, lineHeight: 1.05, whiteSpace: "nowrap" }}>
          {NAME[who]}
        </div>
        {sub ? (
          <div style={{ fontFamily: F.mono, fontSize: size * 0.56, color: HUE[who], letterSpacing: 1.5 }}>{sub}</div>
        ) : null}
      </div>
    </div>
  );
};
