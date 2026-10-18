import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ModelChip } from "./Brand";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type Rate = { label: string; price: string; at: number };

/**
 * One model's list price as the vendor card shows it: the model, an optional
 * release tag, and one row per billed line, each landing when it is read out.
 */
export const RateCard: React.FC<{
  name: string;
  color: string;
  tag?: string;
  tagAt?: number;
  rates: Rate[];
  at: number;
  width?: number;
}> = ({ name, color, tag, tagAt, rates, at, width = 700 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const tagP = interpolate(frame, [tagAt ?? at, (tagAt ?? at) + 10], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        width,
        boxSizing: "border-box",
        padding: "48px 56px",
        borderRadius: 28,
        background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
        border: `2px solid ${color}77`,
        boxShadow: glow(color, 0.45),
        display: "flex",
        flexDirection: "column",
        gap: 34,
        opacity: p,
        translate: `0px ${(1 - p) * 40}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <ModelChip name={name} color={color} size={46} delay={at} />
        {tag ? (
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              color,
              padding: "8px 16px",
              borderRadius: 10,
              border: `1px solid ${color}88`,
              opacity: tagP,
            }}
          >
            {tag}
          </span>
        ) : null}
      </div>
      <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
        per 1M tokens
      </span>
      {rates.map((r) => {
        const rp = interpolate(frame, [r.at, r.at + 12], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={r.label}
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              borderTop: `1px solid ${C.panel}`,
              paddingTop: 22,
              opacity: 0.25 + rp * 0.75,
            }}
          >
            <span style={{ fontFamily: F.regular, fontSize: 40, color: C.white }}>{r.label}</span>
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 96,
                lineHeight: 1,
                color,
                textShadow: textGlow(color, 0.8),
                opacity: rp,
                translate: `0px ${(1 - rp) * 16}px`,
              }}
            >
              {r.price}
            </span>
          </div>
        );
      })}
    </div>
  );
};
