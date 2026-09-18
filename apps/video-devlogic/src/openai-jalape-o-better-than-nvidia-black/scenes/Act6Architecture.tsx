import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { FlowChain } from "../../shared/FlowChain";
import { StatCard } from "../../shared/Stat";
import { BarCompare } from "../../shared/BarCompare";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** How they broke the rules — set up before the mechanism is explained. */
export const SecretSauce: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>How, exactly?</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <Title delay={at(6.6)} size={54} align="center">
        The secret sauce is{" "}
        <Highlight delay={at(8.3)}>memory</Highlight>.
      </Title>
    </AbsoluteFill>
  );
};

/** The two phases of generation, and what each one depends on. */
export const PrefillDecode: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Two phases of generation</Kicker>
      </Reveal>
      <div style={{ height: 70 }} />
      <FlowChain
        delay={at(5.46)}
        stagger={22}
        nodeWidth={340}
        nodes={[
          { label: "Pre-fill", sub: "reads your prompt — compute-bound", accent: C.neon },
          { label: "Decode", sub: "writes the answer, word by word", accent: C.qwen },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Decoding's dependency, isolated: it lives or dies on memory speed. */
export const DecodeMemoryBound: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <Icon name="database" size={56} color={C.qwen} />
        <Title delay={0} size={54} align="center">
          Decoding is completely{" "}
          <Highlight delay={at(1.2)} accent={C.qwen}>memory-bound</Highlight>.
        </Title>
      </Reveal>
      <div style={{ height: 34 }} />
      <Reveal delay={at(4.28)}>
        <Sub size={30} color={C.gray} align="center">
          Processor speed stops mattering once memory can't keep up.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What Jalapeño keeps close to the compute. */
export const KvCacheLocal: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={48} align="left">
        Jalapeño is built to balance both phases perfectly.
      </Title>
      <div style={{ height: 60 }} />
      <FlowChain
        delay={at(4.94)}
        stagger={20}
        nodes={[
          { label: "Model state", accent: C.neon },
          { label: "Key-Value cache", accent: C.neon },
        ]}
      />
      <div style={{ height: 30 }} />
      <Reveal delay={at(7.14)}>
        <Sub size={28} color={C.white} align="left">
          Kept local, on the hardware.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The bandwidth spec that makes the local KV cache useful. */
export const Hbm4Specs: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>The real kicker: memory bandwidth</Kicker>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={at(2.26)}>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 1 }}>
          6 stacks of HBM4, paired with the compute die
        </div>
      </Reveal>
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 90 }}>
        <StatCard value="216 GB" label="memory" accent={C.neon} delay={at(6.56)} size={90} />
        <StatCard value="15.4 TB/s" label="bandwidth" accent={C.neon} delay={at(6.56) + 8} size={90} />
      </div>
    </AbsoluteFill>
  );
};

/** The per-watt memory advantage, and the co-design close. */
export const UnifiedSystem: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <BarCompare
        max={1.5}
        delays={[at(0), at(0) + 18]}
        items={[
          { label: "Nvidia GB300", value: 1, display: "per watt", accent: C.gray },
          { label: "Jalapeño", value: 1.5, display: "~50% more", accent: C.neon },
        ]}
      />
      <div style={{ height: 60 }} />
      <Reveal delay={at(18.4)}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 38,
            color: C.white,
            textShadow: textGlow(C.neon, 0.6),
          }}
        >
          A masterpiece of co-design — the software needs dictated the hardware spec.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
