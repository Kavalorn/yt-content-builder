import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F } from "./theme";

/**
 * A needle walking off a reference notch, with no numbers anywhere.
 *
 * The film has no primary measurement of speaker drift (see FACT-CHECK.md
 * "Not independently verified"), so `Slider` — which prints a live numeric
 * readout — would fabricate a precision this scene cannot back up. This
 * shows only the shape of the drift: an axis name, a neon notch for "where
 * it started", and a needle that walks off it.
 */
export const DriftNeedle: React.FC<{
  label: string;
  /** How far the needle walks off-notch, 0…1. Shape only, never shown as a number. */
  offset?: number;
  delay?: number;
  moveAt?: number;
  moveDuration?: number;
  width?: number;
}> = ({
  label,
  offset = 0.6,
  delay = 0,
  moveAt = 0,
  moveDuration = 24,
  width = 900,
}) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const walk = interpolate(frame, [moveAt, moveAt + moveDuration], [0, offset], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });
  const pct = 50 + walk * 50;
  const moved = walk > offset * 0.5;

  return (
    <div
      style={{
        width,
        opacity: appear,
        translate: `0px ${(1 - appear) * 16}px`,
      }}
    >
      <div
        style={{
          position: "relative",
          height: 8,
          borderRadius: 999,
          background: C.panel,
          border: `1px solid ${C.neon}22`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -8,
            bottom: -8,
            width: 2,
            marginLeft: -1,
            background: C.neon,
            boxShadow: `0 0 10px ${C.neon}`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${pct}%`,
            width: 26,
            height: 26,
            marginTop: -13,
            marginLeft: -13,
            borderRadius: "50%",
            background: C.white,
            boxShadow: `0 0 18px ${moved ? C.qwen : C.neon}, 0 3px 10px rgba(0,0,0,0.6)`,
          }}
        />
      </div>
      <div
        style={{
          marginTop: 16,
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: moved ? C.qwen : C.gray,
        }}
      >
        {label}
      </div>
    </div>
  );
};
