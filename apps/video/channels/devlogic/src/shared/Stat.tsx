import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

/** Number that counts up into place. */
export const CountUp: React.FC<{
  to: number;
  from?: number;
  delay?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** thousands separators — needed for anything above 9,999 */
  group?: boolean;
}> = ({
  to,
  from = 0,
  delay = 0,
  duration = 26,
  decimals = 0,
  prefix = "",
  suffix = "",
  group = false,
}) => {
  const frame = useCurrentFrame();
  const value = interpolate(frame, [delay, delay + duration], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <>
      {prefix}
      {group
        ? value.toLocaleString("en-US", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : value.toFixed(decimals)}
      {suffix}
    </>
  );
};

/** Big hero figure with a caption underneath. */
export const StatCard: React.FC<{
  value: React.ReactNode;
  label: string;
  accent?: string;
  delay?: number;
  size?: number;
  align?: React.CSSProperties["alignItems"];
}> = ({
  value,
  label,
  accent = C.neon,
  delay = 0,
  size = 92,
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align,
        gap: 8,
        opacity: p,
        translate: `0px ${(1 - p) * 20}px`,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: size,
          lineHeight: 1,
          color: accent,
          textShadow: textGlow(accent, 1.3),
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontFamily: F.regular,
          fontSize: 21,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        {label}
      </div>
    </div>
  );
};
