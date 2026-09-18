import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Icon } from "../../shared/Icons";
import { MatrixFactor } from "../../shared/MatrixFactor";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const ExtremeConstraints: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Icon name="alert" size={56} color={C.qwen} />
      <Reveal delay={r(646.44)}>
        <Title size={48} align="center">
          When memory constraints hit the absolute extreme
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const SeventyBModel: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <MemoryStack
        delay={r(655.5)}
        capacity={12}
        capacityLabel="severe VRAM deficit"
        scaleMax={140}
        width={1420}
        segments={[{ label: "70B model", gb: 140, accent: C.danger }]}
      />
      <div style={{ height: 60 }} />
      <Reveal delay={r(661.7)}>
        <Kicker>For these edge cases</Kicker>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={r(661.7)}>
        <Title size={72} align="left" accent={C.neon}>
          VeRA
        </Title>
      </Reveal>
      <Reveal delay={r(663.5)}>
        <Sub size={28} align="left">
          Vector-based Random Matrix Adaptation
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The mechanism: one frozen pair, shared across every layer, instead of a
 * fresh pair per layer. */
export const SharedFrozenPair: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(668.42)}>
        <Title size={46} align="left">
          Parameter reduction taken to the absolute limit
        </Title>
      </Reveal>
      <div style={{ height: 60 }} />
      <MatrixFactor
        delay={r(674)}
        big={{ rows: 8, cols: 8, label: "layer 1…N", frozen: true }}
        factors={[
          { rows: 8, cols: 2, label: "shared frozen A", accent: C.gray, frozen: true },
          { rows: 2, cols: 8, label: "shared frozen B", accent: C.gray, frozen: true },
        ]}
        cell={24}
      />
      <div style={{ height: 30 }} />
      <Reveal delay={r(679)}>
        <Sub size={28} align="left">
          One single pair, reused across every layer of the network.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const ScalingVectors: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={r(683.08)}>
        <Title size={46} align="center">
          Only <Highlight delay={r(685)}>tiny scaling vectors</Highlight> per layer are trained
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const TwoMillionParams: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <StatCard
        value="< 2M"
        label="trainable parameters, regardless of model size"
        accent={C.neon}
        delay={r(689.2)}
        size={100}
      />
    </AbsoluteFill>
  );
};

export const VeRATradeoff: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <BarCompare
        delay={r(697.5)}
        width={1300}
        items={[
          { label: "standard LoRA", value: 100, display: "baseline", accent: C.gray },
          { label: "VeRA", value: 94, display: "−4 to −6%", accent: C.qwen },
        ]}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={r(704)}>
        <Sub size={30} align="left">
          Proof-of-concept on giant models, where standard fine-tuning instantly crashes.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
