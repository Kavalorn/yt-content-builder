import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { DriftTrack } from "../../shared/DriftTrack";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { ParagraphStack } from "../../shared/ParagraphStack";
import { Beat } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { TimeRuler } from "../../shared/TimeRuler";
import { Mono } from "../../shared/Type";
import { Reveal } from "../../shared/Reveal";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, drift, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * The act's running skeleton: two numbered slots that fill in as each
 * mechanism is named. Reused (redrawn from scratch, slot 01 already lit) in
 * `ContextWindow` so the two mechanisms read as one running list rather than
 * two disconnected facts.
 */
const Slot: React.FC<{
  index: string;
  label?: string;
  delay?: number;
  labelDelay?: number;
  accent?: string;
}> = ({ index, label, delay = 0, labelDelay, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const lineW = interpolate(frame, [delay, delay + 24], [0, 340], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const labelP = label
    ? interpolate(
        frame,
        [labelDelay ?? delay, (labelDelay ?? delay) + 16],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
      )
    : 0;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: enter }}>
      <span style={{ fontFamily: F.bold, fontSize: 50, color: accent, opacity: 0.55 }}>
        {index}
      </span>
      <div style={{ width: lineW, height: 2, background: `${accent}55` }} />
      {label ? (
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 38,
            letterSpacing: 3,
            color: accent,
            textShadow: labelP > 0.4 ? textGlow(accent) : "none",
            opacity: labelP,
            translate: `${(1 - labelP) * -14}px 0px`,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
};

// ── 2.1 · Training data ─────────────────────────────────────────────

export const TrainingData: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120, gap: 56 }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 22, alignSelf: "flex-start" }}>
        <Slot index="01" label="TRAINING DATA" delay={0} labelDelay={t(66.01)} />
        <Slot index="02" delay={t(63.59)} accent={C.gray} />
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 90 }}>
        <StatCard
          value={<CountUp to={1.11} decimals={2} suffix="s" delay={t(68.29)} />}
          label="shortest clip"
          accent={C.gray}
          size={48}
          delay={t(68.29)}
        />
        <StatCard
          value={<CountUp to={6.57} decimals={2} suffix="s" delay={t(68.29) + 6} duration={40} />}
          label="average clip"
          accent={C.neon}
          size={140}
          delay={t(68.29) + 6}
        />
        <StatCard
          value={<CountUp to={10.1} decimals={2} suffix="s" delay={t(68.29) + 12} />}
          label="longest clip"
          accent={C.gray}
          size={48}
          delay={t(68.29) + 12}
        />
      </div>

      <Mono delay={t(72.19)} size={24}>
        LJ Speech Dataset · 13,100 clips · public domain
      </Mono>
    </AbsoluteFill>
  );
};

// ── 2.2 · One breath at a time ──────────────────────────────────────

export const OneBreathAtATime: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const collapseAt = t(82.55);
  const stampAt = t(83.11);
  const arrowIn = interpolate(frame, [collapseAt, collapseAt + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120, gap: 48 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <StatCard
          value={<CountUp to={26.2} decimals={1} suffix=" min" duration={36} />}
          label="raw source audio"
          accent={C.neon}
          size={104}
          delay={0}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            opacity: arrowIn,
          }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 28, color: C.qwen, letterSpacing: 2 }}>
            <CountUp to={175} decimals={0} prefix="×" delay={stampAt} duration={20} />
          </span>
          <span style={{ fontFamily: F.bold, fontSize: 64, color: C.gray, lineHeight: 1 }}>
            ›
          </span>
        </div>

        <StatCard
          value={<CountUp to={8.98} decimals={2} suffix=" s" delay={collapseAt} duration={30} />}
          label="what the model trains on"
          accent={C.qwen}
          size={104}
          delay={collapseAt}
        />
      </div>

      <Mono delay={stampAt} size={24}>
        Emilia · arXiv:2501.15907 · Table II
      </Mono>
    </AbsoluteFill>
  );
};

// ── 2.3 · Context window ────────────────────────────────────────────

export const ContextWindow: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110, gap: 46 }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 22, alignSelf: "flex-start" }}>
        <Slot index="01" label="TRAINING DATA" delay={0} labelDelay={0} />
        <Slot index="02" label="CONTEXT WINDOW" delay={0} labelDelay={t(86.51) + 8} />
      </div>

      <div style={{ display: "flex", gap: 50 }}>
        <FeatureCard
          icon={<Icon name="sliders" size={40} color={C.qwen} />}
          title="Audio tokenizer"
          value="24,000 Hz → 7.5 Hz"
          sub="a 3,200× downsample before a single token is spent"
          accent={C.qwen}
          delay={t(88.19)}
          width={600}
        />
        <FeatureCard
          icon={<Icon name="clock" size={40} color={C.neon} />}
          title="Context budget"
          value="32K → ~45 min"
          sub="even after the compression, that is the ceiling"
          accent={C.neon}
          delay={t(88.19) + 14}
          width={600}
        />
      </div>

      <TimeRuler
        seconds={2700}
        width={1250}
        height={70}
        accent={C.neon}
        delay={t(88.19) + 40}
      />

      <Mono delay={t(88.19) + 50} size={24}>
        microsoft/VibeVoice · docs/vibevoice-tts.md
      </Mono>
    </AbsoluteFill>
  );
};

// ── 2.4 · Quietly splits ────────────────────────────────────────────

/** Ref clip redrawn from scratch for every chunk — the repetition itself is
 * the argument, so three near-identical rows read better than one. */
const RereadRows: React.FC<{ delay: number }> = ({ delay }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
    {[1, 2, 3].map((n, i) => (
      <FlowChain
        key={n}
        compact
        nodeWidth={190}
        stagger={8}
        delay={delay + i * 26}
        nodes={[
          { label: "ref.wav", accent: C.neon },
          { label: `chunk ${n}`, accent: C.qwen },
          { label: `guess ${n}`, accent: C.qwen },
        ]}
      />
    ))}
  </div>
);

export const QuietlySplits: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 110,
        gap: 74,
      }}
    >
      <ParagraphStack
        cuts={[
          { at: 0.18, kind: "mid", delay: 0 },
          { at: 0.47, kind: "mid", delay: 8 },
          { at: 0.76, kind: "mid", delay: 16 },
        ]}
        delay={0}
        width={1500}
        height={220}
      />
      <RereadRows delay={t(100.17)} />
    </AbsoluteFill>
  );
};

// ── 2.5 · The error walks ───────────────────────────────────────────

const GUESS_OFFSETS = [
  { x: -34, y: -18 },
  { x: 22, y: -30 },
  { x: 40, y: 14 },
  { x: -10, y: 36 },
  { x: -46, y: 10 },
  { x: 14, y: -4 },
];

/** Six guesses at the same voice: close together, none on the bullseye. */
const GuessCluster: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "relative", width: 320, height: 320 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="target" size={160} color={C.neon} strokeWidth={1.2} />
      </div>
      {GUESS_OFFSETS.map((o, i) => {
        const d = i * 9;
        const p = interpolate(frame, [d, d + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const color = drift(0.12 + i * 0.05);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 160 + o.x - 9,
              top: 160 + o.y - 9,
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: color,
              boxShadow: `0 0 14px ${color}aa`,
              opacity: p,
              scale: interpolate(p, [0, 1], [0.4, 1], { output: "perceptual-scale" }),
            }}
          />
        );
      })}
    </div>
  );
};

const CLIFF = [8, 70, 92, 40, 14, 6];
const SLOPE = [6, 18, 30, 44, 60, 78];

/** Two schematic curves, no axis numbers (honesty constraint — see
 * FACT-CHECK.md "Not independently verified"). The cliff is a discarded
 * hypothesis, not a measured failure, so it is greyed and struck, never
 * `C.danger` — that colour is spent elsewhere in this film. */
const CliffVsSlope: React.FC<{ strikeAt: number }> = ({ strikeAt }) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [0, 70], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const struck = interpolate(frame, [strikeAt, strikeAt + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const w = 760;
  const h = 300;
  const n = CLIFF.length;
  const x = (i: number) => (i / (n - 1)) * w;
  const y = (v: number) => h - (v / 100) * h;
  const shown = Math.max(2, Math.ceil(draw * n));
  const path = (vals: number[]) =>
    vals
      .slice(0, shown)
      .map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`)
      .join(" ");

  return (
    <div style={{ position: "relative", width: w, height: h }}>
      <svg width={w} height={h} style={{ overflow: "visible" }}>
        <path
          d={path(CLIFF)}
          fill="none"
          stroke={C.gray}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ opacity: 1 - struck * 0.65 }}
        />
        <path
          d={path(SLOPE)}
          fill="none"
          stroke={C.qwen}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 12px ${C.qwen}88)` }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: -10,
          right: -10,
          top: h * 0.26,
          height: 4,
          background: C.gray,
          transform: "rotate(-8deg)",
          transformOrigin: "center",
          opacity: struck,
          boxShadow: `0 0 10px ${C.gray}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: -44,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 2,
          color: C.gray,
        }}
      >
        cliff
      </div>
      <div
        style={{
          position: "absolute",
          right: 0,
          bottom: -40,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 2,
          color: C.qwen,
        }}
      >
        slope
      </div>
    </div>
  );
};

/** Many small guesses stitched into one heard result — the seamed row
 * collapses to the same unified bar act 1 ended on, discretely (rule 5). */
const ResolveTrack: React.FC<{ switchAt: number }> = ({ switchAt }) => {
  const frame = useCurrentFrame();
  return (
    <DriftTrack
      chunks={16}
      unified={frame >= switchAt}
      seams={frame < switchAt}
      width={1420}
      height={140}
      delay={0}
    />
  );
};

export const ErrorWalks: SceneComponent = ({ start }) => {
  const t = rel(start);
  const bStart = t(108.59);
  const cStart = t(114.49);
  const switchAt = t(115.71) - cStart;
  const sceneEnd = t(121.05);

  return (
    <>
      <Beat from={0} duration={bStart}>
        <GuessCluster />
      </Beat>
      <Beat from={bStart} duration={cStart - bStart}>
        <CliffVsSlope strikeAt={t(111.95) - bStart} />
      </Beat>
      <Beat from={cStart} duration={sceneEnd - cStart}>
        <ResolveTrack switchAt={switchAt} />
      </Beat>
    </>
  );
};

// ── 2.6 · Subscribe, then the tease ─────────────────────────────────

const SubscribeCard: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <Reveal delay={4} y={20}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 150,
            height: 150,
            objectFit: "contain",
            filter: `drop-shadow(0 0 30px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 34 }} />

      <Reveal delay={22} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "22px 46px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={34} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.neon, letterSpacing: 1 }}>
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <Reveal delay={40} y={14}>
        <Waveform
          width={620}
          height={56}
          bars={48}
          color={C.neon}
          amplitude={0.4}
          speed={0.9}
          seed="act2-subscribe"
        />
      </Reveal>
    </div>
  );
};

/** A single unbroken bar and an unreadable name-shaped silhouette behind
 * it — shape only, no letters, so act 3 gets to do the naming. */
const SilhouetteFix: React.FC<{ nameAt: number }> = ({ nameAt }) => {
  const frame = useCurrentFrame();
  const barIn = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const nameIn = interpolate(frame, [nameAt, nameAt + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", gap: 14, opacity: nameIn * 0.6, filter: "blur(16px)" }}>
        {[120, 70, 96, 60, 140].map((width, i) => (
          <div
            key={i}
            style={{ width, height: 64, borderRadius: 14, background: C.gray }}
          />
        ))}
      </div>
      <div style={{ opacity: barIn }}>
        <DriftTrack unified seams={false} from={C.neon} to={C.neon} width={1420} height={140} delay={0} />
      </div>
    </div>
  );
};

export const SubscribeAndTease: SceneComponent = ({ start }) => {
  const t = rel(start);
  const cut = t(125.43);
  const nameAt = t(128.69) - cut;
  const sceneEnd = t(130.44);

  return (
    <>
      <Beat from={0} duration={cut}>
        <SubscribeCard />
      </Beat>
      <Beat from={cut} duration={sceneEnd - cut}>
        <SilhouetteFix nameAt={nameAt} />
      </Beat>
    </>
  );
};
