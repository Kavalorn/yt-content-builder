import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { CoverageGrid } from "../../shared/CoverageGrid";
import { FlowChain, type FlowNode } from "../../shared/FlowChain";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Scorecard, type ScorecardColumn, type ScorecardRow } from "../../shared/Scorecard";
import { StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FLASH, Mark, PRO } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Verdicts that are never called in a scene — the column is simply empty. */
const NEVER = 1e9;

const COLUMNS: [ScorecardColumn, ScorecardColumn] = [
  { label: "V4.1 Flash", accent: FLASH },
  { label: "V4 Pro", accent: PRO },
];

/** Artificial Analysis, V4.1 Flash at max reasoning effort. No V4 Pro figures on the sheet. */
const scoreRows = (at: number[], verdictAt: number[]): ScorecardRow[] => [
  { label: "Intelligence Index", sub: "AA", a: "39.5", b: null, verdict: "none", at: at[0], verdictAt: verdictAt[0] },
  { label: "AA-LCR", sub: "long context", a: "84.0%", b: null, verdict: "none", at: at[1], verdictAt: verdictAt[1] },
  { label: "Terminal-Bench", sub: "4.0", a: "26.8%", b: null, verdict: "none", at: at[2], verdictAt: verdictAt[2] },
  { label: "HLE", sub: "Humanity's Last Exam", a: "39.2%", b: null, verdict: "none", at: at[3], verdictAt: verdictAt[3] },
];

const FLASH_OVER_PRO = (
  <span>
    <span style={{ color: FLASH, textShadow: textGlow(FLASH, 0.8) }}>V4.1 Flash</span>
    <span style={{ color: C.white }}> &gt; </span>
    <span style={{ color: PRO }}>V4 Pro</span>
  </span>
);

const AaStep: React.FC<{ icon: IconName; text: string; at: number; color?: string; last?: boolean }> = ({
  icon,
  text,
  at,
  color = C.white,
  last = false,
}) => (
  <Reveal delay={at} y={14}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "18px 26px",
          borderRadius: 16,
          background: C.bgDeep,
          border: `2px solid ${color === C.white ? `${C.gray}44` : color}`,
          boxShadow: color === C.white ? "none" : glow(color, 0.5),
        }}
      >
        <Icon name={icon} size={38} color={color === C.white ? C.gray : color} />
        <span style={{ fontFamily: F.bold, fontSize: 36, color }}>{text}</span>
      </div>
      {last ? null : <span style={{ fontFamily: F.bold, fontSize: 36, color: C.gray, paddingLeft: 40 }}>↓</span>}
    </div>
  </Reveal>
);

// ── 220.19 · "First, notice who's making that claim." ────────────────
export const WhoClaims: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 90 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark name="deepseek" size={60} delay={r(222.71)} />
          <Reveal delay={r(222.8)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.gray, textTransform: "uppercase" }}>
              the vendor
            </span>
          </Reveal>
        </div>
        <ClaimCard
          delay={r(220.3)}
          width={760}
          size={66}
          source="DeepSeek"
          headline={FLASH_OVER_PRO}
          status="reported"
          statusLabel="self-reported"
          statusAt={r(224.0)}
        />
      </div>

      <Reveal delay={r(226.0)} y={30}>
        <div
          style={{
            width: 700,
            boxSizing: "border-box",
            padding: "44px 50px",
            borderRadius: 26,
            background: C.panelSoft,
            border: `2px solid ${C.white}33`,
            display: "flex",
            flexDirection: "column",
            gap: 26,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Artificial Analysis</span>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 3,
                color: FLASH,
                padding: "8px 16px",
                borderRadius: 10,
                border: `1px solid ${FLASH}88`,
                textTransform: "uppercase",
              }}
            >
              independent
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <AaStep icon="sliders" text="Max reasoning effort" at={r(229.0)} />
            <AaStep icon="code" text="Lots of output tokens" at={r(231.6)} />
            <AaStep icon="dollar" text="The 16× cheaper half" at={r(233.6)} color={FLASH} last />
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** "Roughly one task in four": four tiles, one lit. */
const OneInFour: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: p, translate: `0px ${(1 - p) * 16}px` }}>
      <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
        Terminal-Bench
      </span>
      <div style={{ display: "flex", gap: 14 }}>
        {[0, 1, 2, 3].map((i) => {
          const on = i === 0 && frame >= at + 8;
          return (
            <div
              key={i}
              style={{
                width: 70,
                height: 70,
                borderRadius: 14,
                border: `2px solid ${on ? FLASH : `${C.gray}55`}`,
                background: on ? `${FLASH}33` : "transparent",
                boxShadow: on ? glow(FLASH, 0.6) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {on ? <Icon name="check" size={40} color={FLASH} strokeWidth={2.2} /> : null}
            </div>
          );
        })}
      </div>
      <span style={{ fontFamily: F.bold, fontSize: 40, color: FLASH }}>≈ 1 in 4 tasks</span>
    </div>
  );
};

// ── 236.41 · "On their Intelligence Index ..." ───────────────────────
export const ScoreSheet: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <Kicker delay={r(236.5)}>Artificial Analysis · max effort</Kicker>
      <Scorecard
        delay={r(236.6)}
        columns={COLUMNS}
        rows={scoreRows([r(238.0), r(241.6), r(248.3), r(254.6)], [NEVER, NEVER, NEVER, NEVER])}
        width={1560}
        rowHeight={92}
        size={36}
      />
      <OneInFour at={r(251.39)} />
    </AbsoluteFill>
  );
};

// ── 256.41 · "And here's the score I promised." ──────────────────────
export const Omniscience: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pip = interpolate(frame, [r(256.5), r(256.5) + 8], [0, 1], clamp);
  const blink = 0.6 + 0.4 * Math.sin(frame / 4);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 64,
            height: 64,
            borderRadius: 32,
            border: `2px solid ${C.qwen}`,
            boxShadow: glow(C.qwen, 0.4 + blink * 0.5),
            opacity: pip,
          }}
        >
          <Icon name="alert" size={36} color={C.qwen} strokeWidth={2} />
        </div>
        <Reveal delay={r(258.43)} y={10}>
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
            AA-Omniscience{" "}
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.gray }}>· KNOWLEDGE TEST</span>
          </span>
        </Reveal>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <Reveal delay={r(258.6)} y={20}>
          <CoverageGrid
            cols={25}
            rows={12}
            cell={30}
            gap={6}
            correct={139}
            wrong={155}
            resolveAt={r(260.8)}
            sweep={30}
            seed={46}
            correctLabel="right"
            wrongLabel="confident guess"
            abstainLabel="“I don't know”"
          />
        </Reveal>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 70 }}>
          <StatCard value="46.4%" label="accuracy" accent={FLASH} delay={r(261.2)} size={110} align="flex-start" />
          <StatCard
            value="3.5%"
            label="non-hallucination rate"
            accent={C.danger}
            delay={r(264.8)}
            size={110}
            align="flex-start"
          />
          <Reveal delay={r(268.0)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color: C.gray, maxWidth: 480, display: "block" }}>
              misses that say “I don't know”
            </span>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Lane: React.FC<{
  icon: IconName;
  title: string;
  nodes: FlowNode[];
  at: number;
  accent: string;
  outcome: string;
  outcomeIcon: IconName;
  outcomeAt: number;
  lossy?: boolean;
}> = ({ icon, title, nodes, at, accent, outcome, outcomeIcon, outcomeAt, lossy = false }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [outcomeAt, outcomeAt + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
      <Reveal delay={at} x={-30} y={0}>
        <div style={{ width: 300, display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name={icon} size={54} color={accent} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{title}</span>
        </div>
      </Reveal>
      <FlowChain nodes={nodes} delay={at + 6} stagger={14} accent={accent} lossy={lossy} nodeWidth={240} compact />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "16px 26px",
          borderRadius: 999,
          background: `${accent}18`,
          border: `2px solid ${accent}`,
          boxShadow: glow(accent, 0.5),
          opacity: o,
          translate: `${(1 - o) * 20}px 0px`,
        }}
      >
        <Icon name={outcomeIcon} size={34} color={accent} strokeWidth={2.2} />
        <span style={{ fontFamily: F.bold, fontSize: 32, color: accent, whiteSpace: "nowrap" }}>{outcome}</span>
      </div>
    </div>
  );
};

// ── 273.01 · "For an agent that runs tests after every change ..." ────
export const WhoChecks: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 110 }}>
      <Lane
        icon="terminal"
        title="Coding agent"
        accent={FLASH}
        at={r(273.1)}
        nodes={[{ label: "Wrong guess" }, { label: "Run tests" }, { label: "Test fails" }]}
        outcome="caught"
        outcomeIcon="check"
        outcomeAt={r(275.6)}
      />
      <Lane
        icon="chat"
        title="Q&A bot"
        accent={C.danger}
        at={r(276.9)}
        nodes={[{ label: "Wrong guess" }, { label: "Sent to user" }, { label: "No check" }]}
        outcome="real risk"
        outcomeIcon="alert"
        outcomeAt={r(279.6)}
        lossy
      />
    </AbsoluteFill>
  );
};

// ── 281.01 · "And notice what's missing." ────────────────────────────
export const MissingColumn: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Scorecard
        delay={2}
        columns={COLUMNS}
        rows={scoreRows([4, 8, 12, 16], [r(282.7), r(282.7) + 6, r(282.7) + 12, r(282.7) + 18])}
        width={1560}
        rowHeight={80}
        size={34}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Mark name="deepseek" size={80} delay={r(284.8)} />
        <ClaimCard
          delay={r(284.8)}
          width={1200}
          size={64}
          source="DeepSeek"
          headline={FLASH_OVER_PRO}
          status="rumor"
          statusLabel="DeepSeek's word only"
          statusAt={r(287.4)}
        />
      </div>
    </AbsoluteFill>
  );
};
