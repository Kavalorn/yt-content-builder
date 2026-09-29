import React from "react";
import { AbsoluteFill } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Chip } from "../../shared/Chip";
import { CircuitGraph } from "../../shared/CircuitGraph";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { FlyBrainMap } from "../components/FlyBrainMap";
import { Micrograph } from "../components/Micrograph";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** The publication itself: what was counted, and how much of it there was. */
export const Published: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.68)}>Journal Cell · 2026</Kicker>
      <div style={{ height: 34 }} />
      <Title delay={at(1.0)} size={80} align="center">
        An entire nervous system, published
      </Title>
      <div style={{ height: 70 }} />
      <div style={{ display: "flex", gap: 44 }}>
        <FeatureCard
          icon={<Icon name="cpu" size={42} />}
          title="Neurons"
          value="166,000"
          sub="every one identified separately"
          width={520}
          delay={at(7.3)}
        />
        <FeatureCard
          icon={<Icon name="layers" size={42} />}
          title="Synaptic connections"
          value="125M"
          sub="the wires between them"
          width={520}
          delay={at(9.0)}
          accent={C.teal}
        />
      </div>
    </AbsoluteFill>
  );
};

/** What the volume covers, and the name it shipped under. */
export const WholeSystem: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 120 }}>
      <FlyBrainMap width={330} delay={at(0.1)} fill={1} fillAt={at(0.3)} fillOver={70} />
      <div style={{ maxWidth: 860 }}>
        <Kicker delay={at(0.2)}>Coverage</Kicker>
        <div style={{ height: 36 }} />
        <BulletList
          items={["Optic lobes", "Central brain", "Ventral nerve cord"]}
          delays={[at(0.8), at(2.2), at(3.6)]}
          size={46}
          gap={28}
        />
        <div style={{ height: 54 }} />
        <Reveal delay={at(6.08)} y={18}>
          <Chip accent={C.neon} solid size={30}>
            MaleCNS v1
          </Chip>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** What this used to cost: one worm, three hundred cells, sixteen years. */
export const SixteenYears: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(5.6)}>
        <Kicker delay={at(0.1)}>Before the machines helped</Kicker>
        <div style={{ height: 36 }} />
        <Title delay={at(0.6)} size={92} align="center">
          This work used to be done by hand
        </Title>
      </Phase>

      <Phase from={at(5.48)} to={at(19.6)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <Micrograph
            size={420}
            seed={4}
            trace
            traceAt={at(12.4)}
            traceOver={70}
            delay={at(5.8)}
            caption="one membrane, outlined by a person"
          />
          <div style={{ maxWidth: 820 }}>
            <Kicker delay={at(5.9)}>1986 · roundworm</Kicker>
            <div style={{ height: 34 }} />
            <StatCard value="302" label="neurons in the whole animal" align="flex-start" size={126} delay={at(6.6)} />
            <div style={{ height: 40 }} />
            <StatCard
              value="16 years"
              label="of manual tracing to finish it"
              align="flex-start"
              size={96}
              delay={at(12.5)}
              accent={C.qwen}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Four datasets, four decades, each one clearing the last. */
export const TheLadder: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Everything mapped so far</Kicker>
      <div style={{ height: 46 }} />
      <StepLadder
        steps={[
          { label: "302", sub: "1986 · roundworm" },
          { label: "25,000", sub: "2020 · fly hemibrain" },
          { label: "139,000", sub: "2024 · FlyWire, female" },
          { label: "166,000", sub: "2026 · MaleCNS", accent: C.neon },
        ]}
        delays={[at(0.2), at(0.6), at(6.6), at(10.4)]}
        width={1460}
        height={470}
      />
      <div style={{ height: 26 }} />
      <Sub delay={at(11.6)} size={30} align="center">
        Forty years, and the curve only bends at the end
      </Sub>
    </AbsoluteFill>
  );
};

/** The pipeline, and the human bill at the end of it. */
export const HowItWasMade: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>How the 2026 map was built</Kicker>
      <div style={{ height: 52 }} />
      <FlowChain
        nodes={[
          { label: "Tissue", sub: "one adult male" },
          { label: "Ultrathin sections", sub: "millions of layers" },
          { label: "Electron microscope", sub: "high resolution" },
          { label: "ML alignment", sub: "stacking the slices" },
          { label: "Human proofreading", sub: "the slow part", accent: C.qwen },
        ]}
        delays={[at(0.4), at(1.9), at(4.0), at(8.7), at(10.3)]}
        nodeWidth={252}
      />
      <div style={{ height: 66 }} />
      <Reveal delay={at(11.6)} y={22}>
        <StatCard
          value="44 years"
          label="of collective human labour, after the machines had helped"
          accent={C.qwen}
          size={118}
        />
      </Reveal>
    </AbsoluteFill>
  );
};

/** What you end up holding: a route through the animal that nobody wrote. */
export const ExactSchematic: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(13.7)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>Every synapse checked</Kicker>
          <div style={{ height: 34 }} />
          <CircuitGraph
            layers={[
              { label: "sensory", nodes: 7 },
              { label: "", nodes: 10 },
              { label: "central", nodes: 12 },
              { label: "", nodes: 9 },
              { label: "motor", nodes: 5 },
            ]}
            path={[3, 4, 7, 5, 2]}
            pathAt={at(5.6)}
            pulseAt={at(6.4)}
            pulseEvery={48}
            width={1420}
            height={470}
            delay={at(0.4)}
            stagger={9}
          />
          {/* CircuitGraph hangs its column captions below its own box. */}
          <div style={{ height: 100 }} />
          <Sub delay={at(6.0)} size={32} align="center">
            A schematic of behaviour, with no software in it
          </Sub>
        </div>
      </Phase>

      <Phase from={at(13.5)} to={at(19.03)}>
        <Kicker delay={at(13.7)}>The contradiction</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(14.1)} size={96} align="center">
          Now look at the machine we build instead
        </Title>
      </Phase>
    </AbsoluteFill>
  );
};
