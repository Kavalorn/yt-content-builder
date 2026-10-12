import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, EASE, F } from "../../shared/theme";

/** A pill that arrives, then gets struck through: "not this". */
export const StrikeChip: React.FC<{
  icon?: IconName;
  label: string;
  at: number;
  strikeAt: number;
  size?: number;
}> = ({ icon, label, at, strikeAt, size = 42 }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [strikeAt, strikeAt + 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <Reveal delay={at} y={16}>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: size * 0.38,
          padding: `${size * 0.42}px ${size * 0.8}px`,
          borderRadius: 999,
          border: `1px solid ${C.gray}66`,
          background: "rgba(42,50,58,0.7)",
          opacity: 1 - s * 0.55,
        }}
      >
        {icon ? <Icon name={icon} size={size * 0.86} color={C.gray} /> : null}
        <span style={{ fontFamily: F.bold, fontSize: size, color: C.white, whiteSpace: "nowrap" }}>
          {label}
        </span>
        <div
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            top: "50%",
            height: Math.max(3, size * 0.12),
            background: C.danger,
            scale: `${s} 1`,
            transformOrigin: "left center",
          }}
        />
      </div>
    </Reveal>
  );
};
