import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * The corner tag that marks everything between act 2 and act 7 as the
 * document's scenario rather than a prediction the film is making.
 *
 * It is not decoration. Acts 2–7 are full of dated, specific numbers, and
 * without a permanent marker the frame reads as reporting. The tag carries the
 * in-scenario date as well, which does the second job of the strip: the viewer
 * always knows which month of the calendar they are standing in.
 */
export const ScenarioTag: React.FC<{
  /** In-scenario date, e.g. "Feb 2027". */
  when: string;
  accent?: string;
  delay?: number;
}> = ({ when, accent = C.gray, delay = 4 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 46,
        right: 56,
        display: "flex",
        alignItems: "center",
        gap: 12,
        opacity: p * 0.9,
      }}
    >
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 17,
          letterSpacing: 4,
          color: C.gray,
          opacity: 0.8,
        }}
      >
        SCENARIO
      </span>
      <span style={{ width: 1, height: 18, background: `${C.gray}55` }} />
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 17,
          letterSpacing: 4,
          color: accent,
        }}
      >
        {when.toUpperCase()}
      </span>
    </div>
  );
};
