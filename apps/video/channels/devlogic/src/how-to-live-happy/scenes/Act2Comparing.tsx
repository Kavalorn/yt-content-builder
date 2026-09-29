import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C, EASE, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const StopComparing: SceneComponent = ({ start }) => {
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
          Stop comparing your insides to everyone's <Highlight>outsides</Highlight>
        </Title>
        <div style={{ height: 40 }} />
        <Sub delay={0} style={{ maxWidth: 1200, color: C.gray }}>
          Social media is a highlight reel. You're seeing a curated version of everyone's life,
          not their actual struggle.
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

export const NotSeeing: SceneComponent = ({ start }) => {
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
        <Title delay={0} style={{ maxWidth: 1200, color: C.danger }}>
          You're not seeing anyone's real struggle
        </Title>
      </div>
    </AbsoluteFill>
  );
};
