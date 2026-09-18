import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * A bare exponential trend with no numbers on either axis — the shape of a
 * cost, not a measurement of one.
 *
 * `LineChart` would put ticks and end labels on this, which would be a lie:
 * the film never sources a curve for compute, bandwidth or energy, it only
 * claims the direction. Drawn with the same geometry in both directions so
 * Act 6 can replay Act 1's three cards with the curves running the other way,
 * and the callback reads without a caption.
 */
export const CostCurve: React.FC<{
  direction?: "up" | "down";
  color?: string;
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
}> = ({
  direction = "up",
  color = C.danger,
  width = 210,
  height = 86,
  delay = 0,
  drawDuration = 26,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + drawDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const pad = 6;
  const w = width - pad * 2;
  const h = height - pad * 2;
  const samples = 40;
  const shown = Math.max(2, Math.round(samples * p));

  // e^(3.2t) normalised to 0…1. The falling case is the same curve read
  // backwards, so a decay is steep first and flat later, as a decay is.
  const exp = (t: number) => (Math.exp(3.2 * t) - 1) / (Math.exp(3.2) - 1);

  const pts = Array.from({ length: shown }, (_, i) => {
    const t = i / (samples - 1);
    const v = direction === "up" ? exp(t) : exp(1 - t);
    return `${pad + t * w},${pad + (1 - v) * h}`;
  }).join(" ");

  return (
    <svg width={width} height={height} style={{ opacity: p > 0 ? 1 : 0 }}>
      <line
        x1={pad}
        y1={height - pad}
        x2={width - pad}
        y2={height - pad}
        stroke={`${C.gray}33`}
        strokeWidth={1}
      />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ filter: `drop-shadow(0 0 8px ${color}88)` }}
      />
    </svg>
  );
};

/** Label + curve + caption, the unit Act 1 and Act 6 both lay out in threes. */
export const CostTile: React.FC<{
  title: string;
  unit: string;
  direction?: "up" | "down";
  color?: string;
  icon?: React.ReactNode;
  delay?: number;
}> = ({ title, unit, direction = "up", color = C.danger, icon, delay = 0 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width: 400,
        padding: 34,
        borderRadius: 20,
        background: "rgba(42,50,58,0.42)",
        border: `1px solid ${color}44`,
        display: "flex",
        flexDirection: "column",
        gap: 18,
        opacity: p,
        translate: `0px ${(1 - p) * 22}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {icon}
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
          {title}
        </span>
      </div>
      <CostCurve
        direction={direction}
        color={color}
        delay={delay + 8}
        width={330}
        height={92}
      />
      <span style={{ fontFamily: F.mono, fontSize: 21, color: C.gray }}>
        {unit}
      </span>
    </div>
  );
};
