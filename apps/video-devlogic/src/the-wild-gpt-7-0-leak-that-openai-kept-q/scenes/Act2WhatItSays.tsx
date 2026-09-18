import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BranchFork } from "../../shared/BranchFork";
import { ClaimCard } from "../../shared/ClaimCard";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FlowChain } from "../../shared/FlowChain";
import { Ledger } from "../../shared/Ledger";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { Kicker, Title, Sub } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Where the story came from, and the run it is said to follow. */
export const DougThenBel: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(32.3)} to={at(38.5)}>
        <Kicker delay={at(32.6)} accent={C.qwen}>
          Reported, not announced
        </Kicker>
        <div style={{ height: 34 }} />
        <Title delay={at(32.9)} size={180} accent={C.qwen}>
          Bel
        </Title>
        <div style={{ height: 20 }} />
        <Sub delay={at(34.2)} size={34}>
          an internal OpenAI project
        </Sub>
      </Phase>

      <Phase from={at(38.5)} to={at(43.31)}>
        <FlowChain
          delay={at(38.9)}
          stagger={14}
          nodeWidth={430}
          accent={C.qwen}
          nodes={[
            { label: "Doug", sub: "the run before it", accent: C.teal },
            { label: "Bel", sub: "the run in the leak", accent: C.qwen },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The correction the headlines skipped. Both readings of the same leak sit on
 * screen at once, and only one of them lights.
 */
export const NotAProduct: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(43.6)} accent={C.gray}>
        Two readings of one leak
      </Kicker>
      <div style={{ height: 46 }} />
      <BranchFork
        delay={at(44.0)}
        width={1500}
        height={470}
        nodeWidth={470}
        active={1}
        activeAt={at(56.6)}
        trunk={{ label: "Bel", sub: "a finished training run", accent: C.qwen }}
        branches={[
          {
            label: "GPT-7.0",
            sub: "a product you could log into",
            accent: C.qwen,
          },
          {
            label: "A pretraining layer",
            sub: "the floor other systems get built on",
            accent: C.neon,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The headline figure, against the two counts anybody can actually cite. */
export const TheNumber: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(63.7)} accent={C.qwen}>
        Total parameters
      </Kicker>
      <div style={{ height: 52 }} />
      <BarCompare
        width={1340}
        barHeight={70}
        max={10000}
        delays={[at(67.8), at(71.8), at(72.9)]}
        items={[
          { label: "Bel — reported", value: 10000, display: "10T+", accent: C.qwen },
          { label: "GPT-4 — widely estimated", value: 1800, display: "~1.8T", accent: C.teal },
          { label: "GPT-3 — published", value: 175, display: "175B", accent: C.teal },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * Why the headline number is not the number that matters. The same block of
 * cells, first counted and then switched on — the cross-fade lands on "only
 * specific subnetworks activate".
 */
export const HalfTheStory: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(76.7)} to={at(80.2)}>
        <ExpertGrid
          delay={at(76.9)}
          mode="dense"
          cols={20}
          rows={9}
          cell={54}
          gap={7}
          accent={C.qwen}
          label="Every parameter counted"
          sub="the number in the headline"
        />
      </Phase>

      <Phase from={at(80.2)} to={at(89.63)}>
        <ExpertGrid
          delay={at(80.5)}
          mode="moe"
          active={24}
          cols={20}
          rows={9}
          cell={54}
          gap={7}
          accent={C.neon}
          label="Mixture of experts"
          sub="what actually runs for one prompt"
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The biggest claim in the leak, immediately followed by what backs it. */
export const ClaimAndCheck: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(89.8)} to={at(94.7)}>
        <ClaimCard
          delay={at(89.9)}
          width={1260}
          size={68}
          headline="A threshold system for AGI"
          source="ONLINE COMMENTARY"
          status="rumor"
          statusAt={at(91.6)}
        />
      </Phase>

      <Phase from={at(94.7)} to={at(100.71)}>
        <Ledger
          width={1280}
          size={38}
          delay={at(95.0)}
          gate="Officially verified by OpenAI: none of it"
          gateAt={at(99.2)}
          items={[
            { label: "The project name", at: at(95.2), state: "missing", missAt: at(96.4) },
            { label: "The parameter count", at: at(95.6), state: "missing", missAt: at(97.2) },
            { label: "That the run finished", at: at(96.0), state: "missing", missAt: at(98.0) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The one part of the leak that needs no source: labs always overlap generations. */
export const ThePattern: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(100.9)} accent={C.neon}>
        How frontier labs are scheduled
      </Kicker>
      <div style={{ height: 44 }} />
      <ScheduleLanes
        width={1460}
        span={36}
        delay={at(101.3)}
        stagger={16}
        laneHeight={72}
        labelWidth={330}
        ticks={["month 0", "12", "24", "36"]}
        overlap={{ from: 8, to: 17, label: "shipping one, pretraining the next", at: at(105.6), lanes: [0, 1] }}
        lanes={[
          {
            label: "This generation",
            sub: "on your screen",
            spans: [{ from: 0, to: 17, label: "deployed", accent: C.neon }],
          },
          {
            label: "The next backbone",
            sub: "unannounced",
            spans: [{ from: 8, to: 30, label: "pretraining", accent: C.qwen }],
          },
          {
            label: "The one after that",
            sub: "compute already booked",
            spans: [{ from: 22, to: 36, label: "capacity reserved", accent: C.teal }],
          },
        ]}
      />
    </AbsoluteFill>
  );
};
