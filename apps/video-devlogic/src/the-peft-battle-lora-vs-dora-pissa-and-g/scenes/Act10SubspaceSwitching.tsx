import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StepLadder } from "../../shared/StepLadder";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const SubspaceSwitchIntro: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={r(584.73)}>
        <Kicker>Staying out of a narrow subspace</Kicker>
      </Reveal>
      <Reveal delay={r(585.4)}>
        <Title size={54} align="center">
          Subspace switching
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const RecalcSVD: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(592.37)}>
        <Sub size={34} align="center">
          Every couple hundred steps, GaLore recomputes the SVD and shifts the projection.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const FullRankTrajectory: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <StepLadder
        delay={r(600)}
        stagger={16}
        accent={C.neon}
        width={1300}
        openTop
        steps={[
          { label: "subspace 1", sub: "step 0–200" },
          { label: "subspace 2", sub: "step 200–400" },
          { label: "subspace 3", sub: "step 400–600" },
          { label: "full-rank trajectory", sub: "minimal memory throughout" },
        ]}
      />
    </AbsoluteFill>
  );
};

export const IndependentDevs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Icon name="users" size={64} color={C.neon} />
      <Reveal delay={r(611.37)}>
        <Title size={48} align="center">
          A breakthrough for independent developers
        </Title>
      </Reveal>
      <Reveal delay={r(614.93)}>
        <Sub size={32} align="center">
          Continuous pre-training — even training from scratch — on consumer hardware. No multi-GPU sharding.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const SpeedTradeoff: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(623.39)}>
        <Title size={50} align="center">
          The only trade-off: <Highlight delay={r(625)} accent={C.qwen}>speed</Highlight>
        </Title>
      </Reveal>
      <Reveal delay={r(625.45)}>
        <Sub size={32} align="center">
          Projected gradients introduce noise — convergence slows down.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const MoreSteps: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Reveal delay={r(630.91)}>
        <Sub size={34} align="center">
          20 to 40% more training steps than standard LoRA.
        </Sub>
      </Reveal>
      <Reveal delay={r(638.37)}>
        <Title size={44} align="center">
          Indispensable for a deep, fundamental domain shift.
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};
