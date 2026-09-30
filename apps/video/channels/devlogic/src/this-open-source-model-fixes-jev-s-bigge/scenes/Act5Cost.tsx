import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Cascade, type CascadeNode } from "../../shared/Cascade";
import { DraftVerify } from "../../shared/DraftVerify";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { LatencyTail } from "../../shared/LatencyTail";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Scorecard } from "../../shared/Scorecard";
import { StatCard } from "../../shared/Stat";
import { ThinkBudget } from "../../shared/ThinkBudget";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ProbBars } from "../components/ProbBars";
import { PAD, Stage, Tag } from "../components/Stage";
import { M } from "../palette";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

const LOGOS = "yt-video-37";

/** A rounded pill: icon, a word, its colour. */
const Pill: React.FC<{ icon: IconName; text: string; color: string; at: number; size?: number }> = ({
  icon,
  text,
  color,
  at,
  size = 44,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "22px 38px",
        borderRadius: 999,
        background: `${C.panel}dd`,
        border: `2px solid ${color}`,
        boxShadow: glow(color, 0.5 * e),
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={size} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: size, color: C.white }}>{text}</span>
    </div>
  );
};

// ── 300.5 · Thinking costs time ──────────────────────────────────
export const PriceOfThinking: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage style={{ flexDirection: "column", gap: 50 }}>
      <Tag color={C.qwen} size={28} style={{ opacity: ramp(frame, r(301.1)) }}>
        thinking has a price · you pay in time
      </Tag>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Panel delay={r(304.1)} accent={C.teal} width={480} padding={44}>
          <Tag color={C.gray} size={24}>
            no thinking
          </Tag>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 140,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
              margin: "16px 0",
              opacity: ramp(frame, r(306.6)),
            }}
          >
            ⅓ s
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: ramp(frame, r(308.1)) }}>
            <Icon name="gpu" size={40} color={C.teal} />
            <Tag color={C.teal} size={24}>
              one H100
            </Tag>
          </div>
        </Panel>
        <LatencyTail
          width={1100}
          height={460}
          percentile={0.9}
          avgLabel="median 3.3 s"
          tailLabel="1 in 10 · 17 s+"
          avgAt={r(310.8)}
          tailAt={r(312.9)}
          axisLabel="full thinking · seconds per request"
          tailColor={C.qwen}
          delay={r(309.7)}
        />
      </div>
    </Stage>
  );
};

// ── 316.48 · Two knobs ───────────────────────────────────────────
export const TwoKnobs: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const skip = ramp(frame, r(321.9), 14);
  return (
    <Stage style={{ flexDirection: "column", gap: 44 }}>
      <Tag color={C.neon} size={30} style={{ opacity: ramp(frame, r(316.6)) }}>
        two knobs
      </Tag>
      <div style={{ display: "flex", alignItems: "stretch", gap: 40 }}>
        <Panel delay={r(318.2)} accent={C.neon} width={880} padding={40}>
          <Tag color={C.neon} size={26} style={{ marginBottom: 26 }}>
            1 · cap each chain
          </Tag>
          <ThinkBudget
            chains={[1700, 900, 2300, 1300, 600]}
            budget={2560}
            max={2800}
            capTo={768}
            capToLabel="cap"
            capAt={r(319.4)}
            growAt={r(318.4)}
            growDuration={24}
            width={800}
            laneHeight={28}
            laneGap={14}
            delay={r(318.2)}
          />
        </Panel>
        <Panel delay={r(321.4)} accent={C.teal} width={740} padding={40}>
          <Tag color={C.teal} size={26} style={{ marginBottom: 26 }}>
            2 · skip when confident
          </Tag>
          <ProbBars
            width={660}
            labelWidth={190}
            barHeight={40}
            size={30}
            rows={[
              { label: "billing", p: 0.95, lit: true, at: r(323.4) },
              { label: "returns", p: 0.03, at: r(323.5) },
              { label: "shipping", p: 0.01, at: r(323.6) },
              { label: "other", p: 0.01, at: r(323.7) },
            ]}
          />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginTop: 30,
              opacity: ramp(frame, r(324.5)),
            }}
          >
            <Icon name="bolt" size={40} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>answer now</span>
            <span
              style={{
                position: "relative",
                fontFamily: F.bold,
                fontSize: 38,
                color: C.gray,
                marginLeft: 16,
              }}
            >
              thinking
              <span
                style={{
                  position: "absolute",
                  left: -4,
                  right: -4,
                  top: "54%",
                  height: 4,
                  background: C.danger,
                  transformOrigin: "left center",
                  scale: `${skip} 1`,
                }}
              />
            </span>
          </div>
        </Panel>
      </div>
    </Stage>
  );
};

// ── 326.46 · What the knobs cost ─────────────────────────────────
export const Tradeoff: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tuned = r(331.5);
  return (
    <AbsoluteFill>
      <Phase from={0} to={tuned} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Tag color={C.gray} size={28} style={{ opacity: ramp(frame, r(326.5)) }}>
            325 dev questions
          </Tag>
          <StatCard value="82.5%" label="full thinking" delay={r(329.4)} size={200} />
        </div>
      </Phase>

      <Phase from={tuned} to={r(343.8)} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
          <div style={{ display: "flex", gap: 30 }}>
            <Pill icon="sliders" text="cap at 768 tokens" color={C.neon} at={r(331.7)} size={38} />
            <Pill icon="bolt" text="skip above 90% confidence" color={C.teal} at={r(334.9)} size={38} />
          </div>
          <Scorecard
            width={1620}
            rowHeight={104}
            size={40}
            columns={[
              { label: "full thinking", accent: C.white },
              { label: "both knobs", accent: C.neon },
            ]}
            rows={[
              { label: "Accuracy", a: "82.5%", b: "80.6%", verdict: "win", at: r(337.6), verdictAt: r(338.6) },
              { label: "Median wait", a: "3.3 s", b: "2 s", verdict: "loss", at: r(339.2), verdictAt: r(340.0) },
              { label: "Slow tail", sub: "1 in 10", a: "17 s+", b: "< 6 s", verdict: "loss", at: r(340.5), verdictAt: r(341.6) },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 343.56 · The diffusion drafter ───────────────────────────────
export const Drafter: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage style={{ flexDirection: "column", gap: 56 }}>
      <Tag color={C.neon} size={28} style={{ opacity: ramp(frame, r(343.7)) }}>
        speed · a diffusion drafter
      </Tag>
      <DraftVerify
        rounds={[{ accept: 4 }, { accept: 2 }, { accept: 4 }]}
        k={4}
        words={["The", "order", "never", "arrived", ",", "so", "the", "customer", "wants", "a", "refund"]}
        misses={["returned", "later", "shipped"]}
        draftLabel="drafter · 4 at a time"
        verifyLabel="Jeeves checks"
        outputLabel="output"
        at={r(346.0)}
        every={48}
        width={1660}
        chip={124}
        delay={r(344.8)}
      />
      <BarCompare
        width={1660}
        max={176}
        barHeight={50}
        delays={[r(350.8), r(352.2)]}
        items={[
          { label: "one chain · without drafter", value: 109, display: "109 tokens/s", accent: C.gray },
          { label: "one chain · with drafter", value: 176, display: "176 tokens/s", accent: C.neon },
        ]}
      />
    </Stage>
  );
};

// ── 355.08 · A drop-in ───────────────────────────────────────────
export const DropIn: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const needs = r(365.5);
  return (
    <Stage style={{ flexDirection: "column", gap: 50 }}>
      <div
        style={{
          fontFamily: F.display,
          fontSize: 96,
          color: C.white,
          opacity: ramp(frame, r(355.2)),
          translate: `0px ${(1 - ramp(frame, r(355.2))) * 20}px`,
        }}
      >
        A <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>drop-in</span> for Jev
      </div>
      <div style={{ display: "flex", gap: 34 }}>
        <FeatureCard
          icon={<Icon name="repeat" size={58} color={C.neon} />}
          title="Request format"
          value="same"
          sub="as Jev"
          delay={r(356.6)}
          width={500}
        />
        <FeatureCard
          icon={<Logo name="python" dir={LOGOS} size={58} delay={r(358.4)} />}
          title="Python SDK"
          value="swap"
          sub="replaces Jev’s SDK"
          delay={r(358.4)}
          width={500}
        />
        <FeatureCard
          icon={<Icon name="layers" size={58} color={C.neon} />}
          title="One call"
          value="3 types"
          sub="yes/no · multiple choice · rating"
          delay={r(360.8)}
          width={500}
        />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Tag color={C.gray} size={26} style={{ opacity: ramp(frame, needs) }}>
          you need
        </Tag>
        <Pill icon="gpu" text="CUDA GPU" color={C.teal} at={r(366.0)} size={38} />
        <Pill icon="bolt" text="Hopper · fast FP8 kernel" color={M.big} at={r(367.3)} size={38} />
      </div>
    </Stage>
  );
};

// ── 371.0 · The verdict ──────────────────────────────────────────
const CASCADE = {
  input: { label: "Tickets", sub: "incoming", icon: "chat" },
  first: { label: "Jev", sub: "classifier", icon: "bolt", accent: M.jev },
  backup: { label: "Big LLM", sub: "reasoning · standby", icon: "sparkle", accent: M.big },
  output: { label: "Decision", sub: "one route", icon: "check" },
} satisfies Record<string, CascadeNode>;

export const Verdict: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ padding: PAD, justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <Cascade
          {...CASCADE}
          handoffLabel="unsure"
          delay={r(371.2)}
          stagger={10}
          flowAt={r(372.0)}
          merged={{ label: "Jeeves", sub: "both in one", icon: "sparkle", accent: M.jeeves }}
          mergeAt={r(377.3)}
          height={540}
        />
        <div style={{ display: "flex", gap: 40 }}>
          <Pill icon="check" text="rules & policies → Jeeves" color={M.jeeves} at={r(375.9)} size={40} />
          <Pill icon="globe" text="world knowledge → keep Jev" color={M.jev} at={r(379.3)} size={40} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
