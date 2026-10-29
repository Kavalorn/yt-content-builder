import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CodeFlood } from "../../shared/CodeFlood";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SortBins } from "../../shared/SortBins";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BUCKETS, Buckets } from "../components/Buckets";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Bucket two comes open; bucket one, done with, stays open and dim. */
export const BucketTwo: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Reveal delay={r(293.6)}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 30px", borderRadius: 40, border: `2px solid ${C.neon}`, background: `${C.neon}10`, boxShadow: glow(C.neon, 0.6) }}>
          <Icon name="layers" size={36} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Architecture of working with AI</span>
        </div>
      </Reveal>
      <Buckets
        revealAt={0}
        stagger={0}
        active={1}
        opened={[0]}
        buckets={BUCKETS.map((b, i) => (i === 1 ? { ...b, openAt: r(289.6) } : b))}
      />
    </AbsoluteFill>
  );
};

const TOKENS = [
  { t: "the", p: 0.38 },
  { t: "a", p: 0.24 },
  { t: "this", p: 0.16 },
  { t: "our", p: 0.12 },
  { t: "one", p: 0.06 },
];
const NAMES = ["model-v4", "model-v4.1", "model-v5", "model-v5-pro", "model-v6", "model-v6.2"];

/** Weighted pick for sample `n`, deterministic. */
const sampleOf = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  let u = x - Math.floor(x);
  for (let i = 0; i < TOKENS.length; i++) {
    u -= TOKENS[i].p / 0.96;
    if (u <= 0) return i;
  }
  return 0;
};

/**
 * The app layer lifted off to show what is under it: a distribution, sampled
 * again and again. The model's name above it churns; the distribution
 * underneath does not.
 */
export const UnderTheHood: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lift = interpolate(frame, [r(301.0), r(302.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const engine = interpolate(frame, [r(301.4), r(302.2)], [0, 1], clamp);
  const pick = sampleOf(Math.floor(frame / 9));
  const nameIdx = Math.min(NAMES.length - 1, Math.max(0, Math.floor((frame - r(306.0)) / 9)));
  const nature = interpolate(frame, [r(309.4), r(309.9)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1300, height: 820 }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 300,
            opacity: engine,
            padding: "40px 50px",
            borderRadius: 26,
            background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
            border: `2px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.5),
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray }}>UNDER THE HOOD</div>
            <Reveal delay={r(305.9)}>
              <div style={{ fontFamily: F.mono, fontSize: 28, color: C.white, padding: "8px 18px", borderRadius: 10, border: `1px solid ${C.gray}88`, minWidth: 250, textAlign: "center" }}>
                {NAMES[nameIdx]}
              </div>
            </Reveal>
          </div>
          <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 14 }}>
            {TOKENS.map((tk, i) => (
              <div key={tk.t} style={{ display: "flex", alignItems: "center", gap: 24 }}>
                <div style={{ width: 110, fontFamily: F.mono, fontSize: 32, color: pick === i ? C.neon : C.white }}>{tk.t}</div>
                <div style={{ flex: 1, height: 30, borderRadius: 8, background: C.bgDeep }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${(tk.p / 0.38) * 100}%`,
                      borderRadius: 8,
                      background: pick === i ? C.neon : C.teal,
                      boxShadow: pick === i ? glow(C.neon, 0.9) : undefined,
                    }}
                  />
                </div>
                <div style={{ width: 90, fontFamily: F.mono, fontSize: 26, color: C.gray, textAlign: "right" }}>{Math.round(tk.p * 100)}%</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 28, display: "flex", justifyContent: "flex-end", opacity: nature }}>
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>Probabilistic · stays</div>
          </div>
        </div>

        <Reveal delay={r(298.4)} style={{ position: "absolute", left: 100, right: 100, top: 120 }}>
          <div
            style={{
              padding: "30px 40px",
              borderRadius: 22,
              background: C.panel,
              border: `2px dashed ${C.gray}88`,
              display: "flex",
              gap: 20,
              justifyContent: "center",
              translate: `0px ${-lift * 130}px`,
              opacity: 1 - lift * 0.65,
            }}
          >
            {["Generate", "Remix", "Enhance", "Magic"].map((b) => (
              <div key={b} style={{ padding: "16px 30px", borderRadius: 14, background: C.bg, border: `1px solid ${C.gray}55`, fontFamily: F.bold, fontSize: 30, color: C.white }}>
                {b}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const RunList: React.FC<{ title: string; icon: IconName; runs: { out: string; bad?: boolean; at: number }[]; flagAt?: number; accent: string }> = ({
  title,
  icon,
  runs,
  flagAt,
  accent,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ width: 640, display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.bold, fontSize: 40, color: C.white }}>
        <Icon name={icon} size={46} color={accent} /> {title}
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 44, color: C.gray }}>2 + 2</div>
      {runs.map((run, i) => {
        const flagged = run.bad && flagAt !== undefined && frame >= flagAt;
        return (
          <Reveal key={i} delay={run.at} x={-20} y={0}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 24,
                padding: "12px 22px",
                borderRadius: 12,
                background: flagged ? `${C.danger}18` : C.bgDeep,
                border: `1px solid ${flagged ? C.danger : `${C.teal}55`}`,
                fontFamily: F.mono,
                fontSize: 32,
              }}
            >
              <span style={{ color: C.gray, fontSize: 22, width: 80 }}>run {i + 1}</span>
              <span style={{ color: flagged ? C.danger : C.white, flex: 1 }}>{run.out}</span>
              {flagged ? <span style={{ fontFamily: F.bold, fontSize: 26, color: C.danger }}>made up</span> : null}
            </div>
          </Reveal>
        );
      })}
    </div>
  );
};

/** Same input, five runs, two kinds of machine. */
export const TwoPlusTwo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const nn = ["4", "Four.", "It's 4.", "4, two pairs of two", "5"];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitCompare
        delay={r(311.2)}
        gap={120}
        left={<RunList title="Classical software" icon="code" accent={C.teal} runs={[0, 1, 2, 3, 4].map((i) => ({ out: "4", at: r(312.0) + i * 6 }))} />}
        right={
          <RunList
            title="Neural network"
            icon="sparkle"
            accent={C.neon}
            flagAt={r(318.2)}
            runs={nn.map((out, i) => ({ out, bad: i === nn.length - 1, at: r(314.4) + i * 18 }))}
          />
        }
      />
    </AbsoluteFill>
  );
};

/** Output streaming out of a model into a validation gate that catches the
 * bad lines, with the three parts of the skill named underneath. */
export const QualityGate: SceneComponent = ({ start }) => {
  const r = rel(start);
  const parts: { label: string; icon: IconName; at: number }[] = [
    { label: "Validate outputs", icon: "check", at: 325.0 },
    { label: "Chaos → strict logic", icon: "sliders", at: 326.7 },
    { label: "Automate, keep the plot", icon: "repeat", at: 331.9 },
  ];
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ width: 1640 }}>
        <Kicker delay={r(320.0)}>Skill #1 · Quality control</Kicker>
      </div>
      <CodeFlood
        delay={r(320.2)}
        flowAt={r(320.4)}
        gateAt={r(321.8)}
        gateLabel="Validation"
        gateSub="checks · evals"
        caughtLabel="caught"
        bugShare={0.2}
        source={{ label: "Model output", icon: "sparkle" }}
        width={1640}
        height={520}
      />
      <div style={{ display: "flex", gap: 30 }}>
        {parts.map((p) => (
          <Reveal key={p.label} delay={r(p.at)}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", borderRadius: 16, border: `2px solid ${C.teal}`, background: C.bgDeep, fontFamily: F.bold, fontSize: 32, color: C.white }}>
              <Icon name={p.icon} size={34} color={C.neon} /> {p.label}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The compute side named as four quantities, then the line between work for
 * a model and work for a script, drawn as sorting.
 */
export const ComputePhysics: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cards: { title: string; value: string; sub: string; icon: IconName; at: number }[] = [
    { title: "Latency", value: "ms", sub: "per call", icon: "clock", at: 340.2 },
    { title: "Video memory", value: "GB", sub: "local model", icon: "gpu", at: 341.4 },
    { title: "Power", value: "W", sub: "while it runs", icon: "bolt", at: 342.6 },
    { title: "Retrieval", value: "RAG", sub: "over your data", icon: "database", at: 344.2 },
  ];
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(346.1)} style={{ flexDirection: "column", gap: 60 }}>
        <Kicker delay={r(335.7)}>Economics &amp; physics of compute</Kicker>
        <div style={{ display: "flex", gap: 34 }}>
          {cards.map((c) => (
            <FeatureCard
              key={c.title}
              delay={r(c.at)}
              icon={<Icon name={c.icon} size={58} color={C.neon} />}
              title={c.title}
              value={c.value}
              sub={c.sub}
              width={380}
              height={400}
            />
          ))}
        </div>
      </Phase>
      <Phase from={r(346.1)} to={r(352.77) + 10}>
        <SortBins
          delay={r(346.2)}
          sortAt={r(346.9)}
          every={33}
          question="Model or script?"
          bins={[
            { label: "Neural network", icon: "sparkle" },
            { label: "10-line script", icon: "code" },
          ]}
          items={[
            { text: "Summarize a support call", bin: 0, p: 0.94 },
            { text: "Rename 500 files", bin: 1, p: 0.99 },
            { text: "Draft a reply in your tone", bin: 0, p: 0.91 },
            { text: "Sum a CSV column", bin: 1, p: 0.99 },
            { text: "Tag sentiment in reviews", bin: 0, p: 0.88 },
          ]}
          width={1560}
          height={720}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const TOOLS = ["Tool A", "Tool B", "Tool C"];

/**
 * The tool on top swapped out three times while the slab under it does not
 * move.
 */
export const ToolsSwap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swapAt = [r(353.4), r(354.3), r(355.2)];
  const base = interpolate(frame, [r(356.6), r(357.3)], [0, 1], clamp);
  const count = swapAt.filter((s) => frame >= s).length;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1200, height: 560 }}>
        {TOOLS.map((t, i) => {
          const inT = interpolate(frame, [swapAt[i], swapAt[i] + 10], [0, 1], { ...clamp, easing: EASE });
          const outT = i + 1 < swapAt.length ? interpolate(frame, [swapAt[i + 1], swapAt[i + 1] + 10], [0, 1], { ...clamp, easing: EASE }) : 0;
          return (
            <div
              key={t}
              style={{
                position: "absolute",
                left: 250,
                width: 700,
                top: 140,
                height: 130,
                borderRadius: 20,
                background: C.panel,
                border: `2px solid ${C.gray}88`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
                fontFamily: F.bold,
                fontSize: 48,
                color: C.white,
                opacity: inT * (1 - outT),
                translate: `${outT * 500}px ${(1 - inT) * -120 + outT * 60}px`,
              }}
            >
              <Icon name="box" size={50} color={C.gray} /> {t}
            </div>
          );
        })}
        <div style={{ position: "absolute", right: 0, top: 160, fontFamily: F.bold, fontSize: 80, color: C.gray, opacity: count > 0 ? 1 : 0 }}>×{count}</div>
        <Reveal delay={r(352.9)} style={{ position: "absolute", left: 0, right: 0, top: 300 }}>
          <div
            style={{
              height: 150,
              borderRadius: 24,
              background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
              border: `3px solid ${base > 0 ? C.neon : C.teal}`,
              boxShadow: base > 0 ? glow(C.neon, 0.4 + base) : undefined,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
              fontFamily: F.bold,
              fontSize: 54,
              color: C.white,
            }}
          >
            <Icon name="layers" size={60} color={C.neon} /> Engineering mindset
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
