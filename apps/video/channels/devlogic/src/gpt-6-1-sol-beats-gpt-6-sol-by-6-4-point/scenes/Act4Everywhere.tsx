import React from "react";
import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { DeltaScale } from "../../shared/DeltaScale";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { TileField } from "../../shared/TileField";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { ASTRA, ClaudeMark, Hero, MONEY, ModelTag, OLD, OPUS, OpenAIMark, SOL } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const col: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const TESTS: { title: string; sub: string; icon: IconName }[] = [
  { title: "OSWorld 2.0", sub: "computer use", icon: "layers" },
  { title: "Automation Bench", sub: "business workflows", icon: "bolt" },
  { title: "Terminal Bench Science", sub: "science", icon: "sparkle" },
  { title: "Factuality", sub: "hard prompts", icon: "target" },
];

/** 213.28 — the rest of OpenAI's test list, each one about to be opened. */
export const EverywhereElse: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <OpenAIMark size={60} delay={r(213.5)} />
        <Kicker delay={r(213.6)}>same pattern · everywhere else they tested</Kicker>
      </div>
      <div style={{ display: "flex", gap: 30 }}>
        {TESTS.map((t, i) => (
          <FeatureCard
            key={t.title}
            icon={<Icon name={t.icon} size={60} color={SOL} />}
            title={t.title}
            value="↑"
            sub={t.sub}
            accent={SOL}
            delay={r(214.4) + i * 8}
            width={410}
            height={400}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 217.96 — OSWorld: seven points over the old Sol, 2.1 short of Astra. */
export const OSWorld: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 40 }}>
      <div style={{ ...col, gap: 16 }}>
        <Kicker delay={r(218.1)}>OSWorld 2.0 · offline set · max effort</Kicker>
        <Sub delay={r(221.2)} size={40} align="center">
          demanding work inside real computer applications
        </Sub>
      </div>
      <DeltaScale
        width={1640}
        stemLabel="not to scale"
        unitLabel="1 pt"
        entries={[
          {
            label: "GPT-6 Sol",
            offset: 0,
            accent: OLD,
            mark: <OpenAIMark size={50} delay={r(226.0)} />,
            at: r(226.0),
          },
          {
            label: "GPT-6.1 Sol",
            sub: "new",
            offset: 7,
            accent: SOL,
            mark: <OpenAIMark size={50} delay={r(225.2)} />,
            at: r(225.2),
          },
          {
            label: "GPT-6 Astra",
            sub: "flagship",
            offset: 9.1,
            accent: ASTRA,
            mark: <OpenAIMark size={50} delay={r(233.2)} />,
            at: r(233.2),
          },
        ]}
        gaps={[
          { a: 0, b: 1, label: "+7 pts", at: r(226.8) },
          { a: 1, b: 2, label: "2.1 pts", at: r(231.9), color: ASTRA },
        ]}
      />
      <div style={{ display: "flex", gap: 30, minHeight: 70 }}>
        <Chip delay={r(229.4)} accent={OLD} size={32}>
          vs GPT-6 Sol: under ½ the cost
        </Chip>
        <Chip delay={r(234.5)} accent={ASTRA} size={32}>
          vs Astra: ≈ 1/7 the cost per task
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** 236.84 — Automation Bench: what it checks, then the old Sol and Opus both behind. */
export const AutomationBench: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 36 }}>
      <div style={{ ...col, gap: 16 }}>
        <Kicker delay={r(237.0)}>Automation Bench · medium effort</Kicker>
        <Sub delay={r(239.3)} size={40} align="center">
          multi-step business workflows, completed correctly
        </Sub>
      </div>
      <StageRail
        width={1500}
        size={28}
        delay={r(239.7)}
        stagger={5}
        active={3}
        activeAt={r(241.3)}
        stages={[
          { label: "read request" },
          { label: "update CRM" },
          { label: "issue invoice" },
          { label: "notify team" },
        ]}
      />
      <DeltaScale
        width={1640}
        stemLabel="not to scale"
        unitLabel="1 pt"
        entries={[
          {
            label: "GPT-6 Sol",
            offset: 0,
            accent: OLD,
            mark: <OpenAIMark size={50} delay={r(243.8)} />,
            at: r(243.8),
          },
          {
            label: "Opus 5.5",
            sub: "Anthropic",
            offset: 2.6,
            accent: OPUS,
            mark: <ClaudeMark size={50} delay={r(248.6)} />,
            at: r(248.6),
          },
          {
            label: "GPT-6.1 Sol",
            sub: "new",
            offset: 4.8,
            accent: SOL,
            mark: <OpenAIMark size={50} delay={r(242.1)} />,
            at: r(242.1),
          },
        ]}
        gaps={[
          { a: 0, b: 2, label: "+4.8 pts", at: r(243.2) },
          { a: 1, b: 2, label: "+2.2 pts", at: r(247.5), color: OPUS },
        ]}
      />
      <Reveal delay={r(250.9)} y={14}>
        <Chip accent={MONEY} solid size={32}>
          ≈ 1/3 of Opus’s cost
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** 252.68 — Terminal Bench Science: the score more than doubles, the bill is a quarter. */
export const ScienceCost: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(259.9)}>
        <div style={{ ...col, gap: 50 }}>
          <div style={{ ...col, gap: 16 }}>
            <Kicker delay={r(252.8)}>the wildest one · max effort</Kicker>
            <Title delay={r(254.7)} size={96} align="center">
              Terminal Bench Science
            </Title>
          </div>
          <BarCompare
            width={1500}
            max={2.2}
            barHeight={70}
            delays={[r(256.4), r(257.2)]}
            items={[
              { label: "GPT-6 Sol · score", value: 1, display: "1×", accent: OLD },
              { label: "GPT-6.1 Sol · score", value: 2.1, display: "> 2×", accent: SOL },
            ]}
          />
        </div>
      </Phase>

      <Phase from={r(259.9)} to={r(271.66) + 20}>
        <div style={{ ...col, gap: 46 }}>
          <Kicker delay={r(260.0)}>Terminal Bench Science · average cost per task</Kicker>
          <BarCompare
            width={1500}
            max={23.8}
            barHeight={66}
            delays={[r(261.4), r(263.9), r(267.0)]}
            items={[
              { label: "GPT-6.1 Sol", value: 5.47, display: "$5.47", accent: SOL },
              { label: "Opus 5.5", value: 23.21, display: "$23.21", accent: OPUS },
              { label: "GPT-6 Astra", value: 23.8, display: "$23.80", accent: ASTRA },
            ]}
          />
          <Reveal delay={r(268.8)} y={14}>
            <Chip accent={MONEY} solid size={34}>
              over 75% cheaper than either
            </Chip>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** 271.66 — the flagship still holds the top score, and OpenAI says so itself. */
export const HonestPart: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 64 }}>
      <Kicker delay={r(271.8)}>the honest part</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <ModelTag name="GPT-6 Astra" sub="top score · Terminal Bench Science" color={ASTRA} delay={r(273.3)} size={62} glowing />
        <Hero delay={r(275.9)} size={200} color={ASTRA}>
          68.1%
        </Hero>
      </div>
      <ClaimCard
        delay={r(277.9)}
        width={1500}
        size={56}
        headline="Astra is for the hardest scientific research"
        source="OpenAI"
        status="confirmed"
        statusAt={r(279.4)}
      />
    </AbsoluteFill>
  );
};

const ErrorField: React.FC<{
  name: string;
  color: string;
  ratio: number;
  figure: string;
  delay: number;
  flipAt: number;
}> = ({ name, color, ratio, figure, delay, flipAt }) => (
  <Reveal delay={delay} y={20}>
    <div style={{ ...col, alignItems: "stretch", gap: 26, width: 720 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <span style={{ fontFamily: F.bold, fontSize: 50, color }}>{name}</span>
        <Reveal delay={flipAt + 10} y={10}>
          <span style={{ fontFamily: F.display, fontSize: 84, color: C.danger }}>{figure}</span>
        </Reveal>
      </div>
      <TileField cols={20} rows={10} gap={7} ratio={ratio} from={flipAt} to={flipAt + 24} failColor={C.danger} passColor={color} seed={11} />
    </div>
  </Reveal>
);

/** 282.38 — the share of answers with a factual error, before and after. */
export const Factuality: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 50 }}>
      <div style={{ ...col, gap: 14 }}>
        <Kicker delay={r(282.5)}>factuality moved too</Kicker>
        <Sub delay={r(284.1)} size={36} align="center">
          deliberately difficult prompts · low effort · red = factual error
        </Sub>
      </div>
      <div style={{ display: "flex", gap: 110 }}>
        <ErrorField name="GPT-6 Sol" color={OLD} ratio={0.114} figure="11.4%" delay={r(286.4)} flipAt={r(288.9)} />
        <ErrorField name="GPT-6.1 Sol" color={SOL} ratio={0.077} figure="7.7%" delay={r(286.7)} flipAt={r(290.2)} />
      </div>
      <Reveal delay={r(291.7)} y={14}>
        <Chip accent={SOL} solid size={34}>
          ≈ ⅓ fewer mistakes
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};
