import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { SplitCompare } from "../../shared/SplitCompare";
import { BarCompare } from "../../shared/BarCompare";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The human cost of latency: watching the response crawl in. */
export const UXWaiting: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={48} align="left">
        Efficiency is great for the bank account. What about you?
      </Title>
      <div style={{ height: 60 }} />
      <Reveal delay={at(11.66)}>
        <div style={{ display: "flex", gap: 60, alignItems: "flex-end" }}>
          <StatCard value="10s" label="a simple prompt" accent={C.gray} delay={at(11.66)} size={70} />
          <StatCard value="20s" label="a complex one" accent={C.qwen} delay={at(11.66) + 8} size={70} />
          <StatCard value="50s" label="advanced reasoning" accent={C.danger} delay={at(11.66) + 16} size={70} />
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The classic engineering trade-off Jalapeño is about to break. */
export const LatencyTradeoff: SceneComponent = ({ start }) => {
  const at = rel(start);
  const box = (title: string, sub: string, accent: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 420 }}>
      <div style={{ fontFamily: F.bold, fontSize: 34, color: accent, textAlign: "center" }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Historically, a painful trade-off</Kicker>
      </Reveal>
      <div style={{ height: 60 }} />
      <SplitCompare
        delay={at(4.14)}
        centerGlyph="or"
        left={box("High throughput", "processes huge batches — but each task takes longer", C.neon)}
        right={box("Low latency", "fast for one user — chokes once many join", C.qwen)}
      />
    </AbsoluteFill>
  );
};

/** The rule-break, stated flat. */
export const BreaksTheRule: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(0)} size={72} align="center">
        Jalapeño <Highlight delay={at(1.2)} accent={C.danger}>breaks</Highlight> this rule.
      </Title>
    </AbsoluteFill>
  );
};

/** The headline latency numbers. */
export const LatencyNumbers: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>End-to-end latency</Kicker>
      </Reveal>
      <div style={{ height: 46 }} />
      <BarCompare
        max={3.6}
        delays={[at(2.36), at(2.36) + 18]}
        items={[
          { label: "Nvidia systems", value: 1, display: "baseline", accent: C.gray },
          { label: "Jalapeño", value: 3.6, display: "1.7×–3.6× lower", accent: C.neon },
        ]}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={at(10.36)}>
        <Sub size={30} color={C.white} align="left">
          Responses arrive up to three and a half times faster.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The single most dramatic case: Kimi's trillion-parameter test. */
export const KimiTest: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0} accent={C.qwen}>
          Kimi K2.5 · 1 trillion parameters
        </Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <StatCard value="3.4×" label="lower latency than GB300" accent={C.neon} delay={at(0.36)} size={120} />
    </AbsoluteFill>
  );
};

/** The payoff for agents, and the closing metaphor. */
export const MarathonSprinter: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Icon name="repeat" size={44} color={C.neon} />
        <Sub size={32} color={C.white} align="left">
          For an agent chaining ten reasoning steps — 3× faster is the
          difference between seamless and unusable.
        </Sub>
      </Reveal>
      <div style={{ height: 60 }} />
      <Reveal delay={at(15.67)}>
        <Title delay={0} size={50} align="left">
          Higher throughput. Lower latency.{" "}
          <Highlight delay={at(17)} accent={C.neon}>Both, at once.</Highlight>
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};
