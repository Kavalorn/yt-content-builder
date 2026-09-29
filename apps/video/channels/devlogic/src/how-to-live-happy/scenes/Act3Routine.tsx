import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C, EASE, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const TinyRoutine: SceneComponent = ({ start }) => {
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
          Build a <Highlight>tiny routine</Highlight>
        </Title>
        <div style={{ height: 40 }} />
        <Sub delay={0} style={{ maxWidth: 1200, color: C.gray }}>
          Not a complete overhaul. Just fifteen minutes a day. Small, repeated actions matter
          more than motivation ever will.
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

export const ThreeActions: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const enter = useEnter(frame - r(start));

  const items = ["Write 3 things grateful for", "Walk", "Call someone you care about"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <div
        style={{
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0], { easing: EASE, extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
        }}
      >
        <Title delay={0} style={{ maxWidth: 1200 }}>
          Your 15-minute routine
        </Title>
        <div style={{ height: 60 }} />
        <ChipRow items={items} delay={r(36.68)} stagger={30} accent={C.neon} />
      </div>
    </AbsoluteFill>
  );
};

export const SmallWins: SceneComponent = ({ start }) => {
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
          Small, repeated actions matter more than <Highlight>motivation</Highlight>
        </Title>
      </div>
    </AbsoluteFill>
  );
};
