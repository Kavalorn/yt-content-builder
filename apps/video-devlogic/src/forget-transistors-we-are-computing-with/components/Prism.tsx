import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * The film's wavelength palette, in spectral order.
 *
 * The channel palette is deliberately two-hue, and everywhere else in this
 * video it stays that way — neon is light, amber is electronics. Act 4 is the
 * one place where a colour means a *colour*: the narration talks about red and
 * blue crossing in the same tunnel, so the streams have to be visibly
 * different hues or the sentence has nothing to point at. Every scene that
 * uses these reads them from here, so a stream keeps its identity from the
 * prism through to the multiplexed waveguide.
 */
export const LAMBDAS = [
  { color: "#8B7BF7", label: "λ₁" },
  { color: "#3B82F6", label: "λ₂" },
  { color: "#15F2D6", label: "λ₃" },
  { color: "#5BE37D", label: "λ₄" },
  { color: "#FFB23F", label: "λ₅" },
  { color: "#FF6B6B", label: "λ₆" },
] as const;

/** White light going in one face of a prism and leaving the other as a fan. */
export const Prism: React.FC<{
  /** Frame the fan starts opening. */
  splitAt?: number;
  splitDuration?: number;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ splitAt = 0, splitDuration = 34, width = 1240, height = 520, delay = 0, style }) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const spread = interpolate(frame, [splitAt, splitAt + splitDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const cx = width * 0.4;
  const cy = height / 2;
  const half = 150;
  const enter = { x: cx - half * 0.52, y: cy + 6 };
  const exit = { x: cx + half * 0.52, y: cy + 6 };
  const n = LAMBDAS.length;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ opacity: appear, ...style }}
    >
      {/* white light in */}
      <line
        x1={0}
        y1={enter.y - 40}
        x2={enter.x}
        y2={enter.y}
        stroke={C.white}
        strokeWidth={6}
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 14px ${C.white}aa)` }}
      />
      <text x={10} y={enter.y - 62} fill={C.gray} style={{ fontFamily: F.regular, fontSize: 24 }}>
        one beam
      </text>

      {/* the prism */}
      <path
        d={`M ${cx} ${cy - half} L ${cx + half} ${cy + half * 0.8} L ${cx - half} ${cy + half * 0.8} Z`}
        fill={`${C.neon}0f`}
        stroke={`${C.neon}88`}
        strokeWidth={2}
      />
      <line x1={enter.x} y1={enter.y} x2={exit.x} y2={exit.y} stroke={C.white} strokeWidth={4} opacity={0.8} />

      {/* the fan */}
      {LAMBDAS.map((l, i) => {
        const offset = (i - (n - 1) / 2) * 62 * spread;
        const x2 = width - 120;
        const y2 = exit.y + offset;
        return (
          <g key={l.label}>
            <line
              x1={exit.x}
              y1={exit.y}
              x2={x2}
              y2={y2}
              stroke={l.color}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.35 + spread * 0.65}
              style={{ filter: `drop-shadow(0 0 10px ${l.color}aa)` }}
            />
            <text
              x={x2 + 18}
              y={y2 + 9}
              fill={l.color}
              opacity={spread}
              style={{ fontFamily: F.mono, fontSize: 26 }}
            >
              {l.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
