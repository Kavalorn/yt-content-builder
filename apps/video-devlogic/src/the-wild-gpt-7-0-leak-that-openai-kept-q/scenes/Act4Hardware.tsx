import { AbsoluteFill } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Corroborate } from "../../shared/Corroborate";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { SiliconDie } from "../../shared/SiliconDie";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The pivot of the film: from what people say to what has been paid for. */
export const GroundedEvidence: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitCompare
        delay={at(202.0)}
        centerGlyph={
          <span style={{ fontFamily: F.bold, fontSize: 56, color: C.gray }}>vs</span>
        }
        left={
          <Panel delay={at(202.2)} accent={C.qwen} width={600} padding={48}>
            <Icon name="fingerprint" size={54} color={C.qwen} />
            <div style={{ height: 20 }} />
            <Title delay={at(202.5)} size={50} accent={C.qwen} align="left">
              Anonymous posts
            </Title>
            <div style={{ height: 16 }} />
            <Sub delay={at(203.0)} size={28} align="left">
              no name, no date, no invoice
            </Sub>
          </Panel>
        }
        right={
          <Panel delay={at(205.0)} accent={C.neon} width={600} padding={48}>
            <Icon name="server" size={54} color={C.neon} />
            <div style={{ height: 20 }} />
            <Title delay={at(205.3)} size={50} accent={C.neon} align="left">
              Silicon and spending
            </Title>
            <div style={{ height: 16 }} />
            <Sub delay={at(205.8)} size={28} align="left">
              named firms, dated filings, poured concrete
            </Sub>
          </Panel>
        }
      />
    </AbsoluteFill>
  );
};

/**
 * The custom inference part. A floorplan, because the claim is about what a
 * chip is *built to hold* — the two numbers printed on it are the whole reason
 * this scene is in a film about a rumour.
 */
export const Jalapeno: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(210.4)} to={at(227.0)}>
        <Kicker delay={at(210.5)} accent={C.neon}>
          SemiAnalysis · August 2026
        </Kicker>
        <div style={{ height: 36 }} />
        <SiliconDie
          width={1120}
          height={470}
          delay={at(211.0)}
          stagger={14}
          label="Jalapeño — OpenAI custom inference silicon"
          note="sized for 10–20T parameter architectures"
          noteAt={at(218.5)}
          active={1}
          activeAt={at(218.5)}
          blocks={[
            { label: "I/O", sub: "host + fabric", span: 1, accent: C.teal },
            { label: "Compute", sub: "inference engines", span: 3, accent: C.neon, cells: true },
            { label: "Memory", sub: "on-package", span: 2, accent: C.teal },
          ]}
        />
      </Phase>

      <Phase from={at(227.0)} to={at(231.65)}>
        <Kicker delay={at(227.2)} accent={C.neon}>
          The other number on the same roadmap
        </Kicker>
        <div style={{ height: 44 }} />
        <StatCard
          delay={at(227.4)}
          value="2–4M"
          label="tokens of context those chips are specified for"
          accent={C.neon}
          size={150}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The one place in the film where a rumour gains weight: an unrelated hardware
 * analysis lands on the same order of magnitude, so the wires meet.
 */
export const RoadmapMatches: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(231.8)} to={at(236.3)}>
        <Corroborate
          width={1500}
          height={300}
          cardWidth={540}
          delay={at(231.9)}
          agreement="10T+"
          agreementLabel="the same order of magnitude, from two unrelated places"
          agreeAt={at(234.2)}
          sources={[
            {
              label: "The Bel leak",
              sub: "unattributed",
              value: "10T+ parameters",
              accent: C.qwen,
              at: at(232.0),
            },
            {
              label: "Silicon roadmap",
              sub: "SemiAnalysis, named report",
              value: "10–20T parameters",
              accent: C.neon,
              at: at(232.8),
            },
          ]}
        />
      </Phase>

      <Phase from={at(236.3)} to={at(242.13)}>
        <Kicker delay={at(236.6)} accent={C.neon}>
          What a model that size costs to build
        </Kicker>
        <div style={{ height: 50 }} />
        <div style={{ display: "flex", gap: 44 }}>
          <Panel delay={at(236.9)} accent={C.neon} width={480} padding={46}>
            <Icon name="bolt" size={52} color={C.neon} />
            <div style={{ height: 18 }} />
            <Title delay={at(237.1)} size={46} accent={C.neon} align="left">
              Power
            </Title>
            <div style={{ height: 14 }} />
            <Sub delay={at(237.4)} size={27} align="left">
              measured in gigawatts, not megawatts
            </Sub>
          </Panel>
          <Panel delay={at(238.6)} accent={C.neon} width={480} padding={46}>
            <Icon name="server" size={52} color={C.neon} />
            <div style={{ height: 18 }} />
            <Title delay={at(238.8)} size={46} accent={C.neon} align="left">
              Floor space
            </Title>
            <div style={{ height: 14 }} />
            <Sub delay={at(239.1)} size={27} align="left">
              halls full of racks, in several states
            </Sub>
          </Panel>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The announced plan, with the two numbers that make it a different category. */
export const Stargate: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(242.4)} accent={C.neon}>
        OpenAI × Oracle · Stargate · announced July 2025
      </Kicker>
      <div style={{ height: 56 }} />
      <div style={{ display: "flex", gap: 110, alignItems: "flex-start" }}>
        <StatCard
          delay={at(249.8)}
          value="5 GW+"
          label="of power capacity in the plan"
          accent={C.neon}
          size={140}
        />
        <StatCard
          delay={at(251.6)}
          value="2,000,000+"
          label="accelerator chips"
          accent={C.neon}
          size={140}
        />
      </div>
      <div style={{ height: 56 }} />
      <Sub delay={at(254.4)} size={32} color={C.gray}>
        carried across several states, not one campus
      </Sub>
    </AbsoluteFill>
  );
};

/** Hardware that has already been delivered — the least deniable thing here. */
export const BlackwellRacks: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill
      style={{
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 110,
      }}
    >
      <ServerRack
        width={500}
        height={640}
        delay={at(257.6)}
        stagger={10}
        title="Delivered from June 2025"
        accent={C.neon}
        liquid
        liquidAt={at(261.5)}
        caption="already running training and inference"
        captionAt={at(262.6)}
        units={[
          { label: "Blackwell rack", sub: "GPU compute", u: 3, accent: C.neon },
          { label: "Blackwell rack", sub: "GPU compute", u: 3, accent: C.neon },
          { label: "Fabric", sub: "optical switching", u: 1, accent: C.teal },
          { label: "Blackwell rack", sub: "GPU compute", u: 3, accent: C.neon },
          { label: "Storage", sub: "training data", u: 2, accent: C.teal },
        ]}
      />
      <div style={{ width: 660 }}>
        <Kicker delay={at(264.4)} accent={C.neon}>
          Why this settles the scale question
        </Kicker>
        <div style={{ height: 30 }} />
        <Sub delay={at(265.2)} size={40} align="left">
          Nobody pours a gigawatt of concrete for the model that is already
          finished.
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

/** The dated version of the whole argument, ending on the one projected date. */
export const Projection2027: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <CalendarStrip
        from={{ year: 2025, month: 6 }}
        months={33}
        width={1500}
        height={120}
        delay={at(271.5)}
        filled={15}
        fillFrom={at(272.0)}
        fillTo={at(275.0)}
        accent={C.neon}
        marks={[
          { at: 0, label: "Blackwell racks delivered", color: C.neon, delay: at(272.2) },
          { at: 1, label: "Stargate partnership", color: C.neon, delay: at(272.8), below: true },
          { at: 14, label: "Custom silicon reported", color: C.neon, delay: at(273.4) },
          {
            at: 26,
            label: "GPT-7 projected",
            sub: "independent analyst estimate",
            color: C.qwen,
            delay: at(274.4),
            strong: true,
            below: true,
          },
        ]}
      />
      <Phase
        from={at(278.6)}
        to={at(287.3)}
        style={{ justifyContent: "flex-end", paddingBottom: 120 }}
      >
        <Title delay={at(278.8)} size={58} accent={C.neon}>
          Three dated events. One estimate.
        </Title>
      </Phase>
    </AbsoluteFill>
  );
};
