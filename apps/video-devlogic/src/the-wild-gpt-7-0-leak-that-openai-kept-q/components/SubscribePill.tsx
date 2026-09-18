import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * The subscribe call-to-action, pulsing. Lives here rather than in `shared/`
 * because it appears twice inside this one film — mid-roll in act 3 and again
 * on the end card — and the only thing the two need to share is that they look
 * identical. Every other video builds its own; there is nothing to reuse.
 */
export const SubscribePill: React.FC<{
  delay?: number;
  label?: string;
  size?: number;
}> = ({ delay = 0, label = "Subscribe", size = 52 }) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.38,
        padding: `${size * 0.5}px ${size}px`,
        borderRadius: 999,
        background: `${C.neon}18`,
        border: `1px solid ${C.neon}88`,
        boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
        opacity: enter,
        transform: `translateY(${(1 - enter) * 22}px)`,
      }}
    >
      <Icon name="check" size={size * 0.77} color={C.neon} />
      <span
        style={{
          fontFamily: F.bold,
          fontSize: size,
          color: C.neon,
          letterSpacing: 1,
        }}
      >
        {label}
      </span>
    </div>
  );
};
