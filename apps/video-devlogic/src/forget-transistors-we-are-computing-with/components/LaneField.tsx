import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * A fixed area with a given number of lanes running through it.
 *
 * The point of the road metaphor in act 4 is that the *outline does not
 * change* — same die, same footprint, twenty times the traffic. That only
 * reads if both sides are drawn as the identical rectangle, so the frame is
 * part of the component and the lane count is the only thing that varies.
 * Video-specific: nothing else in the channel needs "capacity inside a fixed
 * boundary" as a picture.
 */
export const LaneField: React.FC<{
  lanes: number;
  title: string;
  sub?: string;
  /** Per-lane colours, cycled. Falls back to `accent`. */
  colors?: readonly string[];
  accent?: string;
  width?: number;
  height?: number;
  delay?: number;
  stagger?: number;
  speed?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  title,
  sub,
  colors,
  accent = C.neon,
  width = 620,
  height = 420,
  delay = 0,
  stagger = 2,
  speed = 0.35,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const box = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const t = frame / fps;
  const inner = height - 92;
  const pitch = inner / (lanes + 1);

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect
          x={2}
          y={2}
          width={width - 4}
          height={inner}
          rx={16}
          fill={`${C.panel}44`}
          stroke={`${C.gray}55`}
          strokeWidth={1.5}
          strokeDasharray="8 6"
          opacity={box}
        />
        {Array.from({ length: lanes }, (_, i) => {
          const d = delay + 16 + i * stagger;
          const p = interpolate(frame, [d, d + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (p <= 0) return null;
          const y = 2 + pitch * (i + 1);
          const color = colors ? colors[i % colors.length] : accent;
          const dash = ((t * speed + i * 0.13) % 1) * 64;
          return (
            <g key={i} opacity={p}>
              <line
                x1={16}
                y1={y}
                x2={width - 16}
                y2={y}
                stroke={color}
                strokeWidth={lanes > 6 ? 3 : 6}
                strokeLinecap="round"
                opacity={0.28}
              />
              <line
                x1={16}
                y1={y}
                x2={width - 16}
                y2={y}
                stroke={color}
                strokeWidth={lanes > 6 ? 3 : 6}
                strokeLinecap="round"
                strokeDasharray="26 38"
                strokeDashoffset={-dash}
                style={{ filter: `drop-shadow(0 0 6px ${color}aa)` }}
              />
            </g>
          );
        })}
        <text
          x={0}
          y={height - 34}
          fill={C.white}
          opacity={box}
          style={{ fontFamily: F.bold, fontSize: 34 }}
        >
          {title}
        </text>
        {sub ? (
          <text
            x={0}
            y={height - 4}
            fill={C.gray}
            opacity={box}
            style={{ fontFamily: F.regular, fontSize: 24 }}
          >
            {sub}
          </text>
        ) : null}
      </svg>
    </div>
  );
};
