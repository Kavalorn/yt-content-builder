import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { CodeBlock } from "../../shared/CodeBlock";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Where Unsloth sits: a rewrite layer under the familiar stack. */
export const TitleStack: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>The execution layer</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={46} align="left">
      Hardware efficiency needs a <Highlight delay={off(2)}>software</Highlight> layer
    </Title>
    <div style={{ height: 56 }} />
    <FlowChain
      delay={off(4.9)}
      stagger={10}
      accent={C.neon}
      nodeWidth={280}
      nodes={[
        { label: "PyTorch" },
        { label: "HF Transformers" },
        { label: "Unsloth", sub: "custom kernels" },
      ]}
    />
  </AbsoluteFill>
);

/** The rewrite itself: backprop, loss, and attention in hand-written Triton. */
export const TritonKernels: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <CodeBlock
      delay={off(0.3)}
      markAt={off(6)}
      title="triton kernels"
      lines={[
        { text: "def backward_pass(ctx, grad):", indent: 0 },
        { text: "generic_autograd_graph(ctx, grad)", indent: 1, mark: "bad", note: "python overhead" },
        { text: "unsloth_triton_kernel(ctx, grad)", indent: 1, mark: "good", note: "hand-written" },
      ]}
    />
    <div style={{ height: 40 }} />
    <Reveal delay={off(13.8)}>
      <Sub size={30} color={C.gray}>
        Cross-entropy loss and attention, rewritten the same way.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The measured payoff: multi-hour runs collapse into minutes. */
export const SpeedGains: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <Kicker delay={off(0.2)}>vs. standard FlashAttention</Kicker>
    <div style={{ height: 40 }} />
    <StatCard value="2–5×" label="faster training execution" accent={C.neon} delay={off(2.7)} />
  </AbsoluteFill>
);

/** VRAM drops too, and none of it comes from approximating the math. */
export const VramDrop: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <BarCompare
      delay={off(0.2)}
      max={100}
      items={[{ label: "Active VRAM reduction", value: 55, display: "30–80%", accent: C.neon }]}
    />
    <div style={{ height: 60 }} />
    <BulletList
      delay={off(7)}
      stagger={10}
      size={32}
      items={[
        { text: "Zero mathematical approximations", icon: <Icon name="check" size={26} color={C.neon} /> },
        { text: "No quality degradation", icon: <Icon name="check" size={26} color={C.neon} /> },
      ]}
    />
  </AbsoluteFill>
);

/** The concrete number this act leaves behind. */
export const ExactPrecision: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <StatCard
      value="5 GB"
      label="to train Llama 3 8B, without sacrificing accuracy"
      accent={C.neon}
      delay={off(2.7)}
    />
  </AbsoluteFill>
);
