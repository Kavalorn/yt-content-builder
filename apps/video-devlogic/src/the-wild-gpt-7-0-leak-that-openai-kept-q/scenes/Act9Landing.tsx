import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Corroborate } from "../../shared/Corroborate";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * The ledger the whole film has been filling in. Everything amber in acts 1–3
 * is struck here, everything neon from acts 4–7 stands — which is the only
 * summary this story honestly supports.
 */
export const ConfirmedAndNot: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(600.0)} to={at(608.5)}>
        <Ledger
          width={1520}
          size={33}
          columns={2}
          delay={at(600.4)}
          accent={C.neon}
          missColor={C.danger}
          items={[
            { label: "A project named Bel", at: at(600.6), state: "missing", missAt: at(604.0) },
            { label: "Two million accelerators", at: at(601.0), state: "have" },
            { label: "A 10T parameter count", at: at(601.4), state: "missing", missAt: at(604.6) },
            { label: "5 GW of planned capacity", at: at(601.8), state: "have" },
            { label: "A solved Millennium Problem", at: at(602.2), state: "missing", missAt: at(605.2) },
            { label: "Custom inference silicon", at: at(602.6), state: "have" },
          ]}
        />
      </Phase>

      <Phase from={at(608.5)} to={at(618.07)}>
        <Kicker delay={at(608.8)} accent={C.gray}>
          Two stories, very different reach
        </Kicker>
        <div style={{ height: 48 }} />
        <div style={{ display: "flex", gap: 46 }}>
          <FeatureCard
            delay={at(609.2)}
            width={560}
            height={340}
            accent={C.danger}
            icon={<Icon name="globe" size={50} color={C.danger} />}
            title="Travels everywhere"
            value="the proof claim"
            sub="evidence behind it: none"
          />
          <FeatureCard
            delay={at(611.6)}
            width={560}
            height={340}
            accent={C.neon}
            icon={<Icon name="server" size={50} color={C.neon} />}
            title="Travels nowhere"
            value="the build-out"
            sub="evidence behind it: filings, racks, substations"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The two numbers that survive every version of this story. */
export const TheFoundation: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 120 }}>
        <StatCard
          delay={at(618.4)}
          value="2,000,000"
          label="accelerator chips"
          accent={C.neon}
          size={150}
        />
        <StatCard
          delay={at(620.4)}
          value="5 GW"
          label="of dedicated power"
          accent={C.neon}
          size={150}
        />
      </div>
      <div style={{ height: 64 }} />
      <Sub delay={at(622.6)} size={36} color={C.gray}>
        hardware that size does not get built for the models already shipped
      </Sub>
    </AbsoluteFill>
  );
};

/** Three names, one set of foundations — the name was never the story. */
export const WhateverItIsCalled: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Corroborate
        width={1480}
        height={470}
        cardWidth={500}
        padY={28}
        delay={at(626.6)}
        agreement="Same build"
        agreementLabel="already pouring, whatever it ends up being called"
        agreeAt={at(631.4)}
        sources={[
          { label: "Bel", sub: "the leaked codename", value: "unverified", accent: C.qwen, at: at(626.7) },
          { label: "Astra", sub: "another circulating name", value: "unverified", accent: C.qwen, at: at(627.6) },
          { label: "GPT-7", sub: "what people will type", value: "just a label", accent: C.teal, at: at(628.5) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The direction of travel, and the question it leaves on the table. */
export const ResearcherNotCompanion: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(636.7)} to={at(643.7)}>
        <Kicker delay={at(636.9)} accent={C.neon}>
          What these systems are being built to be
        </Kicker>
        <div style={{ height: 40 }} />
        <StepLadder
          width={1420}
          height={400}
          delay={at(637.3)}
          stagger={18}
          openTop
          accent={C.neon}
          steps={[
            { label: "Answers a question", accent: C.teal },
            { label: "Finishes a task", accent: C.teal },
            { label: "Runs the experiment", accent: C.neon },
            { label: "Proposes the result", accent: C.neon },
          ]}
        />
      </Phase>

      <Phase from={at(643.7)} to={at(653.87)}>
        <Panel delay={at(644.1)} accent={C.neon} width={1260} padding={72}>
          <Title delay={at(644.4)} size={62} accent={C.neon} align="left">
            The question stops being “is it right?”
          </Title>
          <div style={{ height: 26 }} />
          <Sub delay={at(647.4)} size={46} align="left">
            and becomes “how would we ever know?”
          </Sub>
        </Panel>
      </Phase>
    </AbsoluteFill>
  );
};

/** Handing the fork to the audience, with neither side lit. */
export const Question: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BranchFork
        delay={at(654.2)}
        width={1500}
        height={430}
        nodeWidth={490}
        active={null}
        trunk={{ label: "10T parameter models", sub: "once they actually arrive", accent: C.neon }}
        branches={[
          { label: "Real discovery", sub: "results no human reached first", accent: C.neon },
          { label: "Diminishing returns", sub: "a ceiling, reached expensively", accent: C.qwen },
        ]}
      />
      <div style={{ height: 54 }} />
      <Reveal delay={at(661.9)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "22px 44px",
            borderRadius: 999,
            border: `1px solid ${C.neon}77`,
            background: `${C.neon}12`,
          }}
        >
          <Icon name="users" size={40} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>
            Comments
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
