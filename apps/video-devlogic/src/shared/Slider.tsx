import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F } from "./theme";

/** Parameter slider that animates from one value to another —
 * used for Chatterbox's exaggeration / CFG weight controls. */
export const Slider: React.FC<{
  label: string;
  fromValue: number;
  toValue: number;
  min?: number;
  max?: number;
  delay?: number;
  moveAt?: number;
  moveDuration?: number;
  accent?: string;
  fromLabel?: string;
  toLabel?: string;
  decimals?: number;
  width?: number;
}> = ({
  label,
  fromValue,
  toValue,
  min = 0,
  max = 1,
  delay = 0,
  moveAt = 30,
  moveDuration = 40,
  accent = C.neon,
  fromLabel,
  toLabel,
  decimals = 2,
  width = 560,
}) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const value = interpolate(
    frame,
    [moveAt, moveAt + moveDuration],
    [fromValue, toValue],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE_IO,
    },
  );
  const pct = ((value - min) / (max - min)) * 100;
  const moved = frame > moveAt + moveDuration * 0.5;

  return (
    <div
      style={{
        width,
        opacity: appear,
        translate: `0px ${(1 - appear) * 18}px`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 16,
        }}
      >
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 2,
            color: C.gray,
            textTransform: "uppercase",
          }}
        >
          {label}
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: accent }}>
          {value.toFixed(decimals)}
        </div>
      </div>

      <div
        style={{
          position: "relative",
          height: 10,
          borderRadius: 999,
          background: `${C.panel}`,
          border: `1px solid ${accent}22`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            width: `${pct}%`,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${accent}55, ${accent})`,
            boxShadow: `0 0 20px ${accent}66`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${pct}%`,
            width: 30,
            height: 30,
            marginTop: -15,
            marginLeft: -15,
            borderRadius: "50%",
            background: C.white,
            boxShadow: `0 0 22px ${accent}, 0 4px 12px rgba(0,0,0,0.6)`,
          }}
        />
      </div>

      {fromLabel || toLabel ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 14,
            fontFamily: F.regular,
            fontSize: 22,
          }}
        >
          <span style={{ color: moved ? C.gray : C.white }}>{fromLabel}</span>
          <span style={{ color: moved ? accent : C.gray }}>{toLabel}</span>
        </div>
      ) : null}
    </div>
  );
};
