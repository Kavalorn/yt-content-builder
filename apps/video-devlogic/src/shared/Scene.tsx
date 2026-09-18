import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { EASE_IO } from "./theme";

/**
 * Transparent scene wrapper that cross-fades against the persistent
 * background. Every scene should be wrapped in this.
 */
export const Scene: React.FC<{
  durationInFrames: number;
  children: React.ReactNode;
  fade?: number;
  style?: React.CSSProperties;
}> = ({ durationInFrames, children, fade = 9, style }) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="Scene"
      style={{
        opacity: interpolate(
          frame,
          [0, fade, durationInFrames - fade, durationInFrames],
          [0, 1, 1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE_IO,
          },
        ),
        justifyContent: "center",
        alignItems: "center",
        padding: 110,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * A timed beat inside a scene: restarts the local clock at `from` and
 * cross-fades its own content. Use for multi-step scenes.
 */
export const Beat: React.FC<{
  from: number;
  duration: number;
  fade?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ from, duration, fade = 7, children, style }) => (
  <Sequence from={from} durationInFrames={duration} layout="none" name="Beat">
    <Scene durationInFrames={duration} fade={fade} style={style}>
      {children}
    </Scene>
  </Sequence>
);

/**
 * A cross-faded phase inside a scene that keeps the scene's own clock.
 *
 * `Beat` restarts `useCurrentFrame()` at its own start, which is right when a
 * sub-block has self-contained choreography. It is exactly wrong when every
 * timing in a film is an absolute voice-over timestamp routed through
 * `rel(start)`: inside a `Beat` those numbers quietly come to mean something
 * else, and the mistake shows up as a scene that is subtly early rather than
 * as an error. `Phase` gates opacity and nothing else, so one set of
 * timestamps keeps working from the top of the scene to the bottom.
 */
export const Phase: React.FC<{
  /** Scene-local frame the phase fades in on. */
  from: number;
  /** Scene-local frame it is gone by. */
  to: number;
  fade?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ from, to, fade = 8, children, style }) => {
  const frame = useCurrentFrame();
  // A phase shorter than two fades would give `interpolate` a non-monotonic
  // input range, which throws rather than degrading.
  const f = Math.max(1, Math.min(fade, Math.floor((to - from) / 2) - 1));

  return (
    <AbsoluteFill
      name="Phase"
      style={{
        opacity: interpolate(frame, [from, from + f, to - f, to], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE_IO,
        }),
        justifyContent: "center",
        alignItems: "center",
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
