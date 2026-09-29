import { AbsoluteFill } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { FlowChain } from "../../shared/FlowChain";
import { ChipRow } from "../../shared/Chip";
import { BarCompare } from "../../shared/BarCompare";
import { Panel } from "../../shared/Panel";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The benchmark methodology, named plainly. */
export const BenchmarkSetup: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={52} align="left">
        How does Jalapeño stack up against the reigning champion?
      </Title>
      <div style={{ height: 70 }} />
      <FlowChain
        delay={at(4.75)}
        stagger={18}
        nodes={[
          { label: "OpenAI", sub: "the chip" },
          { label: "SemiAnalysis", sub: "the testers" },
          { label: "Inference X", sub: "public benchmark" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The competitors, named plainly: three heavy models, two Nvidia rack systems. */
export const ThreeModels: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Not small, easy models</Kicker>
      </Reveal>
      <div style={{ height: 34 }} />
      <ChipRow
        delay={at(3.27)}
        stagger={10}
        accent={C.neon}
        size={26}
        justify="flex-start"
        items={["GPT-OSS 120B", "DeepSeek R1 670B", "Kimi K2.5 1T"]}
      />
      <div style={{ height: 46 }} />
      <Reveal delay={at(14.5)}>
        <Sub size={32} color={C.white} align="left">
          Tested against Nvidia's GB200 and flagship GB300 rack systems.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** A pure beat, letting the headline word breathe before the numbers land. */
export const StaggeringResults: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(0)} size={80} align="center">
        The results were{" "}
        <Highlight delay={at(1.3)} accent={C.neon}>
          staggering.
        </Highlight>
      </Title>
    </AbsoluteFill>
  );
};

/** The headline efficiency number. */
export const WorkPerWatt: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Peak work per watt</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        max={1.9}
        delays={[at(3.53), at(3.53) + 18]}
        items={[
          { label: "Nvidia GB200 / GB300", value: 1, display: "baseline", accent: C.gray },
          { label: "Jalapeño", value: 1.9, display: "1.5–1.9×", accent: C.neon },
        ]}
      />
      <div style={{ height: 56 }} />
      <Reveal delay={at(12.86)}>
        <Sub size={30} color={C.white} align="left">
          For every unit of electricity, nearly double the AI output.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The DeepSeek R1 specific numbers. */
export const DeepSeekNumbers: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>DeepSeek R1 · 670B</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        max={19000}
        delays={[at(2.5), at(2.5) + 18]}
        items={[
          { label: "Nvidia", value: 11700, display: "11,700 tok/s/kW", accent: C.gray },
          { label: "Jalapeño", value: 19000, display: "19,000+ tok/s/kW", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The generational-leap close, in SemiAnalysis's own words. */
export const GenerationalLeap: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Panel delay={at(0)} accent={C.neon} active width={1360} padding={56}>
        <div style={{ fontFamily: F.regular, fontSize: 32, lineHeight: 1.45, color: C.white }}>
          "Jalapeño beat every Nvidia, AMD, and Google chip we have been able
          to test so far on these workloads."
        </div>
        <div style={{ height: 20 }} />
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: C.neon,
          }}
        >
          — SemiAnalysis, tested directly in OpenAI's labs
        </div>
      </Panel>
      <div style={{ height: 46 }} />
      <Reveal delay={at(20)}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 40,
            color: C.white,
            textShadow: textGlow(C.neon, 0.7),
          }}
        >
          Not a slight edge. A generational leap.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
