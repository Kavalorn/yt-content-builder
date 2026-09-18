import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Highlight, Title } from "../../shared/Type";
import { EASE, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const Simpler: SceneComponent = ({ start }) => {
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
          This is simpler than any <Highlight>self-help</Highlight> book
        </Title>
      </div>
    </AbsoluteFill>
  );
};

export const Subscribe: SceneComponent = ({ start }) => {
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
          If you want more ways to hack your life, <Highlight>subscribe</Highlight>
        </Title>
      </div>
    </AbsoluteFill>
  );
};
