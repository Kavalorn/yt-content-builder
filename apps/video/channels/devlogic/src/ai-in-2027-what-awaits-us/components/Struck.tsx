import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "../../shared/theme";

/**
 * Crosses a thing out on a given frame and dims what is left.
 *
 * The narration keeps working by elimination — not an essay, not a robot
 * uprising, not the product, not a war, not that the model lies — and every
 * one of those is a thing that has to be *on screen* before it can be
 * withdrawn. Fading the wrong answer out is not the same statement: a rule
 * drawn through it says someone considered it and rejected it.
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
