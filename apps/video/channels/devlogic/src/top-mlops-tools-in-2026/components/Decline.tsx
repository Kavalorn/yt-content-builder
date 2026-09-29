import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

const POINTS = [0.9, 0.88, 0.9, 0.86, 0.84, 0.85, 0.79, 0.76, 0.74, 0.7, 0.66, 0.6];

/**
 * A quality metric sliding, with nothing on the Y axis.
 *
 * `LineChart` in the registry plots real series, and there is no measurement
 * behind this one — the recording says "can slide downward for weeks" and
 * names no quantity, so any labelled axis would invent one. What the scene
 * needs is the *shape*, and the shape is the argument: no step, no cliff, no
 * moment where anything goes red.
 *
 * `measured` is the second half of that argument. Below 1 the line is drawn as
 * a dotted ghost, because a decline nobody is measuring is not a smaller
 * problem, it is an invisible one — and fading it in on the word "measuring"
 * is the difference between the two states, drawn.
 */
export const Decline: React.FC<{
  delay?: number;
  /** 0 = a ghost nobody is watching, 1 = a line somebody plotted. */
  measured?: number;
  width?: number;
  height?: number;
  note?: string;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  delay = 0,
  measured = 1,
  width = 720,
  height = 260,
  note = "schematic — shape, not measurement",
  accent = C.qwen,
  style,
}) => {
  const frame = useCurrentFrame();

  const draw = interpolate(frame, [delay, delay + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const shown = Math.max(2, Math.round(POINTS.length * draw));
  const pad = 18;
  const x = (i: number) => pad + (i * (width - pad * 2)) / (POINTS.length - 1);
  const y = (v: number) => height - pad - v * (height - pad * 2);
  const path = POINTS.slice(0, shown)
    .map((v, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
    .join(" ");

  const color = measured > 0.5 ? accent : C.gray;

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} style={{ display: "block" }}>
        <rect
          x={0.5}
          y={0.5}
          width={width - 1}
          height={height - 1}
          rx={14}
          fill={`${C.panel}44`}
          stroke={`${C.gray}22`}
        />
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={measured > 0.5 ? 3 : 2}
          strokeDasharray={measured > 0.5 ? undefined : "6 10"}
          strokeLinecap="round"
          opacity={0.3 + measured * 0.7}
          style={{ filter: measured > 0.5 ? `drop-shadow(0 0 10px ${color}88)` : "none" }}
        />
      </svg>
      {note ? (
        <div
          style={{
            marginTop: 10,
            fontFamily: F.mono,
            fontSize: 17,
            letterSpacing: 1,
            color: `${C.gray}99`,
            opacity: draw,
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
