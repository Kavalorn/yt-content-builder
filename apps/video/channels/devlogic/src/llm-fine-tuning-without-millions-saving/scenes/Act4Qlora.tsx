import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const INNOVATIONS = [
  { label: "NormalFloat4", sub: "the data type" },
  { label: "Double Quantization", sub: "quantize the constants" },
  { label: "Paged Optimizers", sub: "GPU ⇄ CPU paging" },
];

/** QLoRA's headline claim: it breaks the memory barrier, not just the count. */
export const TitleBrokeBarrier: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>Beyond LoRA</Kicker>
    <div style={{ height: 24 }} />
    <Title delay={off(0.8)} size={54} align="left">
      QLoRA breaks the memory <Highlight delay={off(1.9)}>barrier</Highlight>
    </Title>
    <div style={{ height: 50 }} />
    <Reveal delay={off(6.6)}>
      <Sub size={36} color={C.gray}>
        Parameter-efficient adapters, combined with deep memory optimizations —
        massive models on accessible hardware.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The three innovations, introduced as a set — the rail the next two scenes reuse. */
export const ThreeInnovationsNf4: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Title delay={off(0.2)} size={44} align="left">
      Three key innovations
    </Title>
    <div style={{ height: 60 }} />
    <StageRail delay={off(2.7)} stagger={8} stages={INNOVATIONS} active={0} activeAt={off(2.7)} width={1200} />
    <div style={{ height: 60 }} />
    <Reveal delay={off(4.7)}>
      <Sub size={32} color={C.gray}>
        An information-theoretically optimal 4-bit type, built around how neural
        network weights are actually distributed.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** Second innovation: quantizing the quantization constants themselves. */
export const DoubleQuant: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <StageRail delay={off(0)} stagger={8} stages={INNOVATIONS} active={1} activeAt={off(0)} width={1200} />
    <div style={{ height: 60 }} />
    <Reveal delay={off(1.6)}>
      <StatCard value="−0.37 bits" label="saved per parameter, on top of NF4" accent={C.neon} />
    </Reveal>
  </AbsoluteFill>
);

/** Third innovation: paging memory spikes between GPU and CPU to avoid OOM. */
export const PagedOptimizers: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <StageRail delay={off(0)} stagger={8} stages={INNOVATIONS} active={2} activeAt={off(0)} width={1200} />
    <div style={{ height: 60 }} />
    <FlowChain
      delay={off(1.6)}
      stagger={10}
      accent={C.neon}
      nodeWidth={280}
      nodes={[
        { label: "GPU VRAM", sub: "memory spike" },
        { label: "Paged optimizer", sub: "unified memory" },
        { label: "CPU RAM", sub: "no crash" },
      ]}
    />
  </AbsoluteFill>
);

/** The payoff: a 65B model, one 48GB card, near-zero precision loss. */
export const RealWorldImpact: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <MemoryStack
      delay={off(2.7)}
      segments={[{ label: "65B model with QLoRA", gb: 40, accent: C.neon }]}
      capacity={48}
      capacityLabel="single 48GB GPU"
      width={1200}
    />
    <div style={{ height: 40 }} />
    <Reveal delay={off(7)}>
      <Sub size={32} color={C.white} align="center">
        Virtually no loss in precision versus full 16-bit training.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** 8B model, two precisions, and the consumer cards that can now run it. */
export const ConsumerCards: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>8B model · LoRA fine-tuning</Kicker>
    <div style={{ height: 34 }} />
    <BarCompare
      delay={off(1.2)}
      stagger={12}
      max={18}
      items={[
        { label: "16-bit LoRA", value: 17, display: "15–18 GB", accent: C.gray },
        { label: "4-bit QLoRA", value: 5, display: "5 GB", accent: C.neon },
      ]}
    />
    <div style={{ height: 64 }} />
    <ChipRow
      delay={off(9.8)}
      stagger={6}
      accent={C.neon}
      items={["RTX 3060", "RTX 4060", "free-tier cloud"]}
    />
  </AbsoluteFill>
);
