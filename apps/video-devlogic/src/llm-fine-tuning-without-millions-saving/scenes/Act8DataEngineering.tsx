import { AbsoluteFill } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The discipline this act rests on: quality beats volume, always. */
export const TitleQualityOverVolume: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Data engineering</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={50} align="left">
      Data quality <Highlight delay={off(1.9)}>exponentially</Highlight> outweighs volume
    </Title>
  </AbsoluteFill>
);

/** LIMA: a tiny, curated set beats a large, unverified one. */
export const Lima: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>The LIMA study · 65B model</Kicker>
    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 70, alignItems: "center" }}>
      <StatCard value="1,000" label="meticulously curated pairs" accent={C.neon} delay={off(1.4)} />
      <div style={{ fontFamily: F.bold, fontSize: 40, color: C.gray, alignSelf: "center" }}>
        beats
      </div>
      <StatCard value="50,000" label="unverified examples" accent={C.gray} delay={off(3.2)} />
    </div>
  </AbsoluteFill>
);

/** AlpaGasus: filtering, not collecting more, is what improves the model. */
export const Alpagasus: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <FlowChain
      delay={off(0.2)}
      stagger={10}
      accent={C.neon}
      nodeWidth={280}
      nodes={[
        { label: "52,000 samples", sub: "noisy" },
        { label: "AI judge filter" },
        { label: "9,000 samples", sub: "a stronger model" },
      ]}
    />
    <div style={{ height: 56 }} />
    <Reveal delay={off(10.2)} style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <Icon name="alert" size={38} color={C.danger} />
      <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
        Low-quality data actively{" "}
        <span style={{ color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>
          degrades
        </span>{" "}
        reasoning
      </span>
    </Reveal>
  </AbsoluteFill>
);

/** Two dataset shapes: Alpaca for single-turn, ShareGPT for conversation. */
export const FormatsAlpacaShareGpt: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 90 }}>
    <Title delay={off(0.2)} size={38} align="left">
      Structuring your data is equally vital
    </Title>
    <div style={{ height: 44 }} />
    <div style={{ display: "flex", gap: 40 }}>
      <CodeBlock
        delay={off(2.8)}
        title="Alpaca · single-turn"
        width={620}
        lines={[
          { text: "instruction: \"...\"" },
          { text: "input: \"...\"" },
          { text: "output: \"...\"" },
        ]}
      />
      <CodeBlock
        delay={off(10.2)}
        title="ShareGPT · multi-turn"
        width={620}
        lines={[
          { text: "conversations: [" },
          { text: "{ from: human, value: ... }", indent: 1 },
          { text: "{ from: gpt, value: ... }", indent: 1 },
          { text: "]" },
        ]}
      />
    </div>
  </AbsoluteFill>
);

/** ChatML: production format, with explicit roles. */
export const ChatMlFormat: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <CodeBlock
      delay={off(0.2)}
      title="ChatML · production"
      lines={[
        { text: "{ role: system, content: persona }" },
        { text: "{ role: user, content: ... }" },
        { text: "{ role: assistant, content: ... }" },
      ]}
    />
    <div style={{ height: 40 }} />
    <Reveal delay={off(5.2)}>
      <Sub size={28} color={C.gray}>
        The most flexible option for setting persona constraints.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** Reasoning models need the thinking separated from the answer. */
export const ReasoningFormat: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <CodeBlock
      delay={off(0.2)}
      title="reasoning dataset"
      lines={[
        { text: "<think>", mark: "good", note: "exploration" },
        { text: "  step-by-step reasoning ...", indent: 1 },
        { text: "</think>" },
        { text: "<answer> final output </answer>", note: "kept apart" },
      ]}
    />
  </AbsoluteFill>
);
