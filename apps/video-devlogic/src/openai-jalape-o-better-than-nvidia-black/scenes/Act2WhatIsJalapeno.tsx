import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { FlowChain } from "../../shared/FlowChain";
import { Contention } from "../../shared/Contention";
import { FeatureCard } from "../../shared/FeatureCard";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const label = (text: string, accent: string, icon: "gpu" | "bolt") => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
    <Icon name={icon} size={64} color={accent} />
    <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{text}</div>
  </div>
);

/** The two phases of AI hardware — the whole video hinges on this split. */
export const TwoPhases: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Two phases</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <Title delay={at(0.66)} size={50} align="left">
        Every AI workload splits into <Highlight delay={at(2.2)}>training</Highlight> and{" "}
        <Highlight delay={at(2.8)} accent={C.qwen}>inference</Highlight>.
      </Title>
      <div style={{ height: 70 }} />
      <SplitCompare
        delay={at(3.6)}
        centerGlyph="vs"
        left={label("Training", C.neon, "gpu")}
        right={label("Inference", C.qwen, "bolt")}
      />
    </AbsoluteFill>
  );
};

/** Training stays Nvidia's ground — establishing what Jalapeño is not. */
export const TrainingHeavyLifting: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <Icon name="gpu" size={56} color={C.neon} />
        <Title delay={0} size={54} align="left">
          Training is the heavy lifting.
        </Title>
      </Reveal>
      <div style={{ height: 40 }} />
      <Reveal delay={at(1.82)}>
        <Sub size={34} color={C.white} align="left">
          Feeding trillions of words and images into a model so it learns how the world works.
        </Sub>
      </Reveal>
      <div style={{ height: 36 }} />
      <Reveal delay={at(7.56)}>
        <Sub size={30} color={C.gray} align="left">
          Massive computational clusters — a category where Nvidia remains absolutely undisputed.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What inference actually is, made concrete. */
export const InferenceAccelerator: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={54} align="left">
        Jalapeño is not a training chip. It is an{" "}
        <Highlight delay={at(2.2)} accent={C.qwen}>inference accelerator</Highlight>.
      </Title>
      <div style={{ height: 64 }} />
      <FlowChain
        delay={at(5.3)}
        stagger={16}
        nodes={[
          { label: "Your prompt", sub: "ChatGPT" },
          { label: "API call", sub: "developers" },
          { label: "Agent action", sub: "autonomous" },
        ]}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={at(9.3)}>
        <Sub size={34} color={C.neon} align="left">
          Every one of those — is inference.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The bottleneck: scale meets cost. */
export const BottleneckCost: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0} accent={C.danger}>
          Right now
        </Kicker>
      </Reveal>
      <div style={{ height: 26 }} />
      <Title delay={at(0.66)} size={46} align="left">
        Inference is where the real bottleneck lies.
      </Title>
      <div style={{ height: 40 }} />
      <Contention
        delay={at(3.46)}
        demand={12}
        capacity={5}
        busy={5}
        demandLabel="hundreds of millions of users"
        capacityLabel="compute available"
        queueLabel="waiting"
        idleAt={at(3.46) + 40}
        queueAt={at(3.46) + 20}
        width={1300}
        height={340}
      />
      <div style={{ height: 20 }} />
      <Reveal delay={at(14.7)}>
        <Sub size={28} color={C.danger} align="left">
          Cost of serving these models: astronomical.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The ASIC definition — literally what the chip is. */
export const AsicDefinition: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>The problem Jalapeño solves</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <Reveal delay={at(0.98)}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 26,
            color: C.gray,
            letterSpacing: 2,
            marginBottom: 20,
            textAlign: "center",
          }}
        >
          ASIC — Application-Specific Integrated Circuit
        </div>
      </Reveal>
      <Title delay={at(3.8)} size={52} align="center">
        Laser-focused on one job: generate tokens as{" "}
        <Highlight delay={at(6.5)}>fast and cheap</Highlight> as possible.
      </Title>
    </AbsoluteFill>
  );
};

/** The general-purpose vs specialized workhorse contrast. */
export const SpecializedWorkhorse: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Title delay={at(0)} size={48} align="left">
        Not a jack-of-all-trades GPU. A{" "}
        <Highlight delay={at(3.6)}>specialized workhorse</Highlight>.
      </Title>
      <div style={{ height: 56 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <FeatureCard
          delay={at(9.2)}
          icon={<Icon name="gpu" size={40} color={C.gray} />}
          title="General GPU"
          value="everything"
          sub="training, inference, graphics — one chip for all of it"
          accent={C.gray}
          active={false}
          width={560}
        />
        <FeatureCard
          delay={at(10.2)}
          icon={<Icon name="bolt" size={40} color={C.neon} />}
          title="Jalapeño"
          value="one thing"
          sub="the inference pathway — stripped of everything training needs"
          accent={C.neon}
          width={560}
        />
      </div>
    </AbsoluteFill>
  );
};
