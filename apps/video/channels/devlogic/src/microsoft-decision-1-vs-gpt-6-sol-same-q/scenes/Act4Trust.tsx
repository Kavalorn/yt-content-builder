import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { Chip } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { CodeBlock } from "../../shared/CodeBlock";
import { ConfidenceRouter } from "../../shared/ConfidenceRouter";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { TileField } from "../../shared/TileField";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Arrow } from "../components/Arrow";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ─────────────────────────────────────────────────────────────────────────────
// 228.40 — In production the same question never arrives in the same words.
// ─────────────────────────────────────────────────────────────────────────────
const ASKS = [
  "Is this ticket urgent?",
  "urgent or not??",
  "Priority: high / low",
  "Does this need someone today?",
  "Rate urgency 1–5",
  "can this wait till monday",
];

export const SameWords: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ask = r(232.9);
  const same = interpolate(frame, [r(235.6), r(235.6) + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Kicker delay={r(229.0)}>In production</Kicker>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 520px)",
          gap: "34px 30px",
        }}
      >
        {ASKS.map((t, i) => (
          <Reveal key={t} delay={ask + i * 9} y={22}>
            <div
              style={{
                padding: "26px 32px",
                borderRadius: i % 2 ? "26px 26px 6px 26px" : "26px 26px 26px 6px",
                background: "rgba(42,50,58,0.9)",
                border: `1px solid ${same > 0.5 ? `${C.neon}88` : `${C.gray}33`}`,
                boxShadow: same > 0.5 ? glow(C.neon, 0.35) : "none",
                fontFamily: F.regular,
                fontSize: 34,
                color: C.white,
                marginTop: i % 3 === 1 ? 40 : 0,
              }}
            >
              {t}
            </div>
          </Reveal>
        ))}
      </div>
      <div
        style={{
          padding: "14px 34px",
          borderRadius: 999,
          border: `2px solid ${C.neon}`,
          background: `${C.neon}14`,
          fontFamily: F.mono,
          fontSize: 28,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.neon,
          opacity: same,
          translate: `0px ${(1 - same) * 14}px`,
        }}
      >
        one question
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 237.46 — One request, rewritten eight ways.
// ─────────────────────────────────────────────────────────────────────────────
type Kind = "paraphrased" | "keys renamed" | "options shuffled" | "formatting noise";

const VARIANTS: { kind: Kind; lines: string[] }[] = [
  { kind: "paraphrased", lines: ["Which theme fits best?", "review: “Lag every match”"] },
  { kind: "paraphrased", lines: ["Classify this review.", "review: “Lag every match”"] },
  { kind: "keys renamed", lines: ["Pick the theme.", "text: “Lag every match”"] },
  { kind: "keys renamed", lines: ["Pick the theme.", "choices: Network, …"] },
  { kind: "options shuffled", lines: ["Pick the theme.", "Pricing · Network · Gameplay"] },
  { kind: "options shuffled", lines: ["Pick the theme.", "Gameplay · Pricing · Network"] },
  { kind: "formatting noise", lines: ["**Pick   the theme.**", "review: “Lag every match”"] },
  { kind: "formatting noise", lines: ["PICK THE THEME", "  review:“Lag every match” "] },
];

const VariantCard: React.FC<{
  at: number;
  kind: Kind;
  lines: string[];
  litAt: number;
  answerAt: number;
}> = ({ at, kind, lines, litAt, answerAt }) => {
  const frame = useCurrentFrame();
  const lit = frame >= litAt;
  const ans = interpolate(frame, [answerAt, answerAt + 8], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={at} y={18}>
      <div
        style={{
          width: 400,
          height: 190,
          boxSizing: "border-box",
          padding: "18px 22px",
          borderRadius: 16,
          background: "rgba(42,50,58,0.88)",
          border: `1px solid ${lit ? `${C.neon}aa` : `${C.gray}33`}`,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 15,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: lit ? C.neon : C.gray,
          }}
        >
          {kind}
        </span>
        {lines.map((l) => (
          <span
            key={l}
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              color: C.white,
              whiteSpace: "pre",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {l}
          </span>
        ))}
        <div
          style={{
            marginTop: "auto",
            display: "flex",
            alignItems: "center",
            gap: 10,
            opacity: ans,
            translate: `0px ${(1 - ans) * 8}px`,
          }}
        >
          <Icon name="check" size={24} color={C.neon} strokeWidth={2.4} />
          <span style={{ fontFamily: F.bold, fontSize: 24, color: C.neon }}>Network</span>
        </div>
      </div>
    </Reveal>
  );
};

export const EightWays: SceneComponent = ({ start }) => {
  const r = rel(start);
  const litAt: Record<Kind, number> = {
    paraphrased: r(241.9),
    "keys renamed": r(243.3),
    "options shuffled": r(244.5),
    "formatting noise": r(245.8),
  };
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <Panel width={1100} delay={2} padding={28} accent={C.neon} active style={{ gap: 10 }}>
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 17,
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
            }}
          >
            original request
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.white }}>
            Pick the theme. · review: “Lag every match” · options: Network, Gameplay, Pricing
          </span>
        </Panel>
        <div style={{ rotate: "90deg", margin: "26px 0" }}>
          <Arrow delay={r(238.0)} color={C.neon} width={60} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 400px)", gap: 18 }}>
          {VARIANTS.map((v, i) => (
            <VariantCard
              key={i}
              at={r(238.2) + i * 4}
              kind={v.kind}
              lines={v.lines}
              litAt={litAt[v.kind]}
              answerAt={r(248.0) + i * 2}
            />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 250.44 — 1.3% of variations changed the answer; reordering flipped none.
// ─────────────────────────────────────────────────────────────────────────────
export const FlipRate: SceneComponent = ({ start }) => {
  const r = rel(start);
  const zero = r(255.72);
  const rows = [
    { label: "Options reversed", at: r(256.6) },
    { label: "Options shuffled", at: r(257.2) },
    { label: "Options reworded", at: r(257.9) },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 80, alignItems: "center" }}>
        <div style={{ width: 780, display: "flex", flexDirection: "column", gap: 24 }}>
          <Reveal delay={r(251.0)} y={16}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
              <span
                style={{
                  fontFamily: F.display,
                  fontSize: 150,
                  lineHeight: 1,
                  color: C.qwen,
                  textShadow: textGlow(C.qwen, 0.8),
                }}
              >
                <CountUp to={1.3} decimals={1} suffix="%" delay={r(251.0)} duration={22} />
              </span>
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.2 }}>
                of variations
                <br />
                changed the answer
              </span>
            </div>
          </Reveal>
          <Reveal delay={r(250.6)} y={16}>
            <div style={{ width: 780 }}>
              <TileField
                cols={40}
                rows={25}
                ratio={0.013}
                from={r(251.6)}
                to={r(253.6)}
                failColor={C.qwen}
                passColor={C.teal}
                gap={4}
              />
            </div>
          </Reveal>
          <Mono size={20} delay={r(252.0)}>average across the rewrites</Mono>
        </div>

        <Panel width={700} delay={zero} padding={40} accent={C.neon} active style={{ gap: 26 }}>
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            reorder test
          </span>
          {rows.map((row) => (
            <Reveal key={row.label} delay={row.at} y={12}>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <Icon name="check" size={40} color={C.neon} strokeWidth={2.4} />
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white, flex: 1 }}>{row.label}</span>
                <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>0 flips</span>
              </div>
            </Reveal>
          ))}
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 260.50 — Calibration: 90% should be right 9 times in 10; then act / hold /
// human.
// ─────────────────────────────────────────────────────────────────────────────
const TenCases: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 14 }}>
      {Array.from({ length: 10 }, (_, i) => {
        const miss = i === 6;
        const on = interpolate(frame, [at + i * 3, at + i * 3 + 8], [0, 1], { ...clamp, easing: EASE });
        const color = miss ? C.danger : C.neon;
        return (
          <div
            key={i}
            style={{
              width: 62,
              height: 62,
              borderRadius: 14,
              border: `2px solid ${color}`,
              background: `${color}1c`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: on,
              translate: `0px ${(1 - on) * 14}px`,
            }}
          >
            <Icon name={miss ? "cross" : "check"} size={34} color={color} strokeWidth={2.4} />
          </div>
        );
      })}
    </div>
  );
};

export const Calibration: SceneComponent = ({ start }) => {
  const r = rel(start);
  const route = r(270.96);
  return (
    <AbsoluteFill>
      <Phase from={0} to={route + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Kicker delay={4}>Calibration</Kicker>
          <div style={{ display: "flex", gap: 80, alignItems: "center" }}>
            <CodeBlock
              title="API response"
              width={620}
              size={30}
              delay={r(261.9)}
              markAt={r(263.6)}
              lines={[
                { text: "{" },
                { text: '"label": "urgent",', indent: 1 },
                { text: '"p": 0.90', indent: 1, mark: "good" },
                { text: "}" },
              ]}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              <Reveal delay={r(266.3)} y={14}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                  <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>says</span>
                  <span style={{ fontFamily: F.display, fontSize: 96, color: C.neon, lineHeight: 1 }}>90%</span>
                </div>
              </Reveal>
              <TenCases at={r(267.6)} />
              <Reveal delay={r(269.0)} y={12}>
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>right ≈ 9 of 10</span>
              </Reveal>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={route} to={r(276.84)}>
        <ConfidenceRouter
          width={1500}
          delay={route + 2}
          zones={[
            { from: 0, to: 0.55, label: "Send to a human", icon: "user", accent: C.qwen },
            { from: 0.55, to: 0.8, label: "Hold back", icon: "clock", accent: C.teal },
            { from: 0.8, to: 1, label: "Act on its own", icon: "bolt", accent: C.neon },
          ]}
          cases={[
            { label: "refund request", p: 0.96, at: r(272.6) },
            { label: "policy question", p: 0.71, at: r(274.0) },
            { label: "angry escalation", p: 0.38, at: r(275.2) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 276.84 — 5,250 safety requests across 11 benchmarks.
// ─────────────────────────────────────────────────────────────────────────────
export const Safety: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 640 }}>
          <Reveal delay={r(277.6)} y={16}>
            <div>
              <div style={{ fontFamily: F.display, fontSize: 130, color: C.white, lineHeight: 1 }}>
                <CountUp to={5250} delay={r(277.8)} duration={30} group />
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
                safety requests
              </div>
            </div>
          </Reveal>
          <Reveal delay={r(280.4)} y={16}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <span style={{ fontFamily: F.display, fontSize: 90, color: C.white, lineHeight: 1 }}>11</span>
              <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
                benchmarks
              </span>
            </div>
          </Reveal>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            <Chip delay={r(281.3)} size={26} accent={C.danger}>harmful content</Chip>
            <Chip delay={r(282.0)} size={26} accent={C.danger}>jailbreaks</Chip>
            <Chip delay={r(282.9)} size={26} accent={C.danger}>prompt injection</Chip>
          </div>
        </div>
        <BalanceScale
          width={860}
          height={560}
          delay={r(284.2)}
          from={-0.6}
          tilt={0}
          tiltAt={r(286.3)}
          left={{ label: "Refuses harmful", icon: "shield", at: r(284.6) }}
          right={{ label: "Stays useful", icon: "check", at: r(286.0) }}
          verdict="both held"
          verdictAt={r(286.9)}
        />
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 287.94 — One honest caveat: every figure is Microsoft's own.
// ─────────────────────────────────────────────────────────────────────────────
export const Caveat: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Kicker delay={4} accent={C.qwen}>
        Caveat
      </Kicker>
      <ClaimCard
        width={1300}
        size={54}
        delay={r(289.0)}
        source="Microsoft · own testing"
        headline="Competitive with GPT-6 Sol · 14× faster · 200× cheaper"
        lines={["“competitive” is Microsoft's word", "no independent verdict yet"]}
        status="reported"
        statusLabel="self-reported"
        statusAt={r(291.0)}
      />
      <Terminal
        title="your data"
        width={1300}
        fontSize={28}
        delay={r(297.24)}
        typeAt={r(297.6)}
        cps={34}
        lines={["eval --model decision-1 --data ./your-tickets.jsonl"]}
      />
    </AbsoluteFill>
  );
};
