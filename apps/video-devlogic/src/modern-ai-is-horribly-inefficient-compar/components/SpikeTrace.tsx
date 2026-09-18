import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

/**
 * One cell's membrane potential: inputs stack up, nothing leaves the cell, and
 * the instant the sum crosses the threshold a single pulse is emitted and the
 * charge drops back to rest. The flat stretches are the point — that is where
 * the power bill is not being paid.
 */
export const SpikeTrace: React.FC<{
  /** Fire times, as positions 0…1 across the width. */
  spikes?: number[];
  width?: number;
  height?: number;
  accent?: string;
  thresholdLabel?: string;
  restLabel?: string;
  outputLabel?: string;
  delay?: number;
  drawOver?: number;
  style?: React.CSSProperties;
}> = ({
  spikes = [0.22, 0.46, 0.79],
  width = 1120,
  height = 320,
  accent = C.neon,
  thresholdLabel,
  restLabel,
  outputLabel,
  delay = 0,
  drawOver = 90,
  style,
}) => {
  const frame = useCurrentFrame();
  const padL = 26;
  const plotW = width - padL - 20;
  const plotH = height - 96;
  const thrY = 34;
  const restY = plotH - 18;

  const p = interpolate(frame, [delay, delay + drawOver], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // One path per inter-spike interval, so the reset never draws a riser.
  const paths: string[] = [];
  const bounds = [0, ...spikes, 1];
  for (let i = 0; i < bounds.length - 1; i += 1) {
    const a = bounds[i];
    const b = bounds[i + 1];
    if (b <= 0 || a >= p) continue;
    const end = Math.min(b, p);
    const pts: string[] = [];
    const steps = 7;
    for (let s = 0; s <= 60; s += 1) {
      const x = a + ((end - a) * s) / 60;
      const u = (x - a) / Math.max(0.0001, b - a);
      const stair = (Math.floor(u * steps) + (u * steps - Math.floor(u * steps)) * 0.3) / steps;
      const y = restY - (restY - thrY) * (b === 1 ? stair * 0.55 : stair);
      pts.push(`${padL + x * plotW},${y}`);
    }
    paths.push(`M${pts.join(" L")}`);
  }

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
        {/* threshold */}
        <line
          x1={padL}
          y1={thrY}
          x2={padL + plotW}
          y2={thrY}
          stroke={`${C.qwen}aa`}
          strokeWidth={2}
          strokeDasharray="10 8"
        />
        {/* rest */}
        <line
          x1={padL}
          y1={restY}
          x2={padL + plotW}
          y2={restY}
          stroke={`${C.gray}55`}
          strokeWidth={1.5}
        />
        {paths.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={accent}
            strokeWidth={3}
            strokeLinejoin="round"
            style={{ filter: `drop-shadow(0 0 8px ${accent}88)` }}
          />
        ))}

        {/* the emitted pulses, on their own rail */}
        <line
          x1={padL}
          y1={plotH + 54}
          x2={padL + plotW}
          y2={plotH + 54}
          stroke={`${C.gray}44`}
          strokeWidth={1.5}
        />
        {spikes.map((s, i) =>
          s <= p ? (
            <g key={i}>
              <line
                x1={padL + s * plotW}
                y1={thrY}
                x2={padL + s * plotW}
                y2={plotH + 54}
                stroke={`${accent}44`}
                strokeWidth={1.5}
                strokeDasharray="4 6"
              />
              <line
                x1={padL + s * plotW}
                y1={plotH + 54}
                x2={padL + s * plotW}
                y2={plotH + 8}
                stroke={accent}
                strokeWidth={4}
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 12px ${accent})` }}
              />
            </g>
          ) : null,
        )}
      </svg>

      <div style={{ position: "relative", height: 0 }}>
        {thresholdLabel ? (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: -height + thrY - 34,
              fontFamily: F.mono,
              fontSize: 21,
              color: C.qwen,
              opacity: p > 0 ? 1 : 0,
            }}
          >
            {thresholdLabel}
          </div>
        ) : null}
        {restLabel ? (
          <div
            style={{
              position: "absolute",
              left: padL,
              top: -height + restY + 8,
              fontFamily: F.regular,
              fontSize: 20,
              color: C.gray,
            }}
          >
            {restLabel}
          </div>
        ) : null}
        {outputLabel ? (
          <div
            style={{
              position: "absolute",
              left: padL,
              top: -22,
              fontFamily: F.regular,
              fontSize: 21,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: accent,
              textShadow: textGlow(accent, 0.6),
            }}
          >
            {outputLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
};
