import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { TileField } from "../../shared/TileField";
import { Kicker, Sub, Title } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, F } from "../../shared/theme";
import { SubscribePill } from "../components/SubscribePill";
import { rel, type SceneComponent } from "../timeline";

/** A small two-swatch legend, for the fields where colour is the whole claim. */
const Legend: React.FC<{
  delay: number;
  items: { color: string; text: string }[];
}> = ({ delay, items }) => (
  <Reveal delay={delay} y={14}>
    <div style={{ display: "flex", gap: 46 }}>
      {items.map((i) => (
        <div key={i.text} style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 18, height: 18, borderRadius: 4, background: i.color }} />
          <span style={{ fontFamily: F.mono, fontSize: 25, color: C.gray }}>{i.text}</span>
        </div>
      ))}
    </div>
  </Reveal>
);

/** The escalation, then the claim it escalated into. */
export const TheBigClaim: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(109.9)} to={at(117.8)}>
        <StepLadder
          width={1400}
          height={400}
          delay={at(110.5)}
          stagger={26}
          openTop
          accent={C.qwen}
          steps={[
            { label: "A training run finished", sub: "the original report", accent: C.teal },
            { label: "10T+ parameters", sub: "the figure attached to it", accent: C.qwen },
            { label: "Solved an open problem", sub: "where the retellings ended up", accent: C.danger },
          ]}
        />
      </Phase>

      <Phase from={at(117.8)} to={at(124.36)}>
        <ClaimCard
          delay={at(118.1)}
          width={1400}
          size={76}
          headline="Navier–Stokes — solved"
          source="VIRAL AGGREGATOR REPORTS"
          status="rumor"
          statusAt={at(122.4)}
          lines={[
            "a Millennium Prize problem in fluid dynamics",
            "credited to the leaked model",
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The shape of the claim: ten thousand instances, drawn as ten thousand. */
export const TenThousandAgents: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <UnitGrid
        cols={25}
        rows={16}
        cell={28}
        gap={6}
        lit={400}
        litOver={70}
        delay={at(124.6)}
        accent={C.qwen}
        unit="one cell = 25 agents"
        label="10,000 agents, coordinated"
        sub="88 hours of continuous work — as claimed"
      />
    </AbsoluteFill>
  );
};

/** What the prize actually is, and the other claims riding along with it. */
export const PrizeAndClaims: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(132.4)} to={at(144.8)}>
        <Kicker delay={at(132.5)} accent={C.neon}>
          The Millennium Prize problems
        </Kicker>
        <div style={{ height: 48 }} />
        <div style={{ display: "flex", gap: 80 }}>
          <StatCard delay={at(132.9)} value="7" label="posed in 2000" accent={C.neon} size={120} />
          <StatCard delay={at(134.3)} value="1" label="solved since" accent={C.neon} size={120} />
          <StatCard delay={at(135.7)} value="$1M" label="prize for each" accent={C.neon} size={120} />
        </div>
        <div style={{ height: 62 }} />
        <Chip delay={at(139.5)} accent={C.qwen} size={30}>
          claimed: far ahead of every published benchmark
        </Chip>
      </Phase>

      <Phase from={at(144.8)} to={at(152.38)}>
        <Kicker delay={at(145.1)} accent={C.qwen}>
          Bundled into the same reports
        </Kicker>
        <div style={{ height: 46 }} />
        <div style={{ display: "flex", gap: 40 }}>
          <FeatureCard
            delay={at(145.5)}
            width={520}
            height={300}
            accent={C.qwen}
            icon={<Icon name="sparkle" size={48} color={C.qwen} />}
            title="A parallel model"
            value="GPT Image 2.5"
            sub="named, never shown"
          />
          <FeatureCard
            delay={at(147.3)}
            width={520}
            height={300}
            accent={C.qwen}
            icon={<Icon name="shield" size={48} color={C.qwen} />}
            title="Automated safety"
            value="frameworks"
            sub="described, never documented"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The check. A Millennium Prize solution has a paper trail by definition, so
 * the honest visual is the trail itself — and then every row of it struck out.
 */
export const NoPaperExists: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(152.5)} to={at(171.6)}>
        <Kicker delay={at(152.6)} accent={C.neon}>
          What a solved Millennium Problem leaves behind
        </Kicker>
        <div style={{ height: 48 }} />
        <Ledger
          width={1340}
          size={38}
          delay={at(153.0)}
          gate="Documents anyone can point to: none"
          gateAt={at(169.4)}
          items={[
            {
              label: "A written proof, published",
              sub: "preprint or journal",
              at: at(156.5),
              state: "missing",
              missAt: at(166.0),
            },
            {
              label: "Peer review by the field",
              sub: "named referees",
              at: at(158.6),
              state: "missing",
              missAt: at(166.9),
            },
            {
              label: "Verification by the mathematics community",
              sub: "years, usually",
              at: at(160.8),
              state: "missing",
              missAt: at(167.8),
            },
            {
              label: "Recognition by the Clay Mathematics Institute",
              sub: "the body that holds the prize",
              at: at(162.8),
              state: "missing",
              missAt: at(168.7),
            },
          ]}
        />
      </Phase>

      <Phase from={at(171.6)} to={at(179.38)}>
        <Kicker delay={at(171.9)} accent={C.gray}>
          How a leak this size gets built
        </Kicker>
        <div style={{ height: 44 }} />
        <SplitCompare
          delay={at(172.3)}
          centerGlyph={<span style={{ fontFamily: F.bold, fontSize: 64, color: C.gray }}>+</span>}
          left={
            <Panel delay={at(172.5)} accent={C.neon} width={560} padding={44}>
              <Title delay={at(172.7)} size={46} accent={C.neon} align="left">
                Plausible hardware
              </Title>
              <div style={{ height: 18 }} />
              <Sub delay={at(173.1)} size={28} align="left">
                dated, sourced, checkable
              </Sub>
            </Panel>
          }
          right={
            <Panel delay={at(174.3)} accent={C.danger} width={560} padding={44}>
              <Title delay={at(174.5)} size={46} accent={C.danger} align="left">
                Impossible science
              </Title>
              <div style={{ height: 18 }} />
              <Sub delay={at(174.9)} size={28} align="left">
                undated, unsourced, unfalsifiable
              </Sub>
            </Panel>
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The part of the story that survives contact with reality: candidate steps
 * generated in bulk and mostly thrown away by other instances. The field is
 * the argument — verification is a filter, not a single answer.
 */
export const RealMultiAgent: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(179.6)} accent={C.neon}>
        The genuine part
      </Kicker>
      <div style={{ height: 40 }} />
      <TileField
        cols={42}
        rows={16}
        gap={7}
        ratio={0.87}
        from={at(181.6)}
        to={at(185.6)}
        passColor={C.neon}
        failColor={C.teal}
        seed={7}
        style={{ width: 1400 }}
      />
      <div style={{ height: 44 }} />
      <Legend
        delay={at(185.8)}
        items={[
          { color: C.neon, text: "intermediate steps that survive checking" },
          { color: C.teal, text: "steps another instance threw out" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Mid-roll call to action. */
export const Subscribe: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(188.3)} size={74} accent={C.neon}>
        Everything about AI
      </Title>
      <div style={{ height: 22 }} />
      <Sub delay={at(189.6)} size={34}>
        technical breakdowns, without the hype cycle
      </Sub>
      <div style={{ height: 58 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <SubscribePill delay={at(190.6)} />
        <Reveal delay={at(192.0)} y={20}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "26px 44px",
              borderRadius: 999,
              border: `1px solid ${C.gray}55`,
              background: C.panelSoft,
            }}
          >
            <Icon name="sparkle" size={40} color={C.white} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Like</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
