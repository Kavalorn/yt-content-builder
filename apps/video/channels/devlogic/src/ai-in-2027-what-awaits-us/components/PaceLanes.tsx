import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

export type Lane = {
  label: string;
  /** Distance covered per unit of the shared clock. 1 = the human lane. */
  rate: number;
  accent?: string;
  /** Short caption under the lane. */
  note?: string;
};

/**
 * Three lanes on one clock: the speed of human work, the speed of compute, and
 * the speed institutions are calibrated for.
 *
 * This is the thesis of the whole film, so it gets the plainest possible
 * picture: same start line, same elapsed time, markers that end up in
 * different places. A bar chart of "progress per year" would state the same
 * ratio and lose the thing that matters — that the lanes are running *now*,
 * side by side, and the third one cannot be sped up by noticing.
 *
 * A marker that reaches the end pins there with an arrow rather than
 * disappearing: it left the frame, it did not stop.
 */
export const PaceLanes: React.FC<{
  lanes: Lane[];
  /** Frames the shared clock runs between. */
  from: number;
  to: number;
  /** Per-lane entrance frames. */
  delays?: number[];
  width?: number;
  style?: React.CSSProperties;
}> = ({ lanes, from, to, delays, width = 1380, style }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{ width, display: "flex", flexDirection: "column", gap: 34, ...style }}
    >
      {lanes.map((lane, i) => {
        const d = delays?.[i] ?? from - 20 + i * 8;
        const enter = interpolate(frame, [d, d + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const accent = lane.accent ?? C.gray;
        const travelled = Math.min(1, t * lane.rate);
        const overshot = t * lane.rate > 1;

        return (
          <div key={lane.label} style={{ opacity: enter }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  fontFamily: F.regular,
                  fontSize: 27,
                  letterSpacing: 2,
                  color: C.white,
                }}
              >
                {lane.label}
              </span>
              {lane.note ? (
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: 21,
                    letterSpacing: 2,
                    color: accent,
                  }}
                >
                  {lane.note}
                </span>
              ) : null}
            </div>

            <div
              style={{
                position: "relative",
                height: 26,
                borderRadius: 4,
                background: "rgba(160,170,178,0.07)",
                borderLeft: `2px solid ${C.gray}66`,
                borderRight: `2px solid ${C.gray}66`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: `${travelled * 100}%`,
                  background: `linear-gradient(90deg, ${accent}00, ${accent}55)`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: -7,
                  bottom: -7,
                  left: `${travelled * 100}%`,
                  width: 4,
                  marginLeft: -2,
                  background: accent,
                  boxShadow: `0 0 16px ${accent}`,
                }}
              />
              {overshot ? (
                <div
                  style={{
                    position: "absolute",
                    left: "100%",
                    top: "50%",
                    translate: "12px -50%",
                    fontFamily: F.bold,
                    fontSize: 30,
                    color: accent,
                  }}
                >
                  ▶
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};
