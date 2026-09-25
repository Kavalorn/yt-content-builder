import { Chip } from "../../shared/Chip";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { C } from "../../shared/theme";
import { DuelStage } from "../components/DuelStage";
import { ASTRA, MIMO, OPUS, entry } from "../components/models";
import { RoundOpener } from "../components/RoundOpener";
import { rel, type SceneComponent } from "../timeline";

const KICKER = "Round 01 · Coding";

export const CodingRound: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <RoundOpener
      index="01"
      title="Coding"
      switchAt={r(80.6)}
      benches={[
        { label: "DeepSWE v1.1", sub: "long-horizon SWE" },
        { label: "ProgramBench", sub: "code generation" },
        { label: "MiMo Code Bench", sub: "Xiaomi in-house" },
      ]}
    />
  );
};

/** The flagship test, and a gap that is real but small — drawn on a 0–100
 * track so its size is seen, not just stated. */
export const DeepSwe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <DuelStage
      kicker={KICKER}
      footer={
        <>
          <Chip delay={r(89.0)} accent={C.teal}>
            long-horizon
          </Chip>
          <Chip delay={r(91.0)} accent={C.teal}>
            extended tasks
          </Chip>
          <Chip delay={r(103.6)} solid accent={ASTRA.accent}>
            GPT 6 Astra ahead
          </Chip>
        </>
      }
    >
      <ScoreDuel
        title="DeepSWE"
        sub="v1.1 · software engineering"
        entries={[entry(MIMO, 71.9, r(97.6)), entry(ASTRA, 74.0, r(94.8))]}
        gap={{ a: 0, b: 1, label: "−2.1", at: r(101.4) }}
        lead={1}
        leadAt={r(103.5)}
        delay={r(86.5)}
      />
    </DuelStage>
  );
};

/** A score with nobody across from it. The empty row stays on screen. */
export const ProgramBench: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <DuelStage
      kicker={KICKER}
      footer={
        <Chip delay={r(115.0)} accent={C.gray}>
          no head-to-head
        </Chip>
      }
    >
      <ScoreDuel
        title="ProgramBench"
        entries={[entry(MIMO, 26.5, r(110.8)), entry(ASTRA, null, r(113.8))]}
        delay={r(108.2)}
      />
    </DuelStage>
  );
};

/** Xiaomi's own test — the first row of the film MiMo takes. */
export const HomeTurf: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <DuelStage
      kicker={KICKER}
      footer={
        <>
          <Chip delay={r(123.4)} accent={C.teal}>
            real dev workflows
          </Chip>
          <Chip delay={r(133.5)} solid>
            MiMo ahead
          </Chip>
        </>
      }
    >
      <ScoreDuel
        title="MiMo Code Bench"
        sub="Xiaomi in-house"
        entries={[entry(MIMO, 63.2, r(127.3)), entry(ASTRA, 61.4, r(130.2))]}
        gap={{ a: 0, b: 1, label: "+1.8", at: r(131.8), color: C.neon }}
        lead={0}
        leadAt={r(133.5)}
        delay={r(119.2)}
      />
    </DuelStage>
  );
};

/** The whole chart: Opus 5 on top, and the row that matters is the one
 * underneath it — open weights above a closed frontier model. */
export const OpusLeads: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <DuelStage
      kicker={KICKER}
      footer={
        <Chip delay={r(149.4)} solid>
          open weights above a closed frontier model
        </Chip>
      }
    >
      <ScoreDuel
        title="MiMo Code Bench"
        sub="full chart"
        entries={[entry(OPUS, 68.6, r(142.0)), entry(MIMO, 63.2, r(140.2)), entry(ASTRA, 61.4, r(140.4))]}
        gap={{ a: 1, b: 2, label: "+1.8", at: r(146.4), color: C.neon }}
        lead={1}
        leadAt={r(144.5)}
        barHeight={58}
        delay={r(140.0)}
        stagger={4}
      />
    </DuelStage>
  );
};
