import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { ReliabilityDiagram } from "../../shared/ReliabilityDiagram";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { Scorecard, type ScorecardColumn } from "../../shared/Scorecard";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { PAD, Stage, Tag } from "../components/Stage";
import { M } from "../palette";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

const HEAD_TO_HEAD: [ScorecardColumn, ScorecardColumn] = [
  { label: "Jev", accent: M.jev },
  { label: "Jeeves", accent: M.jeeves },
];

// ── 221.59 · Out of domain, held out ─────────────────────────────
export const OutOfDomain: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <Stage>
      <ScoreDuel
        title="Out-of-domain · held out"
        sub="test data it never trained on"
        width={1620}
        labelWidth={320}
        barHeight={74}
        min={60}
        max={100}
        delay={r(221.8)}
        entries={[
          { label: "Jeeves", value: 88.9, display: "88.9%", accent: M.jeeves, at: r(225.7) },
          { label: "Jev", value: 85.7, display: "85.7%", accent: M.jev, at: r(228.4) },
          { label: "Kev", value: 82.2, display: "82.2%", accent: M.kev, tag: "inspired Jeeves", at: r(230.8) },
        ]}
        gap={{ a: 1, b: 0, label: "+3.2", at: r(230.1), color: C.neon }}
        lead={0}
        leadAt={r(227.4)}
      />
    </Stage>
  );
};

// ── 235.14 · PAWS: same words, different meaning ─────────────────
const Sentence: React.FC<{ parts: [string, string, string, string]; at: number; swapAt: number }> = ({
  parts,
  at,
  swapAt,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  const hot = ramp(frame, swapAt, 12);
  const word = (w: string) => (
    <span style={{ color: hot > 0.5 ? C.qwen : C.white, textShadow: hot > 0.5 ? textGlow(C.qwen, 0.6) : "none" }}>
      {w}
    </span>
  );
  return (
    <div
      style={{
        padding: "26px 44px",
        borderRadius: 20,
        background: `${C.panel}dd`,
        border: `2px solid ${C.gray}44`,
        fontFamily: F.bold,
        fontSize: 54,
        color: C.white,
        whiteSpace: "nowrap",
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      {parts[0]} {word(parts[1])} {parts[2]} {word(parts[3])}
    </div>
  );
};

export const Paws: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const same = ramp(frame, r(240.9), 12);
  const diff = ramp(frame, r(241.9), 12);
  return (
    <Stage style={{ flexDirection: "column", gap: 50 }}>
      <Tag color={C.neon} size={28} style={{ opacity: ramp(frame, r(235.3)) }}>
        where reasoning helps, the gap grows
      </Tag>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Sentence parts={["Flights from", "New York", "to", "Florida"]} at={r(239.1)} swapAt={r(240.9)} />
          <Sentence parts={["Flights from", "Florida", "to", "New York"]} at={r(239.4)} swapAt={r(240.9)} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: same }}>
            <Icon name="check" size={40} color={C.teal} />
            <Tag color={C.teal} size={26}>
              same words
            </Tag>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: diff }}>
            <Icon name="cross" size={40} color={C.danger} />
            <Tag color={C.danger} size={26}>
              not the same meaning
            </Tag>
          </div>
        </div>
      </div>
      <ScoreDuel
        title="PAWS"
        sub="paraphrase or not"
        width={1620}
        labelWidth={320}
        barHeight={66}
        delay={r(242.9)}
        entries={[
          { label: "Jev", value: 79, display: "79%", accent: M.jev, at: r(243.1) },
          { label: "Jeeves", value: 87.5, display: "87.5%", accent: M.jeeves, at: r(244.9) },
        ]}
        gap={{ a: 0, b: 1, label: "+8.5", at: r(246.1), color: C.neon }}
      />
    </Stage>
  );
};

// ── 246.88 · Perfect scores, and Jev Bench ───────────────────────
export const Perfect: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage style={{ flexDirection: "column", gap: 44 }}>
      <Tag color={C.gray} size={28} style={{ opacity: ramp(frame, r(247.0)) }}>
        head to head
      </Tag>
      <Scorecard
        width={1620}
        rowHeight={120}
        size={40}
        columns={HEAD_TO_HEAD}
        focus={2}
        focusAt={r(258.0)}
        rows={[
          {
            label: "Held-out rule structures",
            a: "88.5%",
            b: "100%",
            verdict: "loss",
            at: r(247.0),
            verdictAt: r(251.1),
          },
          {
            label: "Contrastive policies",
            a: "96.3%",
            b: "100%",
            verdict: "loss",
            at: r(252.3),
            verdictAt: r(253.9),
          },
          {
            label: "Jev Bench",
            sub: "231 public items",
            a: "86.6%",
            b: "93.5%",
            verdict: "loss",
            at: r(254.7),
            verdictAt: r(260.4),
          },
        ]}
      />
    </Stage>
  );
};

// ── 261.28 · The numbers stayed honest ───────────────────────────
const ErrorLine: React.FC<{ name: string; value: string; color: string; at: number }> = ({ name, value, color, at }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 12);
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 30, opacity: e, translate: `0px ${(1 - e) * 14}px` }}>
      <span style={{ fontFamily: F.bold, fontSize: 52, color, width: 230 }}>{name}</span>
      <span style={{ fontFamily: F.display, fontSize: 110, color, textShadow: textGlow(color, 0.6) }}>{value}</span>
    </div>
  );
};

export const StillHonest: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const unanswerable = r(268.6);
  return (
    <AbsoluteFill>
      <Phase from={0} to={unanswerable} style={{ padding: PAD }}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <ReliabilityDiagram
            bins={[0.02, 0.1, 0.19, 0.28, 0.39, 0.49, 0.58, 0.69, 0.79, 0.88]}
            to={[0.05, 0.14, 0.24, 0.35, 0.45, 0.55, 0.65, 0.74, 0.85, 0.94]}
            shiftAt={r(266.8)}
            size={520}
            delay={r(261.4)}
            stagger={2}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            <Tag color={C.neon} size={28} style={{ opacity: ramp(frame, r(261.4)) }}>
              the numbers stayed honest
            </Tag>
            <Tag color={C.gray} size={24} style={{ opacity: ramp(frame, r(263.1)) }}>
              calibration error · lower is better
            </Tag>
            <ErrorLine name="Jev" value="0.049" color={M.jev} at={r(265.3)} />
            <ErrorLine name="Jeeves" value="0.037" color={M.jeeves} at={r(267.0)} />
          </div>
        </div>
      </Phase>

      <Phase from={unanswerable} to={r(279.7)} style={{ padding: PAD }}>
        <ScoreDuel
          title="Unanswerable questions"
          sub="answered at ≥ 90% confidence · lower is better"
          width={1620}
          labelWidth={320}
          barHeight={74}
          min={0}
          max={10}
          delay={unanswerable + 2}
          entries={[
            { label: "Jev", value: 9, display: "≈ 9%", accent: M.jev, at: r(274.0) },
            { label: "Jeeves", value: 5.5, display: "5.5%", accent: M.jeeves, at: r(275.6) },
            { label: "Kev", value: 0, display: "never", accent: M.kev, at: r(277.2) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 279.46 · The loss ────────────────────────────────────────────
const Lesson: React.FC<{ icon: IconName; text: string; tag?: string; color: string; at: number }> = ({
  icon,
  text,
  tag,
  color,
  at,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "28px 36px",
        borderRadius: 22,
        background: `${C.panel}cc`,
        border: `2px solid ${color}88`,
        boxShadow: glow(color, 0.4 * e),
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
      }}
    >
      <Icon name={icon} size={54} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{text}</span>
      {tag ? (
        <Tag color={color} size={24} style={{ marginLeft: "auto" }}>
          {tag}
        </Tag>
      ) : null}
    </div>
  );
};

export const TheLoss: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage style={{ flexDirection: "column", gap: 44 }}>
      <Tag color={C.danger} size={28} style={{ opacity: ramp(frame, r(279.5)) }}>
        now the loss
      </Tag>
      <Scorecard
        width={1620}
        rowHeight={110}
        size={40}
        columns={HEAD_TO_HEAD}
        rows={[
          { label: "MMLU", a: "90%", b: "79%", verdict: "win", at: r(280.2), verdictAt: r(282.4) },
          { label: "MMLU-Pro", sub: "10-way", a: "84%", b: "74%", verdict: "win", at: r(283.4), verdictAt: r(285.4) },
        ]}
      />
      <div style={{ width: 1620, display: "flex", flexDirection: "column", gap: 20 }}>
        <Lesson icon="check" text="Thinking applies a rule" color={C.neon} at={r(286.0)} />
        <Lesson icon="cross" text="No facts it never learned" tag="9B params" color={C.danger} at={r(287.6)} />
      </div>
    </Stage>
  );
};

// ── 291.66 · One caveat ──────────────────────────────────────────
export const Caveat: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage style={{ flexDirection: "column", gap: 50 }}>
      <Tag color={C.qwen} size={30} style={{ opacity: ramp(frame, r(291.7)) }}>
        one caveat · outside Jev Bench
      </Tag>
      <Ledger
        width={1400}
        size={44}
        accent={C.teal}
        items={[
          { label: "Same items", sub: "different draws", at: r(294.3), state: "missing", missAt: r(294.9) },
          { label: "Same sources", sub: "shared pool", at: r(295.8), state: "have" },
          { label: "Sealed judge tier", sub: "Jev Bench", at: r(297.4), state: "missing", missAt: r(298.9) },
        ]}
      />
    </Stage>
  );
};
