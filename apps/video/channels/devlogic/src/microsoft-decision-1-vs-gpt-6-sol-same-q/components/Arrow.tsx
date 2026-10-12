import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/** A horizontal connector that draws itself left to right (scaleX). */
export const Arrow: React.FC<{
  width?: number;
  color?: string;
  delay?: number;
  label?: string;
}> = ({ width = 90, color = C.teal, delay = 0, label }) => {
  const frame = useCurrentFrame();
  const d = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div style={{ position: "relative", width, height: 30, opacity: d > 0 ? 1 : 0 }}>
      <svg
        width={width}
        height={30}
        style={{ scale: `${d} 1`, transformOrigin: "left center", overflow: "visible" }}
      >
        <line x1={0} y1={15} x2={width - 4} y2={15} stroke={color} strokeWidth={3} />
        <polyline
          points={`${width - 16},5 ${width - 4},15 ${width - 16},25`}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -34,
            translate: "-50% 0px",
            whiteSpace: "nowrap",
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            opacity: d,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
