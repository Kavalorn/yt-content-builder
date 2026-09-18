import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { MatrixFactor } from "../../shared/MatrixFactor";
import { Reveal } from "../../shared/Reveal";
import { Slider } from "../../shared/Slider";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** How every LoRA run actually starts: noise in one matrix, zeros in the
 * other, so the adapter begins as a true no-op. */
export const WarmupInit: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(287.38)}>
        <Kicker accent={C.danger}>The warmup problem</Kicker>
      </Reveal>
      <div style={{ height: 26 }} />
      <Reveal delay={r(287.38)}>
        <Title size={46} align="left">
          Every LoRA run starts from nothing useful
        </Title>
      </Reveal>
      <div style={{ height: 70 }} />
      <MatrixFactor
        delay={r(292)}
        big={{ rows: 8, cols: 8, label: "W (frozen)", frozen: true }}
        factors={[
          { rows: 8, cols: 2, label: "A — random noise", accent: C.qwen },
          { rows: 2, cols: 8, label: "B — all zeros", accent: C.gray, frozen: true },
        ]}
        cell={26}
      />
    </AbsoluteFill>
  );
};

export const ZeroOutput: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Icon name="lock" size={64} color={C.neon} />
      <Reveal delay={r(305.82)}>
        <Sub size={34} align="center">
          The adapter's output is zero at step one — the model can't break before training begins.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const StartingBlind: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Reveal delay={r(312.58)}>
        <Title size={50} align="center">
          But the optimizer starts <Highlight delay={r(314.5)} accent={C.danger}>completely blind</Highlight>
        </Title>
      </Reveal>
      <Reveal delay={r(315.84)}>
        <Sub size={32} align="center">
          It must burn time and compute just searching for any useful structure.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const LrSchedules: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Reveal delay={r(325.76)}>
        <Sub size={34} align="center">
          Complex learning-rate schedules. A long warmup phase.
        </Sub>
      </Reveal>
      <Slider
        label="learning rate"
        fromValue={0}
        toValue={1}
        delay={r(327)}
        moveAt={r(329)}
        moveDuration={60}
        accent={C.qwen}
        fromLabel="cold"
        toLabel="ramped"
        width={800}
      />
    </AbsoluteFill>
  );
};

export const WastedCycles: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Icon name="clock" size={70} color={C.danger} />
      <Reveal delay={r(334.54)}>
        <Title size={44} align="center">
          Wasted GPU cycles. Slower convergence.
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};
