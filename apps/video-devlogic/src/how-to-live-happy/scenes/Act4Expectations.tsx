import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C, EASE, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const LowerExpectations: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const enter = useEnter(frame - r(start));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <div
        style={{
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0], { easing: EASE, extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
        }}
      >
        <Title delay={0} style={{ maxWidth: 1200 }}>
          <Highlight>Lower</Highlight> your expectations
        </Title>
        <div style={{ height: 40 }} />
        <Sub delay={0} style={{ maxWidth: 1200, color: C.gray }}>
          You can't be happy if you're always disappointed. The key is expectation management.
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

export const BecomesSmallWin: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const enter = useEnter(frame - r(start));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <div
        style={{
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0], { easing: EASE, extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
        }}
      >
        <Title delay={0} style={{ maxWidth: 1200 }}>
          When you expect less, everything becomes a <Highlight>small win</Highlight>
        </Title>
      </div>
    </AbsoluteFill>
  );
};
