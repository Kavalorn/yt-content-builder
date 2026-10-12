import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Ledger } from "../../shared/Ledger";
import { PaddedInput } from "../../shared/PaddedInput";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { WinBoard } from "../../shared/WinBoard";
import { C, F, textGlow } from "../../shared/theme";
import { BENCHMARKS, SIDES, WHISPER, WHISTLE } from "../components/palette";
import { Pill } from "../components/Pill";
import { rel, type SceneComponent } from "../timeline";

/**
 * The full board, called tile by tile on the phrase that names each test —
 * five neon, then three amber — with the running tally above it landing on
 * 5 — 3 by itself, so the "not a clean sweep" line has nothing left to add.
 */
export const Scoreboard: SceneComponent = ({ start }) => {
  const r = rel(start);
  const calls = [213.0, 214.6, 217.6, 219.2, 224.4, 227.0, 230.2, 233.4];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(210.8)}>The scoreboard</Kicker>
      <div style={{ height: 40 }} />
      <WinBoard
        sides={SIDES}
        tally
        tallyAt={r(211.6)}
        delay={r(211.0)}
        stagger={3}
        tileWidth={400}
        tileHeight={180}
        contests={BENCHMARKS.map((b, i) => ({ ...b, at: r(calls[i]) }))}
      />
    </AbsoluteFill>
  );
};

/**
 * What makes the comparison fairer than most, as a checklist written down
 * on the line that says each item, and the one number that carries the most
 * weight — the utterance count — set large beside it.
 */
export const FairTest: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(238.8)}>How it was measured</Kicker>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <Ledger
          width={900}
          size={34}
          items={[
            { label: "Official runtime per model", at: r(242.0) },
            { label: "Default settings", at: r(243.7) },
            { label: "Whisper's text normalizers", sub: "for every error rate", at: r(245.7) },
            { label: "86,000+ utterances", at: r(249.4) },
            { label: "Leak check", sub: "audio checksums · speaker IDs", at: r(253.6) },
          ]}
        />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18, width: 560 }}>
          <div style={{ fontFamily: F.display, fontSize: 150, lineHeight: 1, color: C.white, textShadow: textGlow(WHISTLE, 0.8) }}>
            <CountUp to={86000} delay={r(249.4)} duration={36} group suffix="+" />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 3 }}>UTTERANCES SCORED</div>
          <div style={{ height: 30 }} />
          <Pill icon="shield" delay={r(252.0)} size={30}>
            no test audio in training
          </Pill>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Where Whisper's numbers come from: one model, two published checkpoints,
 * and the branch the scores were taken from lit on the line that names it.
 */
export const Caveat: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(260.0)} accent={WHISPER}>
        One caveat
      </Kicker>
      <div style={{ height: 70 }} />
      <BranchFork
        delay={r(262.0)}
        width={1500}
        height={440}
        nodeWidth={440}
        trunk={{ label: "Whisper base", sub: "authors' published scores", accent: WHISPER }}
        branches={[
          { label: "Multilingual", sub: "base · used here", accent: WHISPER },
          { label: "English-only", sub: "base.en · not used", accent: C.gray },
        ]}
        active={0}
        activeAt={r(265.0)}
      />
    </AbsoluteFill>
  );
};

/**
 * Time to first token as the work each model does before it answers:
 * Whisper base reads a full 30-second window for every clip, so its lanes
 * are all the same length; Whistle reads only the clip, so its lanes — and
 * the figures at their ends — grow with it.
 */
export const Speed: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(268.4)}>Time to first token</Kicker>
      <div style={{ height: 50 }} />
      <PaddedInput
        window={30}
        ticks={[0, 5, 10, 20, 30]}
        width={980}
        labelWidth={300}
        resultWidth={260}
        laneHeight={84}
        delay={r(268.6)}
        resultLabel="first token"
        lanes={[
          { label: "5 s clip", sub: "Whisper base", accent: WHISPER, clip: 5, padded: true, at: r(269.8), padAt: r(271.6) },
          { label: "10 s clip", sub: "Whisper base", accent: WHISPER, clip: 10, padded: true, at: r(270.1), padAt: r(271.9) },
          { label: "30 s clip", sub: "Whisper base", accent: WHISPER, clip: 30, padded: true, at: r(270.4) },
          { label: "5 s clip", sub: "Whistle", accent: WHISTLE, clip: 5, result: "5.9 ms", at: r(274.6), resultAt: r(276.7) },
          { label: "10 s clip", sub: "Whistle", accent: WHISTLE, clip: 10, result: "11.1 ms", at: r(275.0), resultAt: r(279.8) },
          { label: "30 s clip", sub: "Whistle", accent: WHISTLE, clip: 30, result: "36.3 ms", at: r(275.4), resultAt: r(281.6) },
        ]}
      />
      <div style={{ height: 40 }} />
      <Pill icon="mic" delay={r(283.6)} size={32} solid>
        short voice commands
      </Pill>
    </AbsoluteFill>
  );
};
