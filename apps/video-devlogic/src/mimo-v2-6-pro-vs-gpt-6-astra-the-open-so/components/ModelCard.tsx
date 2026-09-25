import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import type { Model } from "./models";

/** A contender's corner card: name at poster size, its standing, and a
 * slot underneath for whatever the scene needs to hang on it. */
export const ModelCard: React.FC<{
  model: Model;
  delay?: number;
  width?: number;
  kicker?: string;
  children?: React.ReactNode;
}> = ({ model, delay = 0, width = 640, kicker, children }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        padding: "54px 50px",
        borderRadius: 26,
        background: `linear-gradient(165deg, ${model.accent}22, ${C.bgDeep}f0 60%)`,
        border: `2px solid ${model.accent}`,
        boxShadow: glow(model.accent, 0.9),
        opacity: p,
        translate: `0 ${(1 - p) * 40}px`,
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: model.accent,
        }}
      >
        {kicker ?? model.tag}
      </span>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 76,
          lineHeight: 1,
          color: C.white,
          textShadow: textGlow(model.accent, 0.8),
          whiteSpace: "nowrap",
        }}
      >
        {model.label}
      </span>
      {children}
    </div>
  );
};
