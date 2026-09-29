import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { ChipRow } from "../../shared/Chip";
import { Panel } from "../../shared/Panel";
import { BarCompare } from "../../shared/BarCompare";
import { FlowChain } from "../../shared/FlowChain";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** What normally takes years — set up before the nine-month number lands. */
export const NotBenchmarks: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={46} align="left">
        The most incredible part isn't the benchmarks. It's{" "}
        <Highlight delay={at(4)}>how the chip was made</Highlight>.
      </Title>
      <div style={{ height: 56 }} />
      <Reveal delay={at(12)}>
        <Sub size={30} color={C.gray} align="left">
          A new custom silicon design usually takes years of engineering,
          testing, and optimization before it's ready to manufacture —{" "}
          <span style={{ color: C.white }}>tapeout</span>.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The compressed timeline, and how they did it. */
export const NineMonths: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <StatCard value="9 months" label="design to tapeout" accent={C.neon} delay={at(0)} size={110} />
      <div style={{ height: 34 }} />
      <Reveal delay={at(5.66)}>
        <Sub size={32} color={C.white} align="center">
          How? By using their own AI to build it.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The named tools and the person who confirmed it. */
export const RichardHo: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Panel delay={at(0)} accent={C.neon} active width={1360} padding={50}>
        <div style={{ fontFamily: F.regular, fontSize: 30, lineHeight: 1.4, color: C.white }}>
          AI played a direct role in creating Jalapeño.
        </div>
        <div style={{ height: 16 }} />
        <div style={{ fontFamily: F.mono, fontSize: 21, letterSpacing: 1, color: C.neon }}>
          — Richard Ho, Head of Hardware, OpenAI
        </div>
      </Panel>
      <div style={{ height: 50 }} />
      <ChipRow
        delay={at(6.78)}
        stagger={10}
        accent={C.qwen}
        items={["Codex", "GPT-Astra"]}
      />
    </AbsoluteFill>
  );
};

/** The AI-generated code outperforming human engineers, quantified. */
export const AiAttentionBlocks: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Complex attention blocks</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        max={1.8}
        delays={[at(3.98), at(3.98) + 18]}
        items={[
          { label: "Human experts", value: 1, display: "baseline", accent: C.gray },
          { label: "AI-generated", value: 1.8, display: "1.5×–1.8× faster", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The unplanned model families, ported fast, thanks to AI agents. */
export const ThreeModelsPorted: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>3 unplanned open-source model families</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <StatCard value="2 months" label="to port them all over" accent={C.neon} delay={at(1.1)} size={100} />
    </AbsoluteFill>
  );
};

/** The feedback loop this establishes — the true scale of the shift. */
export const ParadigmShift: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={44} align="left">
        AI is now designing the hardware that will run{" "}
        <Highlight delay={at(3)}>even more powerful AI</Highlight>.
      </Title>
      <div style={{ height: 64 }} />
      <FlowChain
        delay={at(9.62)}
        stagger={18}
        nodes={[
          { label: "AI designs chips", accent: C.neon },
          { label: "Chips run AI", accent: C.neon },
        ]}
      />
      <div style={{ height: 30 }} />
      <Reveal delay={at(12)} style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name="repeat" size={30} color={C.qwen} />
        <Sub size={26} color={C.gray} align="left">
          A feedback loop that outpaces traditional semiconductor timelines.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
