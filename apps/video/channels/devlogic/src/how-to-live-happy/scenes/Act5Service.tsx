import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C, EASE, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const HelpSomeone: SceneComponent = ({ start }) => {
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
          <Highlight>Help</Highlight> someone. Seriously.
        </Title>
        <div style={{ height: 40 }} />
        <Sub delay={0} style={{ maxWidth: 1200, color: C.gray }}>
          Purpose comes from service. The happiest people aren't the richest—they're the ones
          who matter to someone else.
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

export const HappiestPeople: SceneComponent = ({ start }) => {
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
          The happiest people <Highlight>matter</Highlight> to someone else
        </Title>
      </div>
    </AbsoluteFill>
  );
};
