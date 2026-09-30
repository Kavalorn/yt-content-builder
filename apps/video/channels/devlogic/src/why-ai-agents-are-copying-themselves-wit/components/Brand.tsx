import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";

export type BrandMark = "alibabadotcom" | "qwen" | "deepseek" | "google" | "openai";

/** Marks this video has on disk; OpenAI is the dark one and gets a plate. */
const DARK: BrandMark[] = ["openai"];

/**
 * A company or model name with its mark next to it (`row`) or above it
 * (`stack`, for a row of contenders). Companies with no mark in this video's
 * resource folder get a neutral monogram tile of the same footprint, so a row
 * of marks stays aligned without inventing anyone's logo.
 */
export const Brand: React.FC<{
  logo?: BrandMark;
  mono?: string;
  name: React.ReactNode;
  sub?: string;
  size?: number;
  nameSize?: number;
  layout?: "row" | "stack";
  delay?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ logo, mono, name, sub, size = 72, nameSize, layout = "row", delay = 0, color = C.white, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const stack = layout === "stack";
  const ns = nameSize ?? (stack ? 34 : 40);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: stack ? "column" : "row",
        alignItems: "center",
        gap: stack ? 18 : 22,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
        ...style,
      }}
    >
      {logo ? (
        <Logo name={logo} dir="yt-video-42" size={size} plate={DARK.includes(logo)} delay={delay} />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: size * 0.22,
            border: `2px solid ${C.gray}66`,
            background: C.panel,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: size * 0.46,
            color: C.white,
          }}
        >
          {mono ?? "?"}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", alignItems: stack ? "center" : "flex-start", gap: 4 }}>
        <div style={{ fontFamily: F.bold, fontSize: ns, color, lineHeight: 1.1, whiteSpace: "nowrap" }}>{name}</div>
        {sub ? (
          <div style={{ fontFamily: F.mono, fontSize: Math.round(ns * 0.55), color: C.gray, letterSpacing: 1, whiteSpace: "nowrap" }}>
            {sub}
          </div>
        ) : null}
      </div>
    </div>
  );
};
