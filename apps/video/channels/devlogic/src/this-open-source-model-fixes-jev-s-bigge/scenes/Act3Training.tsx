import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClipBand } from "../../shared/ClipBand";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { ReliabilityDiagram } from "../../shared/ReliabilityDiagram";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { CountUp, StatCard } from "../../shared/Stat";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { ThinkBudget } from "../../shared/ThinkBudget";
import { TrainingRun } from "../../shared/TrainingRun";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { PAD, Stage, Tag } from "../components/Stage";
import { M } from "../palette";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

const LOGOS = "yt-video-37";

// ── 142.46 · Two stages: supervised first ────────────────────────
export const TwoStages: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = ramp(frame, r(154.3), 18);
  const chain = ramp(frame, r(155.8), 22);
  const cells = 20;

  return (
    <Stage style={{ flexDirection: "column", gap: 64 }}>
      <StageRail
        width={1500}
        size={30}
        delay={r(143.0)}
        stagger={10}
        active={0}
        activeAt={r(145.0)}
        stages={[
          { label: "Supervised fine-tuning", sub: "stage 1" },
          { label: "Reinforcement learning", sub: "stage 2 · CISPO" },
        ]}
      />

      <div style={{ display: "flex", alignItems: "flex-end", gap: 110 }}>
        <StatCard
          value={<CountUp to={19126} delay={r(147.6)} duration={40} group />}
          label="questions"
          delay={r(147.6)}
          size={130}
        />
        <StatCard value="12" label="public datasets" delay={r(150.3)} size={130} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            paddingBottom: 30,
            opacity: ramp(frame, r(152.0), 14),
            translate: `0px ${(1 - ramp(frame, r(152.0), 14)) * 16}px`,
          }}
        >
          <span style={{ fontFamily: F.display, fontSize: 70, color: C.teal }}>+</span>
          <span style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>synthetic policy data</span>
        </div>
      </div>

      <div style={{ width: 1500, display: "flex", flexDirection: "column", gap: 18, opacity: split }}>
        <div style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: cells }, (_, i) => {
            const half = i < cells / 2;
            const lit = half && chain > i / (cells / 2);
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 56,
                  borderRadius: 8,
                  background: lit ? `${C.neon}` : `${C.panel}`,
                  border: `2px solid ${half ? C.neon : C.gray}55`,
                  boxShadow: lit ? glow(C.neon, 0.4) : "none",
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name="sparkle" size={36} color={C.neon} />
            <Tag color={C.neon} size={26}>
              half · with a reasoning chain from the base model
            </Tag>
          </div>
          <Tag color={C.gray} size={26}>
            half · answer only
          </Tag>
        </div>
      </div>
    </Stage>
  );
};

// ── 161.5 · CISPO: clip, don't drop ──────────────────────────────
// Importance ratios for one long chain: most near 1, a handful drifted far.
const WEIGHTS = [
  1.0, 0.94, 1.08, 1.4, 0.97, 1.02, 0.55, 1.05, 0.99, 1.12, 1.62, 0.96, 1.0, 1.04, 0.62, 0.98, 1.09, 1.01, 1.5, 0.93,
  1.03, 0.97, 1.35, 1.0, 0.9, 1.06, 0.5, 1.02, 0.99, 1.1, 1.45, 0.95, 1.0, 1.07,
];

export const Cispo: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bands = r(168.8);
  return (
    <AbsoluteFill>
      <Phase from={0} to={bands} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Tag color={C.gray} size={28} style={{ opacity: ramp(frame, r(161.6)) }}>
            the real engine
          </Tag>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 220,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.2),
              opacity: ramp(frame, r(163.1), 14),
              translate: `0px ${(1 - ramp(frame, r(163.1), 14)) * 30}px`,
            }}
          >
            CISPO
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 26,
              opacity: ramp(frame, r(165.0), 14),
            }}
          >
            <Tag color={C.white} size={30}>
              reinforcement learning
            </Tag>
            <span style={{ color: C.gray, fontSize: 30 }}>·</span>
            <Logo name="minimax" dir={LOGOS} size={64} plate delay={r(167.0)} />
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, opacity: ramp(frame, r(167.0)) }}>
              MiniMax
            </span>
            <Tag color={C.gray} size={26} style={{ opacity: ramp(frame, r(168.1)) }}>
              last year
            </Tag>
          </div>
        </div>
      </Phase>

      <Phase from={bands} to={r(178.2)} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 56 }}>
          <ClipBand
            weights={WEIGHTS}
            band={[0.8, 1.2]}
            mode="drop"
            applyAt={r(170.0)}
            label="Usual RL"
            sub="drifted → thrown away"
            countLabel="tokens learning"
            width={1640}
            height={250}
            delay={r(169.0)}
          />
          <ClipBand
            weights={WEIGHTS}
            band={[0.8, 1.2]}
            mode="clip"
            applyAt={r(172.7)}
            label="CISPO"
            sub="weight clipped · kept"
            countLabel="tokens learning"
            width={1640}
            height={250}
            accent={C.neon}
            delay={r(172.2)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 177.96 · The RL run ──────────────────────────────────────────
export const RlRun: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <Stage style={{ flexDirection: "column", gap: 56 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 120 }}>
        <StatCard
          value={<CountUp to={9992} delay={r(178.9)} duration={36} group />}
          label="questions"
          delay={r(178.9)}
          size={120}
        />
        <StatCard value="8" label="attempts per question" delay={r(181.2)} size={120} accent={C.teal} />
        <StatCard value="2,560" label="thinking tokens max" delay={r(183.7)} size={120} accent={C.qwen} />
      </div>
      <ThinkBudget
        chains={[1900, 2900, 1200, 2300, 3100, 1600, 2650, 900]}
        budget={2560}
        budgetLabel="2,560 tokens"
        budgetAt={r(184.6)}
        max={3200}
        growAt={r(181.4)}
        growDuration={60}
        source="1 question"
        sourceSub="8 attempts"
        width={1600}
        laneHeight={26}
        laneGap={10}
        delay={r(181.2)}
      />
    </Stage>
  );
};

// ── 186.82 · Stopping early, on purpose ──────────────────────────
const STOP = 402 / 624;
const rise = (x: number) => Math.sin((Math.min(x, STOP) / STOP) * (Math.PI / 2));

export const EarlyStop: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sharper = r(206.4);
  const worse = ramp(frame, r(208.4), 14);
  const breaks = ramp(frame, r(210.1), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={sharper} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Tag color={C.neon} size={28} style={{ opacity: ramp(frame, r(187.0)) }}>
            the most interesting decision
          </Tag>
          <TrainingRun
            planned={624}
            stop={402}
            plannedLabel="planned · 624 steps"
            stopLabel="stopped · step 402"
            runAt={r(190.3)}
            runDuration={r(193.6) - r(190.3)}
            width={1640}
            plotHeight={440}
            delay={r(189.5)}
            zone={{ label: "saturated", at: r(202.6) }}
            curves={[
              { label: "calibration", color: C.neon, f: (x) => 0.3 + 0.5 * rise(x) - (x > STOP ? 1.1 * (x - STOP) : 0), at: r(198.4) },
              { label: "dev score", color: C.white, f: (x) => 0.2 + 0.52 * rise(x) - (x > STOP ? 0.15 * (x - STOP) : 0), at: r(199.7) },
              { label: "certainty", color: M.jev, f: (x) => 0.18 + 0.78 * x, at: r(204.4) },
            ]}
          />
        </div>
      </Phase>

      <Phase from={sharper} to={r(213.2)} style={{ padding: PAD }}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <ReliabilityDiagram
            bins={[0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.74, 0.85, 0.94]}
            to={[0.02, 0.06, 0.11, 0.18, 0.26, 0.34, 0.43, 0.52, 0.62, 0.74]}
            shiftAt={r(208.4)}
            size={500}
            delay={sharper + 4}
            stagger={2}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
            <Tag color={C.gray} size={26} style={{ opacity: ramp(frame, sharper + 2) }}>
              more training buys
            </Tag>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                opacity: ramp(frame, r(207.3)),
              }}
            >
              <Icon name="target" size={54} color={C.white} />
              <span style={{ fontFamily: F.bold, fontSize: 60, color: C.white }}>a sharper model</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: worse }}>
              <Icon name="alert" size={54} color={C.danger} />
              <span style={{ fontFamily: F.bold, fontSize: 60, color: C.danger, textShadow: textGlow(C.danger, 0.5) }}>
                less honest numbers
              </span>
            </div>
            <div
              style={{
                marginTop: 16,
                padding: "18px 30px",
                borderRadius: 16,
                border: `2px solid ${C.danger}`,
                background: `${C.danger}14`,
                opacity: breaks,
                translate: `0px ${(1 - breaks) * 14}px`,
              }}
            >
              <Tag color={C.danger} size={26}>
                breaks what a Jev-style model is for
              </Tag>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 212.94 · Subscribe, then the scoreboard ──────────────────────
export const Subscribe: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const next = r(219.8);
  return (
    <AbsoluteFill>
      <Phase from={0} to={next} style={{ padding: PAD }}>
        <SubscribeCard delay={r(213.1)} pressAt={r(216.9)} />
      </Phase>
      <Phase from={next} to={r(221.9)} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
          <Tag color={C.gray} size={28} style={{ opacity: ramp(frame, next + 2) }}>
            now
          </Tag>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 150,
              color: C.white,
              textShadow: textGlow(C.neon, 0.5),
              opacity: ramp(frame, r(220.1), 12),
              translate: `0px ${(1 - ramp(frame, r(220.1), 12)) * 24}px`,
            }}
          >
            The scoreboard
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
