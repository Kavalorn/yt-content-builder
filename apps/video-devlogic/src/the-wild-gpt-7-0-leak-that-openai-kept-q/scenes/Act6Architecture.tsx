import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChipRow } from "../../shared/Chip";
import { DriftTrack } from "../../shared/DriftTrack";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FlowChain } from "../../shared/FlowChain";
import { GroupMap } from "../../shared/GroupMap";
import { MemoryStack } from "../../shared/MemoryStack";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { Kicker, Sub } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Why ten trillion is an engineering statement and not a marketing one. The
 * memory track is the argument: the weights alone do not fit on the largest
 * thing anyone builds as a single unit.
 */
export const DenseImpossible: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(365.4)} to={at(373.5)}>
        <Kicker delay={at(366.0)} accent={C.neon}>
          What has to change at this size
        </Kicker>
        <div style={{ height: 54 }} />
        <ChipRow
          delay={at(366.4)}
          stagger={13}
          size={34}
          accent={C.neon}
          items={["the architecture", "the routing", "the training data", "the evaluation loop"]}
        />
      </Phase>

      <Phase from={at(373.5)} to={at(381.83)}>
        <Kicker delay={at(373.9)} accent={C.danger}>
          A dense transformer at 10T parameters
        </Kicker>
        <div style={{ height: 56 }} />
        <MemoryStack
          width={1400}
          height={130}
          delay={at(374.2)}
          stagger={16}
          capacity={1536}
          capacityLabel="one 8-accelerator node"
          scaleMax={11800}
          segments={[
            {
              label: "Weights, 8-bit",
              gb: 10000,
              display: "10 TB",
              accent: C.danger,
            },
            {
              label: "Activations + cache",
              gb: 1200,
              display: "~1.2 TB",
              accent: C.qwen,
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The unit of work a dense model of that size has no way to make smaller. */
export const SeveralRacks: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <GroupMap
        width={1340}
        height={400}
        delay={at(382.1)}
        stagger={3}
        sources={8}
        targets={1}
        sourceAccent={C.danger}
        targetAccent={C.white}
        sourceLabel="racks that have to be awake"
        targetLabel="one prompt, from one user"
        note="a dense model has no smaller unit of work than all of itself"
        noteAt={at(385.0)}
      />
    </AbsoluteFill>
  );
};

/** The fix everybody uses: hold everything, run almost none of it. */
export const SparseMoE: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(388.8)} to={at(393.9)}>
        <ExpertGrid
          delay={at(389.0)}
          mode="moe"
          active={22}
          cols={20}
          rows={9}
          cell={54}
          gap={7}
          accent={C.neon}
          label="Sparse mixture of experts"
          sub="the only shape that fits"
        />
      </Phase>

      <Phase from={at(393.9)} to={at(401.7)}>
        <Kicker delay={at(394.1)} accent={C.neon}>
          What the router does with every token
        </Kicker>
        <div style={{ height: 48 }} />
        <RouteSplit
          width={1400}
          height={430}
          nodeWidth={440}
          delay={at(394.3)}
          source={{ label: "One token", sub: "arrives at the routing layer" }}
          branches={[
            {
              label: "Experts that run",
              sub: "selected for this token",
              share: 0.06,
              shareLabel: "~6%",
              accent: C.neon,
            },
            {
              label: "Experts that stay asleep",
              sub: "resident in memory, never executed",
              share: 0.94,
              shareLabel: "~94%",
              accent: C.teal,
            },
          ]}
        />
      </Phase>

      <Phase from={at(401.7)} to={at(409.13)}>
        <Kicker delay={at(402.0)} accent={C.neon}>
          Knowledge held, against compute spent
        </Kicker>
        <div style={{ height: 52 }} />
        <BarCompare
          width={1320}
          barHeight={74}
          max={10000}
          delays={[at(402.4), at(404.4)]}
          items={[
            { label: "Parameters the model holds", value: 10000, display: "10T", accent: C.teal },
            { label: "Parameters any one token touches", value: 600, display: "~0.6T", accent: C.neon },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The data side of the same wall — and it is a harder wall than the memory one. */
export const SyntheticData: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(409.4)} accent={C.neon}>
        Training tokens, wanted against available
      </Kicker>
      <div style={{ height: 56 }} />
      <BarCompare
        width={1340}
        barHeight={76}
        max={200}
        delays={[at(410.0), at(416.0)]}
        items={[
          {
            label: "What a 10T model wants, at classic scaling ratios",
            value: 200,
            display: "~200T tokens",
            accent: C.neon,
          },
          {
            label: "Usable human text on the public web, estimated",
            value: 20,
            display: "~20T tokens",
            accent: C.danger,
          },
        ]}
      />
      <div style={{ height: 46 }} />
      <Sub delay={at(419.6)} size={30} color={C.gray}>
        the gap is where synthetic data goes
      </Sub>
    </AbsoluteFill>
  );
};

/** What "synthetic data" means when it is done properly: generate, then check. */
export const Generated: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <FlowChain
        delay={at(423.4)}
        stagger={16}
        nodeWidth={330}
        accent={C.neon}
        nodes={[
          { label: "Reasoning model", sub: "an existing one", accent: C.teal },
          { label: "Generate", sub: "millions of candidates", accent: C.neon },
          { label: "Check", sub: "automatically, not by hand", accent: C.neon },
          { label: "Keep", sub: "only what verified", accent: C.neon },
        ]}
      />
      <div style={{ height: 58 }} />
      <ChipRow
        delay={at(427.4)}
        stagger={13}
        size={31}
        accent={C.teal}
        items={["proofs", "programming problems", "logical deductions"]}
      />
    </AbsoluteFill>
  );
};

/**
 * The cost of generating your own training set, drawn as the drift ramp: every
 * generation inherits the last one's mistakes, and the marks are the only
 * thing standing in the way.
 */
export const CompoundingErrors: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <DriftTrack
        width={1420}
        height={130}
        chunks={16}
        amount={0.92}
        delay={at(432.5)}
        stagger={7}
        checks={[3, 7, 11, 15]}
        label="each round of generated data trains the round after it"
      />
      <Phase
        from={at(434.0)}
        to={at(439.3)}
        style={{ justifyContent: "flex-end", paddingBottom: 230 }}
      >
        <Sub delay={at(434.2)} size={34} color={C.gray}>
          nothing breaks — it bends, slowly, in one direction
        </Sub>
      </Phase>
      <Phase
        from={at(439.3)}
        to={at(446.37)}
        style={{ justifyContent: "flex-end", paddingBottom: 230 }}
      >
        <Sub delay={at(439.8)} size={34} color={C.neon}>
          which is why the marks run through the whole pretraining, not after it
        </Sub>
      </Phase>
    </AbsoluteFill>
  );
};
