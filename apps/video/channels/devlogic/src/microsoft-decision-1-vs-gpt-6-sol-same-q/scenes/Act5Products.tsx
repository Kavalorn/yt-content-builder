import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip } from "../../shared/Chip";
import { DecisionCard, type DecisionOption } from "../../shared/DecisionCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark, type MarkName } from "../components/Brand";
import { UseCard } from "../components/UseCard";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ─────────────────────────────────────────────────────────────────────────────
// 300.75 — Inside a modern AI app, most calls aren't creative. Five of them.
// ─────────────────────────────────────────────────────────────────────────────
/** Which of the app's calls are generation; the rest are narrow decisions. */
const CREATIVE = new Set([5, 14, 22]);

const CallStrip: React.FC<{ at: number; classifyAt: number }> = ({ at, classifyAt }) => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [classifyAt, classifyAt + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", gap: 10 }}>
      {Array.from({ length: 28 }, (_, i) => {
        const on = interpolate(frame, [at + i * 1.2, at + i * 1.2 + 6], [0, 1], clamp);
        const creative = CREATIVE.has(i);
        const color = creative ? C.white : C.neon;
        return (
          <div
            key={i}
            style={{
              width: 30,
              height: 120,
              borderRadius: 8,
              background: k > 0 ? `${color}${creative ? "cc" : "55"}` : `${C.gray}44`,
              border: `1px solid ${k > 0 ? color : `${C.gray}55`}`,
              boxShadow: k > 0.5 && creative ? glow(C.white, 0.5) : "none",
              opacity: on,
            }}
          />
        );
      })}
    </div>
  );
};

const ASKS: { at: number; kind: string; request: string; options: DecisionOption[] }[] = [
  {
    at: 310.05,
    kind: "routing",
    request: "Which model handles this?",
    options: [
      { label: "Small model", p: 0.83 },
      { label: "Large model", p: 0.17 },
    ],
  },
  {
    at: 312.77,
    kind: "triage",
    request: "Urgent? Which team?",
    options: [
      { label: "P1 · Billing", p: 0.78 },
      { label: "P2 · Infra", p: 0.15 },
      { label: "P3 · Support", p: 0.07 },
    ],
  },
  {
    at: 315.85,
    kind: "agent control",
    request: "Agent's next step?",
    options: [
      { label: "Continue", p: 0.12 },
      { label: "Retry", p: 0.71 },
      { label: "Stop", p: 0.05 },
      { label: "Hand off", p: 0.12 },
    ],
  },
  {
    at: 321.03,
    kind: "verify",
    request: "Good enough to show?",
    options: [
      { label: "Yes", p: 0.89 },
      { label: "No", p: 0.11 },
    ],
  },
  {
    at: 323.35,
    kind: "relevance",
    request: "Does it match the query?",
    options: [
      { label: "Match", p: 0.93 },
      { label: "No match", p: 0.07 },
    ],
  },
];

export const InsideApp: SceneComponent = ({ start }) => {
  const r = rel(start);
  const asks = r(310.05);
  const legend = (color: string, label: string, at: number) => (
    <Reveal delay={at} y={10}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 22, height: 22, borderRadius: 6, background: color }} />
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>{label}</span>
      </div>
    </Reveal>
  );
  return (
    <AbsoluteFill>
      <Phase from={0} to={asks + 6}>
        <AppWindow title="your AI app · calls" width={1360} height={480} delay={r(302.0)}>
          <div
            style={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 44,
            }}
          >
            <CallStrip at={r(305.2)} classifyAt={r(307.6)} />
            <div style={{ display: "flex", gap: 60 }}>
              {legend(`${C.neon}88`, "narrow decision", r(308.0))}
              {legend(C.white, "creative generation", r(308.4))}
            </div>
          </div>
        </AppWindow>
      </Phase>

      <Phase from={asks} to={r(326.91)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          {[ASKS.slice(0, 3), ASKS.slice(3)].map((row, ri) => (
            <div key={ri} style={{ display: "flex", gap: 26, alignItems: "flex-start" }}>
              {row.map((a) => (
                <DecisionCard
                  key={a.kind}
                  compact
                  width={560}
                  kind={a.kind}
                  request={a.request}
                  options={a.options}
                  delay={r(a.at)}
                  optionsAt={r(a.at) + 6}
                  scoreAt={r(a.at) + 16}
                  pickAt={r(a.at) + 24}
                />
              ))}
            </div>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 326.91 — Today: every question to a big model, pay for reasoning, parse.
// ─────────────────────────────────────────────────────────────────────────────
export const AllToBig: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={4} accent={C.qwen}>
        Today
      </Kicker>
      <FlowChain
        nodeWidth={320}
        delays={[r(327.4), r(329.0), r(330.6), r(332.5)]}
        accent={C.qwen}
        nodes={[
          { label: "Every question", sub: "route · triage · verify", accent: C.white },
          { label: "Big general model", sub: "reasoning, billed", accent: C.qwen },
          { label: "Paragraph", sub: "text back", accent: C.qwen },
          { label: "Parse", sub: "hope the format held", accent: C.danger },
        ]}
      />
      <Reveal delay={r(330.4)} y={14}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="dollar" size={34} color={C.qwen} />
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.qwen }}>
            × every call, every day
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 334.67 — A decision model splits the job.
// ─────────────────────────────────────────────────────────────────────────────
export const SplitJob: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <RouteSplit
        width={1560}
        height={560}
        nodeWidth={420}
        delay={r(335.0)}
        source={{ label: "Your app", sub: "every AI call" }}
        branches={[
          {
            label: "Big model",
            sub: "the thinking that needs it",
            share: 0.12,
            shareLabel: "a few calls",
            accent: C.qwen,
            items: ["drafting", "deep reasoning"],
          },
          {
            label: "Decision model",
            sub: "hundreds of narrow calls",
            share: 0.88,
            shareLabel: "most calls",
            accent: C.neon,
            items: ["routing", "triage", "checks"],
          },
        ]}
      />
      <div style={{ display: "flex", gap: 18 }}>
        <Chip delay={r(342.8)} size={30}>fast</Chip>
        <Chip delay={r(343.4)} size={30}>cheap</Chip>
        <Chip delay={r(344.5)} size={30} solid>
          confidence score
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 347.05 — Microsoft's own list of uses.
// ─────────────────────────────────────────────────────────────────────────────
export const UsesList: SceneComponent = ({ start }) => {
  const r = rel(start);
  const uses: { at: number; icon: Parameters<typeof UseCard>[0]["icon"]; label: string }[] = [
    { at: r(349.7), icon: "branch", label: "Model routing" },
    { at: r(350.8), icon: "sliders", label: "Agent controls" },
    { at: r(351.9), icon: "layers", label: "Data labeling" },
    { at: r(353.0), icon: "check", label: "AI judging" },
    { at: r(354.1), icon: "code", label: "Code scanning" },
    { at: r(355.2), icon: "shield", label: "Safety screening" },
    { at: r(356.4), icon: "pointer", label: "Next click on screen" },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Mark name="microsoft" size={56} delay={2} />
        <Kicker delay={4}>Microsoft's list</Kicker>
      </div>
      {[uses.slice(0, 4), uses.slice(4)].map((row, i) => (
        <div key={i} style={{ display: "flex", gap: 24 }}>
          {row.map((u) => (
            <UseCard key={u.label} at={u.at} icon={u.icon} label={u.label} width={360} height={250} />
          ))}
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 358.21 — Their conclusion: the right model for the right job.
// ─────────────────────────────────────────────────────────────────────────────
export const RightJob: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Mark name="microsoft" size={56} delay={2} />
        <Kicker delay={4}>Microsoft's conclusion</Kicker>
      </div>
      <QuoteBlock source="Microsoft" delay={r(360.4)} size={76} maxWidth={1500}>
        It's increasingly important to choose the right model for the right job.
      </QuoteBlock>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 366.71 — Available in Microsoft Foundry and on OpenRouter; future versions on
// Microsoft's own models and OpenAI's.
// ─────────────────────────────────────────────────────────────────────────────
const Venue: React.FC<{ mark: MarkName; label: string; at: number; planned?: boolean }> = ({
  mark,
  label,
  at,
  planned = false,
}) => (
  <Reveal delay={at} y={22}>
    <div
      style={{
        width: 360,
        height: 290,
        boxSizing: "border-box",
        borderRadius: 24,
        border: planned ? `2px dashed ${C.gray}77` : `1px solid ${C.neon}88`,
        background: planned ? "rgba(26,30,35,0.7)" : "rgba(42,50,58,0.88)",
        boxShadow: planned ? "none" : glow(C.neon, 0.4),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
      }}
    >
      <Mark name={mark} size={110} delay={at} />
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, textAlign: "center" }}>{label}</div>
    </div>
  </Reveal>
);

export const Available: SceneComponent = ({ start }) => {
  const r = rel(start);
  const head = (text: string, color: string, at: number) => (
    <Mono size={24} delay={at} color={color} style={{ letterSpacing: 4, textTransform: "uppercase" }}>
      {text}
    </Mono>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 110 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 28, alignItems: "center" }}>
          {head("available now", C.neon, r(367.6))}
          <div style={{ display: "flex", gap: 26 }}>
            <Venue mark="microsoft" label="Microsoft Foundry" at={r(368.9)} />
            <Venue mark="openrouter" label="OpenRouter" at={r(370.5)} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28, alignItems: "center" }}>
          {head("future versions built on", C.gray, r(372.0))}
          <div style={{ display: "flex", gap: 26 }}>
            <Venue mark="microsoft" label="Microsoft AI models" at={r(373.7)} planned />
            <Venue mark="openai" label="OpenAI models" at={r(375.1)} planned />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 376.45 — The cheapest token is the one you never generate.
// ─────────────────────────────────────────────────────────────────────────────
export const CheapestToken: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const punch = r(378.95);
  const ghost = interpolate(frame, [punch, punch + 20], [0.55, 0.18], clamp);
  const zero = interpolate(frame, [punch + 4, punch + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Reveal delay={4} y={14}>
          <div
            style={{
              padding: "18px 34px",
              borderRadius: 16,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}16`,
              boxShadow: glow(C.neon, 0.9),
              fontFamily: F.mono,
              fontSize: 34,
              color: C.neon,
              whiteSpace: "nowrap",
            }}
          >
            Connectivity · 0.86
          </div>
        </Reveal>
        {Array.from({ length: 12 }, (_, i) => (
          <Reveal key={i} delay={10 + i * 2} y={10}>
            <div
              style={{
                width: 70,
                height: 62,
                borderRadius: 12,
                border: `2px dashed ${C.gray}`,
                opacity: ghost,
              }}
            />
          </Reveal>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 30,
          opacity: zero,
          translate: `0px ${(1 - zero) * 20}px`,
        }}
      >
        <span
          style={{
            fontFamily: F.display,
            fontSize: 220,
            lineHeight: 1,
            color: C.neon,
            textShadow: textGlow(C.neon, 1.3),
          }}
        >
          0
        </span>
        <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>tokens generated</span>
      </div>
    </AbsoluteFill>
  );
};
