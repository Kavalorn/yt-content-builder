import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { ParamField } from "../../shared/ParamField";
import { Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Mono } from "../../shared/Type";
import { Reveal } from "../../shared/Reveal";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { FLASH, Mark, ModelChip, PRO } from "../components/Brand";
import { CaseFolder } from "../components/CaseFolder";
import { CoinTower } from "../components/CoinTower";
import { TrafficFeed } from "../components/TrafficFeed";
import { off, rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Floor both coin towers stand on, the coin step, and the two column centres. */
const FLOOR = 880;
const STEP = 26;
const FLASH_X = 590;
const PRO_X = 1330;

const PriceColumn: React.FC<{
  cx: number;
  chip: React.ReactNode;
  chipAt: number;
  price: string;
  priceAt: number;
  color: string;
  coins: number;
  coinsAt: number;
}> = ({ cx, chip, chipAt, price, priceAt, color, coins, coinsAt }) => (
  <div
    style={{
      position: "absolute",
      left: cx - 320,
      width: 640,
      bottom: 1080 - FLOOR,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
    }}
  >
    <Reveal delay={chipAt} y={14}>
      {chip}
    </Reveal>
    <Reveal delay={priceAt} y={24}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 150,
          lineHeight: 1.05,
          color,
          textShadow: textGlow(color, 1.1),
          marginTop: 10,
        }}
      >
        {price}
      </div>
    </Reveal>
    <Reveal delay={chipAt + 4} y={10}>
      <Mono size={22} style={{ letterSpacing: 3, textTransform: "uppercase", marginBottom: 30 }}>
        per 1M output tokens
      </Mono>
    </Reveal>
    <CoinTower coins={coins} at={coinsAt} accent={color} step={STEP} />
  </div>
);

// ── 0.00 · "Fifty cents." ──────────────────────────────────────────────
export const FiftyCents: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(5.4);
  const move = interpolate(frame, [split, split + 16], [1, 0], { ...clamp, easing: EASE_IO });
  const meter = interpolate(frame, [r(1.6), r(1.6) + 12, split - 8, split + 4], [0, 1, 1, 0], clamp);
  const fill = interpolate(frame, [r(1.7), r(4.6)], [0, 1], { ...clamp, easing: EASE });

  const bracketAt = r(9.66);
  const bracket = interpolate(frame, [bracketAt, bracketAt + 14], [0, 1], { ...clamp, easing: EASE });
  // Tower tops (CoinTower: face 67 + step 26 per extra coin + 16 rim).
  const flashTop = FLOOR - 67 - 16;
  const proTop = FLOOR - (67 + 15 * STEP + 16);

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 150,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          opacity: meter,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 5, color: C.gray, textTransform: "uppercase" }}>
          tokens written
        </span>
        <span style={{ fontFamily: F.bold, fontSize: 76, color: C.white }}>
          <CountUp to={1000000} delay={r(1.7)} duration={r(4.6) - r(1.7)} group />
        </span>
        <div style={{ width: 860, height: 10, borderRadius: 5, background: C.panel, overflow: "hidden" }}>
          <div style={{ width: `${fill * 100}%`, height: "100%", background: FLASH, boxShadow: glow(FLASH, 0.6) }} />
        </div>
      </div>

      {/* the 16× bracket between the two tower tops */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: bracket }}>
        <line x1={FLASH_X + 115} x2={960} y1={flashTop} y2={flashTop} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="8 10" />
        <line x1={960} x2={PRO_X - 115} y1={proTop} y2={proTop} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="8 10" />
        <line
          x1={960}
          x2={960}
          y1={flashTop}
          y2={flashTop - (flashTop - proTop) * bracket}
          stroke={FLASH}
          strokeWidth={4}
          style={{ filter: `drop-shadow(0 0 6px ${FLASH})` }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 960 - 110,
          width: 220,
          top: (flashTop + proTop) / 2 - 70,
          height: 140,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 24,
          background: C.bgDeep,
          border: `2px solid ${FLASH}`,
          boxShadow: glow(FLASH, 0.9),
          fontFamily: F.bold,
          fontSize: 104,
          color: FLASH,
          textShadow: textGlow(FLASH, 1),
          opacity: interpolate(frame, [bracketAt + 8, bracketAt + 16], [0, 1], clamp),
          translate: `0px ${interpolate(frame, [bracketAt + 8, bracketAt + 18], [18, 0], { ...clamp, easing: EASE })}px`,
        }}
      >
        16×
      </div>

      <div style={{ position: "absolute", inset: 0, translate: `${move * (960 - FLASH_X)}px 0px` }}>
        <PriceColumn
          cx={FLASH_X}
          chip={<ModelChip name="V4.1 Flash" color={FLASH} size={42} delay={r(1.52)} />}
          chipAt={r(1.52)}
          price="$0.50"
          priceAt={r(0.5)}
          color={FLASH}
          coins={1}
          coinsAt={r(0.6)}
        />
      </div>
      <PriceColumn
        cx={PRO_X}
        chip={<ModelChip name="V4 Pro" color={PRO} size={42} delay={r(5.4)} />}
        chipAt={r(5.4)}
        price="$8.00"
        priceAt={r(5.6)}
        color={PRO}
        coins={16}
        coinsAt={r(5.7)}
      />
    </AbsoluteFill>
  );
};

// ── 11.24 · "And DeepSeek says the cheap one is the better model." ─────
export const CheapIsBetter: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Mark name="deepseek" size={86} delay={r(11.3)} />
        <Reveal delay={r(14.6)} y={12}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "14px 26px",
              borderRadius: 14,
              background: C.panelSoft,
              border: `1px solid ${FLASH}55`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 26, color: FLASH }}>deepseek-flash</span>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>· 1017</span>
          </div>
        </Reveal>
        <Reveal delay={r(17.3)} y={12}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Icon name="clock" size={34} color={C.gray} />
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 2, color: C.gray }}>OCT 17, 2026</span>
          </div>
        </Reveal>
      </div>

      <ClaimCard
        delay={r(11.5)}
        width={1340}
        size={86}
        source="DeepSeek · model description"
        headline={
          <span>
            <span style={{ color: FLASH, textShadow: textGlow(FLASH, 0.8) }}>V4.1 Flash</span>
            <span style={{ color: C.white }}> &gt; </span>
            <span style={{ color: PRO }}>V4 Pro</span>
          </span>
        }
        status="reported"
        statusLabel="self-reported"
        statusAt={r(19.0)}
      />

      <ChipRow
        items={["Performance", "Speed", "Task completion time"]}
        delay={r(20.9)}
        stagger={off(0.85)}
        size={34}
      />
    </AbsoluteFill>
  );
};

// ── 24.94 · "It's not a stripped-down copy, either." ──────────────────
export const NotStripped: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(32.12);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut} style={{ gap: 56 }}>
        <Kicker delay={r(25.1)}>V4.1 Flash · spec sheet</Kicker>
        <div style={{ display: "flex", gap: 40 }}>
          <FeatureCard
            icon={<Icon name="layers" size={64} color={FLASH} />}
            title="Context window"
            value="1M tokens"
            sub="1,048,576"
            delay={r(27.06)}
            width={500}
            height={420}
          />
          <FeatureCard
            icon={<Icon name="image" size={64} color={FLASH} />}
            title="Input"
            value="Text + image"
            sub="native vision"
            delay={r(29.0)}
            width={500}
            height={420}
          />
          <FeatureCard
            icon={<Icon name="terminal" size={64} color={FLASH} />}
            title="Agents"
            value="Tool calls"
            sub="function calling"
            delay={r(30.9)}
            width={500}
            height={420}
          />
        </div>
      </Phase>

      <Phase from={cut} to={r(38.12) + 30} style={{ gap: 40 }}>
        <div style={{ display: "flex", gap: 260, alignItems: "flex-end" }}>
          <StatCard value="552B" label="parameters stored" accent={C.white} delay={r(32.6)} size={120} />
          <StatCard value="16B" label="awake per written token" accent={FLASH} delay={r(35.6)} size={120} />
        </div>
        <ParamField
          cells={552}
          cols={46}
          cell={18}
          gap={5}
          active={16}
          routeAt={r(35.6)}
          rerouteEvery={10}
          delay={r(32.4)}
          revealOver={24}
          seed="flash-552"
        />
        <Mono delay={r(33.4)} size={20} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
          1 cell = 1B parameters
        </Mono>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 38.12 · "And it's already busy." ─────────────────────────────────
export const AlreadyBusy: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Kicker delay={r(38.2)}>Apps sending it work</Kicker>
      <TrafficFeed
        delay={r(38.2)}
        flowAt={r(38.3)}
        focus={0}
        focusAt={r(41.6)}
        focusTag="#1 by tokens sent"
        sources={[
          {
            weight: 1,
            node: (
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <Mark name="claude" size={46} delay={r(41.6)} />
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Claude Code</span>
              </div>
            ),
          },
          { weight: 0.56 },
          { weight: 0.42 },
          { weight: 0.36 },
          { weight: 0.25 },
        ]}
        target={<ModelChip name="V4.1 Flash" color={FLASH} size={40} delay={r(38.4)} />}
      />
    </AbsoluteFill>
  );
};

// ── 43.22 · "A Flash model, outrunning the Pro, for pocket change." ─────
const Star: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const on = interpolate(frame, [at, at + 6], [0, 1], clamp);
  const pulse = on > 0 ? 0.65 + 0.35 * Math.sin((frame - at) / 4) : 0;
  return (
    <span
      style={{
        color: on > 0.5 ? C.qwen : `${C.gray}88`,
        textShadow: on > 0.5 ? textGlow(C.qwen, 0.6 + pulse) : "none",
        verticalAlign: "super",
        fontSize: "0.6em",
        marginLeft: 6,
      }}
    >
      *
    </span>
  );
};

export const FinePrint: SceneComponent = ({ start }) => {
  const r = rel(start);
  const star = r(46.28);
  const lines = [
    "* Faster and better than V4 Pro: according to DeepSeek.",
    "* 16× applies to output tokens. Input is priced separately.",
    "* Independent results may differ. Read before deploying an agent.",
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Reveal delay={r(43.3)} y={30}>
        <div
          style={{
            width: 1420,
            padding: "64px 80px",
            boxSizing: "border-box",
            borderRadius: 30,
            background: `linear-gradient(135deg, ${C.panel}, ${C.bg})`,
            border: `2px solid ${FLASH}66`,
            boxShadow: glow(FLASH, 0.6),
            display: "flex",
            flexDirection: "column",
            gap: 30,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 34, fontFamily: F.bold, fontSize: 120, lineHeight: 1 }}>
            <span style={{ color: FLASH, textShadow: textGlow(FLASH, 1) }}>Flash</span>
            <span style={{ color: C.gray, fontSize: 90 }}>›››</span>
            <span style={{ color: PRO }}>
              Pro
              <Star at={star} />
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 26, fontFamily: F.bold, fontSize: 72 }}>
            <span style={{ color: C.white }}>
              for 1/16 the price
              <Star at={star + 6} />
            </span>
          </div>
        </div>
      </Reveal>

      <div style={{ width: 1420, display: "flex", flexDirection: "column", gap: 12 }}>
        {lines.map((l, i) => (
          <Reveal key={l} delay={r(47.2) + i * 8} y={8}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 0.5 }}>{l}</span>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── 50.36 · "So let's read the fine print." ──────────────────────────
export const ThreeFolders: SceneComponent = ({ start }) => {
  const r = rel(start);
  const focus = r(63.32);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={r(50.5)}>The fine print</Kicker>
      <div style={{ display: "flex", gap: 56, alignItems: "flex-end" }}>
        <CaseFolder index="01" title="The bill" icon="dollar" teaser="16× → ?" at={r(52.12)} dimAt={focus} />
        <CaseFolder
          index="02"
          title="The architecture"
          icon="layers"
          teaser="less compute, better?"
          at={r(56.52)}
          dimAt={focus}
        />
        <CaseFolder
          index="03"
          title="The benchmarks"
          icon="chart"
          teaser="independent scores"
          at={r(61.2)}
          alertAt={r(64.4)}
          alertLabel="see this first"
        />
      </div>
    </AbsoluteFill>
  );
};
