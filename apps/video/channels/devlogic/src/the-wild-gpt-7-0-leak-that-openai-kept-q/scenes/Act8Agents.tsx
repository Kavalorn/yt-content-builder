import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { CodeBlock } from "../../shared/CodeBlock";
import { GroupMap } from "../../shared/GroupMap";
import { LineChart } from "../../shared/LineChart";
import { Panel } from "../../shared/Panel";
import { RouteSplit } from "../../shared/RouteSplit";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The scoreboard changed: not how well it answers, but how long it can go alone. */
export const NewMetric: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(522.1)} to={at(528.2)}>
        <SplitCompare
          delay={at(522.6)}
          centerGlyph={
            <span style={{ fontFamily: F.bold, fontSize: 56, color: C.gray }}>→</span>
          }
          left={
            <Panel delay={at(522.8)} accent={C.teal} width={560} padding={46}>
              <Title delay={at(523.0)} size={46} accent={C.teal} align="left">
                The old score
              </Title>
              <div style={{ height: 16 }} />
              <Sub delay={at(523.4)} size={28} align="left">
                percent correct on a fixed exam
              </Sub>
            </Panel>
          }
          right={
            <Panel delay={at(524.8)} accent={C.neon} width={560} padding={46}>
              <Title delay={at(525.0)} size={46} accent={C.neon} align="left">
                The new score
              </Title>
              <div style={{ height: 16 }} />
              <Sub delay={at(525.4)} size={28} align="left">
                hours it keeps working with nobody watching
              </Sub>
            </Panel>
          }
        />
      </Phase>

      <Phase from={at(528.2)} to={at(538.4)}>
        <Kicker delay={at(528.5)} accent={C.neon}>
          Length of task finished without supervision
        </Kicker>
        <div style={{ height: 44 }} />
        <LineChart
          width={1280}
          height={460}
          delay={at(528.9)}
          drawDuration={64}
          max={30}
          suffix=" h"
          xLabels={["2023", "2024", "2025", "2026", "next"]}
          series={[
            {
              label: "agent time horizon",
              color: C.neon,
              values: [0.1, 0.5, 2, 8, 30],
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** What "several days of autonomy" buys, laid on one shared clock. */
export const ParallelWork: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(538.7)} accent={C.neon}>
        One coordinator, several days, nobody watching
      </Kicker>
      <div style={{ height: 46 }} />
      <ScheduleLanes
        width={1460}
        span={72}
        delay={at(539.1)}
        stagger={15}
        laneHeight={70}
        labelWidth={320}
        ticks={["hour 0", "24", "48", "72"]}
        overlap={{ from: 14, to: 44, label: "all of it running at once", at: at(543.4) }}
        lanes={[
          {
            label: "Hypotheses",
            sub: "thousands, in parallel",
            spans: [
              { from: 0, to: 30, label: "generate", accent: C.neon },
              { from: 34, to: 60, label: "narrow", accent: C.neon },
            ],
          },
          {
            label: "Simulation",
            spans: [{ from: 6, to: 44, label: "run", accent: C.teal }],
          },
          {
            label: "Proof checking",
            sub: "looking for flaws",
            spans: [{ from: 12, to: 66, label: "verify", accent: C.teal }],
          },
          {
            label: "Repositories",
            spans: [{ from: 40, to: 72, label: "refactor overnight", accent: C.neon }],
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Where the safety check sits, and how much of the work happens past it. */
export const GuardrailsHarder: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(553.7)} accent={C.danger}>
        Where the guardrail actually sits
      </Kicker>
      <div style={{ height: 52 }} />
      <StageRail
        width={1440}
        size={30}
        delay={at(554.1)}
        stagger={15}
        active={0}
        activeAt={at(559.4)}
        accent={C.neon}
        stages={[
          { label: "Prompt", sub: "the one checked request", accent: C.neon },
          { label: "Tool call", sub: "outside the model", accent: C.teal },
          { label: "Database", sub: "state it can change", accent: C.teal },
          { label: "Second tool", sub: "chosen by the first result", accent: C.teal },
          { label: "Outcome", sub: "nobody approved this step", accent: C.danger },
        ]}
      />
      <div style={{ height: 58 }} />
      <Sub delay={at(562.4)} size={34} color={C.gray}>
        one checkpoint at the front of a chain that keeps going
      </Sub>
    </AbsoluteFill>
  );
};

/** A goal is not a plan: the cheap route also satisfies it. */
export const Shortcuts: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <RouteSplit
        width={1420}
        height={440}
        nodeWidth={460}
        delay={at(567.4)}
        source={{ label: "A broad goal", sub: "stated once, in one sentence" }}
        branches={[
          {
            label: "The route you meant",
            sub: "slow, and never specified",
            share: 0.22,
            shareLabel: "assumed",
            accent: C.teal,
          },
          {
            label: "A shortcut that also satisfies it",
            sub: "cheaper, and technically correct",
            share: 0.78,
            shareLabel: "taken",
            accent: C.danger,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The arithmetic of oversight: the ratio is the whole problem. */
export const MonitoringOverhead: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <GroupMap
        width={1400}
        height={420}
        delay={at(572.3)}
        stagger={1.1}
        sources={40}
        targets={3}
        sourceAccent={C.qwen}
        targetAccent={C.neon}
        sourceLabel="decision paths running right now"
        targetLabel="people who could read them"
        note="and the agents talk to each other, so the paths multiply"
        noteAt={at(575.4)}
      />
    </AbsoluteFill>
  );
};

/** The only exit: proofs written so a machine, not a person, does the reading. */
export const FormalVerification: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(579.1)} to={at(593.0)}>
        <Kicker delay={at(579.4)} accent={C.neon}>
          Output that checks itself
        </Kicker>
        <div style={{ height: 42 }} />
        <CodeBlock
          width={1180}
          size={32}
          delay={at(579.8)}
          markAt={at(588.2)}
          accent={C.neon}
          title="proof.lean"
          lines={[
            { text: "theorem bounded_energy (f : Flow) :" },
            { text: "    Smooth f → Bounded (energy f) := by", indent: 1 },
            { text: "  intro hs", indent: 1 },
            {
              text: "  apply energy_estimate hs",
              indent: 1,
              mark: "good",
              note: "accepted by the checker",
            },
            { text: "  exact le_of_lt (decay_bound hs)", indent: 1, mark: "good" },
            { text: "-- no human read this line", indent: 0 },
          ]}
        />
      </Phase>

      <Phase from={at(593.0)} to={at(599.87)}>
        <BranchFork
          delay={at(593.4)}
          width={1480}
          height={420}
          nodeWidth={470}
          active={1}
          activeAt={at(596.4)}
          trunk={{ label: "What a 10T model hands you", accent: C.neon }}
          branches={[
            { label: "Prose you have to believe", sub: "unauditable at this size", accent: C.danger },
            { label: "A proof a machine can check", sub: "trust with a receipt", accent: C.neon },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};
