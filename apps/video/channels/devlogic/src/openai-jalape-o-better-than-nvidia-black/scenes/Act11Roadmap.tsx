import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { StepLadder } from "../../shared/StepLadder";
import { FlowChain } from "../../shared/FlowChain";
import { SplitCompare } from "../../shared/SplitCompare";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The scope of the announcement widens: this is a roadmap, not a stunt. */
export const NotOneOff: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(0)} size={50} align="center">
        Not a one-off experiment. A{" "}
        <Highlight delay={at(3.5)}>multi-generational roadmap</Highlight>.
      </Title>
    </AbsoluteFill>
  );
};

/** The Gen 1 deployment timeline, dated. */
export const Gen1Deployment: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Generation 1 — production qualification</Kicker>
      </Reveal>
      <div style={{ height: 60 }} />
      <CalendarStrip
        delay={at(5.64)}
        from={{ year: 2026, month: 7 }}
        months={18}
        marks={[
          { at: 5, label: "Small scale", sub: "internal", color: C.neon, delay: at(5.64) + 10 },
          { at: 12, label: "Wider rollout", sub: "2027", color: C.qwen, below: true, delay: at(5.64) + 20 },
        ]}
        width={1400}
      />
    </AbsoluteFill>
  );
};

/** Gen 2 and Gen 3 already underway — the ladder keeps climbing. */
export const Gen2Gen3: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <StepLadder
        delay={at(0)}
        stagger={18}
        openTop
        steps={[
          { label: "Gen 1", sub: "qualifying", accent: C.gray },
          { label: "Gen 2", sub: "in development", accent: C.qwen },
          { label: "Gen 3", sub: "conceptual", accent: C.neon },
        ]}
        width={1000}
        height={380}
      />
    </AbsoluteFill>
  );
};

/** The closed loop that AI-assisted design enables. */
export const FastIteration: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Icon name="sparkle" size={44} color={C.neon} />
        <Sub size={30} color={C.white} align="left">
          Their own AI agents assist the design — iteration cycles get
          astonishingly fast.
        </Sub>
      </Reveal>
      <div style={{ height: 64 }} />
      <FlowChain
        delay={at(9.68)}
        stagger={18}
        nodes={[
          { label: "Future models", accent: C.neon },
          { label: "Hardware mirrors them", accent: C.neon },
          { label: "Closed loop", accent: C.white },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The historical precedent that makes the strategy legible. */
export const AppleAnalogy: SceneComponent = ({ start }) => {
  const at = rel(start);
  const box = (title: string, sub: string, accent: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 460 }}>
      <div style={{ fontFamily: F.bold, fontSize: 36, color: accent }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <SplitCompare
        delay={at(0)}
        centerGlyph="="
        left={box("Apple", "M-series — silicon to interface, one stack", C.gray)}
        right={box("OpenAI", "Jalapeño — silicon to model, one stack", C.neon)}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={at(6.28)}>
        <Sub size={30} color={C.white} align="left">
          Not just an AI lab — a vertically integrated technology titan.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
