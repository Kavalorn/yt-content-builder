import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type ClaimStatus = "rumor" | "reported" | "confirmed" | "debunked";

const STATUS: Record<ClaimStatus, { color: string; text: string }> = {
  rumor: { color: C.qwen, text: "unverified" },
  reported: { color: C.teal, text: "reported" },
  confirmed: { color: C.neon, text: "on the record" },
  debunked: { color: C.danger, text: "no evidence" },
};

/**
 * A claim with the standing of its evidence stamped on it: where it came from,
 * what it says, and whether anybody has actually confirmed it.
 *
 * `Panel` and `QuoteBlock` both put a statement on screen and neither can say
 * how much weight to give it — a quote card silently grants its source
 * authority, which is the opposite of what a film about a leak needs. Here the
 * evidential status is a first-class property of the card, drawn as a stamp in
 * a fixed colour, so a viewer who learns the colour once can read every later
 * card without narration: amber is a rumour, red has been checked and failed,
 * neon is on the record. That is also why the stamp lands on its own frame —
 * the claim is read first and judged second, in the order the voice says it.
 *
 * `redacted` covers the headline with a bar until `revealAt`, for the case
 * where the withheld word *is* the hook.
 */
export const ClaimCard: React.FC<{
  headline: React.ReactNode;
  /** Printed above the headline, in mono — a publication, a forum, a filing. */
  source?: string;
  /** Short supporting rows under the headline. Not sentences. */
  lines?: string[];
  status?: ClaimStatus;
  /** Frame the stamp lands. Omit to have it arrive with the card. */
  statusAt?: number;
  /** Overrides the stamp wording without changing its colour. */
  statusLabel?: string;
  /** Hide the headline behind a bar until `revealAt`. */
  redacted?: boolean;
  revealAt?: number;
  width?: number;
  size?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  headline,
  source,
  lines = [],
  status = "rumor",
  statusAt,
  statusLabel,
  redacted = false,
  revealAt = 0,
  width = 1180,
  size = 58,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { color, text } = STATUS[status];

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Seven frames: an impact, not a zoom. A stamp that eases in over half a
  // second reads as a title card and stops being a verdict.
  const at = statusAt ?? delay + 10;
  const stamp = interpolate(frame, [at, at + 7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const hidden = redacted && frame < revealAt;

  return (
    <div
      style={{
        position: "relative",
        width,
        padding: "44px 52px 46px",
        borderRadius: 18,
        background: C.panelSoft,
        border: `1px solid ${color}55`,
        boxShadow: glow(color, 0.55),
        opacity: enter,
        transform: `translateY(${(1 - enter) * 24}px)`,
        ...style,
      }}
    >
      {source ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 1.5,
            color: C.gray,
            marginBottom: 20,
          }}
        >
          {source}
        </div>
      ) : null}

      <div style={{ position: "relative", display: "inline-block" }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: size,
            lineHeight: 1.15,
            color: C.white,
            opacity: hidden ? 0 : 1,
            maxWidth: width - 220,
          }}
        >
          {headline}
        </div>
        {hidden ? (
          <div
            style={{
              position: "absolute",
              inset: "6% -10px 10% -10px",
              borderRadius: 6,
              background: `repeating-linear-gradient(-45deg, ${C.bgDeep}, ${C.bgDeep} 10px, ${C.panel} 10px, ${C.panel} 12px)`,
              border: `1px solid ${color}66`,
              boxShadow: glow(color, 0.35),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="lock" size={size * 0.4} color={`${color}aa`} strokeWidth={1.4} />
          </div>
        ) : null}
      </div>

      {lines.length > 0 ? (
        <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 14 }}>
          {lines.map((l, i) => {
            const p = interpolate(frame, [delay + 16 + i * 9, delay + 30 + i * 9], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            return (
              <div
                key={l}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  opacity: p,
                  transform: `translateX(${(1 - p) * -18}px)`,
                }}
              >
                <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
                <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>{l}</span>
              </div>
            );
          })}
        </div>
      ) : null}

      {stamp > 0 ? (
        <div
          style={{
            position: "absolute",
            top: -26,
            right: 46,
            padding: "12px 26px",
            borderRadius: 8,
            border: `3px solid ${color}`,
            background: `${C.bgDeep}ee`,
            boxShadow: glow(color, 0.8),
            opacity: stamp,
            rotate: "-7deg",
            scale: interpolate(stamp, [0, 1], [1.35, 1]),
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 30,
              letterSpacing: 4,
              textTransform: "uppercase",
              color,
              textShadow: textGlow(color, 0.8),
            }}
          >
            {statusLabel ?? text}
          </span>
        </div>
      ) : null}
    </div>
  );
};
