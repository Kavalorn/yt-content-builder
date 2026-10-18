import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { BarCompare } from "../../shared/BarCompare";
import { Icon } from "../../shared/Icons";
import { LineCompare, type CompareLine, type LineSide } from "../../shared/LineCompare";
import { ResendLadder } from "../../shared/ResendLadder";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FLASH, Mark, PRO } from "../components/Brand";
import { ClaimPair } from "../components/ClaimPair";
import { RateCard } from "../components/RateCard";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const SIDES: [LineSide, LineSide] = [
  { label: "V4.1 Flash", accent: FLASH, mark: <Mark name="deepseek" size={34} /> },
  { label: "V4 Pro", sub: "GA · 0813", accent: PRO },
];

const OUTPUT = (at: number, ratioAt?: number): CompareLine => ({
  label: "Output",
  sub: "per 1M tokens",
  a: 0.5,
  b: 8,
  aDisplay: "$0.50",
  bDisplay: "$8.00",
  ratio: "16×",
  ratioAt,
  at,
});

const INPUT = (at: number, ratioAt?: number): CompareLine => ({
  label: "Input",
  sub: "per 1M tokens",
  a: 0.1,
  b: 0.12,
  aDisplay: "$0.10",
  bDisplay: "$0.12",
  ratio: "1.2×",
  ratioColor: C.gray,
  ratioAt,
  at,
});

/** One line of the "half a bill" receipt. */
const BillLine: React.FC<{ label: string; at: number; known: boolean }> = ({ label, at, known }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "34px 40px",
        borderRadius: 18,
        border: known ? `2px solid ${FLASH}88` : `2px dashed ${C.gray}55`,
        background: known ? `${FLASH}10` : "transparent",
        boxShadow: known ? glow(FLASH, 0.4) : "none",
        opacity: p,
        translate: `0px ${(1 - p) * 20}px`,
      }}
    >
      <span style={{ fontFamily: F.bold, fontSize: 52, color: known ? C.white : C.gray }}>{label}</span>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 84,
          lineHeight: 1,
          color: known ? FLASH : C.gray,
          textShadow: known ? textGlow(FLASH, 0.9) : "none",
        }}
      >
        {known ? "16×" : "?"}
      </span>
    </div>
  );
};

// ── 68.98 · "Start with the price ..." ───────────────────────────────
export const RateCards: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(74.0);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut} style={{ gap: 36 }}>
        <Kicker delay={r(69.0)}>The bill · per 1M tokens</Kicker>
        <div style={{ width: 980, display: "flex", flexDirection: "column", gap: 26 }}>
          <BillLine label="Output" at={r(69.4)} known />
          <BillLine label="Input" at={r(72.4)} known={false} />
        </div>
      </Phase>

      <Phase from={cut} to={r(87.3) + 30} style={{ flexDirection: "row", gap: 70 }}>
        <RateCard
          name="V4.1 Flash"
          color={FLASH}
          tag="1017"
          at={r(74.0)}
          rates={[
            { label: "Input", price: "$0.10", at: r(75.4) },
            { label: "Output", price: "$0.50", at: r(78.2) },
          ]}
        />
        <RateCard
          name="V4 Pro"
          color={PRO}
          tag="GA · 0813"
          tagAt={r(82.6)}
          at={r(81.34)}
          rates={[
            { label: "Input", price: "$0.12", at: r(84.0) },
            { label: "Output", price: "$8.00", at: r(85.6) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 87.30 · "Now compare them line by line." ─────────────────────────
export const LineByLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <LineCompare
        sides={SIDES}
        delay={r(87.4)}
        lines={[OUTPUT(r(88.84), r(91.36)), INPUT(r(92.28), r(94.74))]}
        width={1600}
        barHeight={52}
      />
    </AbsoluteFill>
  );
};

// ── 97.22 · "So the real gap depends on ... reading, or writing." ─────
export const ReadOrWrite: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BalanceScale
        delay={r(97.3)}
        left={{
          label: "Reading",
          sub: "input · 1.2× gap",
          icon: "eye",
          accent: C.gray,
          weights: ["prompt", "files"],
          at: r(99.2),
        }}
        right={{
          label: "Writing",
          sub: "output · 16× gap",
          icon: "code",
          accent: FLASH,
          weights: ["answer", "reasoning", "reasoning", "reasoning"],
          at: r(103.2),
        }}
        weightEvery={9}
        tilt={0.9}
        tiltAt={r(104.6)}
        verdict="reasoning = output tokens"
        verdictAt={r(105.6)}
        width={1500}
        height={700}
      />
    </AbsoluteFill>
  );
};

// ── 108.16 · "A hundred million output tokens ..." ───────────────────
export const HundredMillion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(112.88);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut} style={{ gap: 70 }}>
        <Kicker delay={r(108.3)}>100M output tokens</Kicker>
        <div style={{ display: "flex", gap: 300 }}>
          <StatCard
            value={<CountUp to={50} prefix="$" delay={r(109.6)} duration={20} />}
            label="V4.1 Flash"
            accent={FLASH}
            delay={r(109.4)}
            size={200}
          />
          <StatCard
            value={<CountUp to={800} prefix="$" delay={r(111.3)} duration={22} />}
            label="V4 Pro"
            accent={PRO}
            delay={r(111.2)}
            size={200}
          />
        </div>
      </Phase>

      <Phase from={cut} to={r(119.2) + 30} style={{ gap: 64 }}>
        <Kicker delay={cut + 2}>$1 buys · output tokens</Kicker>
        <BarCompare
          width={1500}
          barHeight={78}
          delays={[r(114.4), r(117.0)]}
          items={[
            {
              label: "V4.1 Flash",
              value: 2000000,
              display: "2M tokens",
              accent: FLASH,
              mark: <Mark name="deepseek" size={40} />,
            },
            { label: "V4 Pro", value: 125000, display: "125K tokens", accent: PRO },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 119.20 · "There's a third line on the bill, too." ────────────────
export const CachedLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(127.42);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut} style={{ gap: 40 }}>
        <LineCompare
          sides={SIDES}
          delay={0}
          focus={2}
          focusAt={r(121.3)}
          width={1600}
          lines={[
            OUTPUT(4, 4),
            INPUT(10, 10),
            {
              label: "Cached input",
              sub: "already seen",
              a: 0.002,
              b: null,
              aDisplay: "$0.002",
              max: 0.12,
              at: r(121.3),
            },
          ]}
        />
      </Phase>

      <Phase from={cut} to={r(138.86) + 30} style={{ gap: 46 }}>
        <SpeedupBars
          legend={false}
          width={1500}
          rowHeight={110}
          rows={[
            {
              label: "Flash input",
              sub: "per 1M tokens",
              before: 0.1,
              after: 0.002,
              beforeLabel: "$0.10 fresh",
              afterLabel: "$0.002 cached",
              factor: "50×",
              at: r(127.5),
              collapseAt: r(128.4),
              focus: true,
            },
          ]}
        />
        <ResendLadder
          blocks={[
            { label: "system + tools", size: 3 },
            { label: "repo files", size: 4 },
          ]}
          history={{ label: "history so far", per: 1.4 }}
          fresh={{ label: "new step", size: 1 }}
          steps={8}
          stepAt={r(131.2)}
          stepEvery={7}
          cachedAt={r(135.58)}
          cacheRate={0.02}
          cachedLabel="cached · 1/50"
          meterLabel="billed"
          stepLabel="step"
          width={1500}
          height={500}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 138.86 · "The price is the easy part, though." ───────────────────
export const HardQuestion: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <ClaimPair
        claims={[
          { word: "Cheaper", state: "done", note: "on output", at: r(139.0) },
          { word: "Better", state: "open", note: "how?", at: r(141.6) },
        ]}
      />
      <IconHint at={r(142.6)} />
    </AbsoluteFill>
  );
};

/** Points at the next act: the answer is inside the model. */
const IconHint: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: p }}>
      <Icon name="layers" size={36} color={C.gray} />
      <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.gray, textTransform: "uppercase" }}>
        next · inside the model
      </span>
    </div>
  );
};
