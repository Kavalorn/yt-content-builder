import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChipRow } from "../../shared/Chip";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const ResultsMassive: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={r(223.93)}>
        <Title size={64} align="center">
          The results are <Highlight delay={r(225.5)}>massive</Highlight>
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const GapCutInHalf: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(228.19)}>
        <Sub size={32} align="left">
          By imitating full fine-tuning's gradient flow —
        </Sub>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        delay={r(230.5)}
        width={1300}
        items={[
          { label: "standard LoRA", value: 96, display: "−3 to −5%", accent: C.gray },
          { label: "DoRA", value: 98, display: "half the gap", accent: C.neon },
          { label: "full fine-tuning", value: 100, display: "baseline", accent: C.teal },
        ]}
      />
    </AbsoluteFill>
  );
};

export const ReasoningBenchmarks: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(236.81)}>
        <Title size={46} align="left">
          Commonsense reasoning benchmarks
        </Title>
      </Reveal>
      <div style={{ height: 40 }} />
      <ChipRow
        delay={r(239)}
        items={["HellaSwag +1 to +3%", "WinoGrande +1 to +3%"]}
        accent={C.neon}
        size={30}
      />
      <div style={{ height: 56 }} />
      <Reveal delay={r(245.31)}>
        <Sub size={32} align="left">
          Strongest on strict logical reasoning and complex math.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const VectorNormOverhead: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(252.03)}>
        <Title size={46} align="left">
          Barely any increase in trainable parameters
        </Title>
      </Reveal>
      <div style={{ height: 56 }} />
      <Reveal delay={r(256.47)}>
        <Sub size={32} align="left">
          The magnitude vector is tiny — but computing vector norms every forward pass isn't free.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const TenPercentVram: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <BarCompare
        delay={r(264.13)}
        width={1200}
        items={[
          { label: "standard LoRA · VRAM", value: 100, display: "baseline", accent: C.gray },
          { label: "DoRA · VRAM", value: 108, display: "+5 to +10%", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

export const DoRAVerdict: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Reveal delay={r(269.69)}>
        <Sub size={30}>Fully merges back into the base model after training.</Sub>
      </Reveal>
      <StatCard
        value="Max accuracy"
        label="zero extra inference latency"
        accent={C.neon}
        delay={r(277)}
        size={66}
      />
    </AbsoluteFill>
  );
};
