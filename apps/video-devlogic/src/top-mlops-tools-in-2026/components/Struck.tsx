import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "../../shared/theme";

/**
 * Rules a line through something on a given frame and dims what is left.
 *
 * The narration argues by elimination all the way through — the number is not
 * a result, it is not one product, Docker is not an MLOps tool, a feature
 * checklist is not a reason — and an eliminated thing has to be on screen
 * before it can be withdrawn. Fading it out would be a different sentence:
 * a rule drawn through it says somebody considered it and said no.
 */
export const Struck: React.FC<{
  /** Frame the rule is drawn on. */
  at: number;
  children: React.ReactNode;
  color?: string;
  /** Opacity the content settles at once it is struck. */
  to?: number;
  thickness?: number;
  style?: React.CSSProperties;
}> = ({ at, children, color = C.danger, to = 0.3, thickness = 3, style }) => {
  const frame = useCurrentFrame();
  const wipe = interpolate(frame, [at, at + 9], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const dim = interpolate(frame, [at + 4, at + 16], [1, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", ...style }}>
      <div style={{ opacity: dim }}>{children}</div>
      {wipe > 0 ? (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 0,
            width: `${wipe * 100}%`,
            height: thickness,
            marginTop: -thickness / 2,
            background: color,
            boxShadow: `0 0 14px ${color}aa`,
            borderRadius: thickness,
          }}
        />
      ) : null}
    </div>
  );
};
