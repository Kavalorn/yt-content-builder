import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { CostSheet } from "../../shared/CostSheet";
import { DecisionCard } from "../../shared/DecisionCard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SortBins } from "../../shared/SortBins";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Arrow } from "../components/Arrow";
import { Mark } from "../components/Brand";
import { StrikeChip } from "../components/StrikeChip";
import { UseCard } from "../components/UseCard";
import { REVIEWS, THEMES } from "../components/themes";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TOKENS =
  "Sure ! Based on the review , the player is clearly frustrated with long queue times and dropped matches , which points to connectivity . However , it may also relate to".split(
    " ",
  );

/** Token chips arriving one per `every` frames, each one billed. */
const TokenChips: React.FC<{ at: number; every: number }> = ({ at, every }) => {
  const frame = useCurrentFrame();
  const shown = Math.max(0, Math.min(TOKENS.length, Math.floor((frame - at) / every) + 1));
  return (
    <div style={{ width: 700 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, minHeight: 300, alignContent: "flex-start" }}>
        {TOKENS.slice(0, frame >= at ? shown : 0).map((t, i) => (
          <div
            key={i}
            style={{
              padding: "8px 14px",
              borderRadius: 10,
              border: `1px solid ${C.qwen}77`,
              background: `${C.qwen}14`,
              fontFamily: F.mono,
              fontSize: 24,
              color: C.white,
            }}
          >
            {t}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 24 }}>
        <Icon name="dollar" size={30} color={C.qwen} />
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.qwen }}>
          {frame >= at ? shown : 0} tokens billed
        </span>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 70.75 — What is a decision model? Generate versus choose.
// ─────────────────────────────────────────────────────────────────────────────
export const WhatIsIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const split = r(78.65);
  const colHead = (label: string, sub: string, color: string, delay: number) => (
    <Reveal delay={delay} y={14}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 20, marginBottom: 30 }}>
        <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>{label}</span>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            textTransform: "uppercase",
            color,
          }}
        >
          {sub}
        </span>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <div
            style={{
              position: "absolute",
              top: -170,
              fontFamily: F.display,
              fontSize: 420,
              lineHeight: 1,
              color: C.white,
              opacity: 0.04,
            }}
          >
            02
          </div>
          <Kicker delay={4}>Chapter 2</Kicker>
          <Title size={120} delay={8}>
            The decision model
          </Title>
          <Reveal delay={r(73.57)} y={16}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "18px 34px",
                borderRadius: 999,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}10`,
              }}
            >
              <Mark name="microsoft" size={52} delay={r(73.57)} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>
                a new category of AI
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={split} to={r(88.01)}>
        <SplitCompare
          delay={split}
          centerGlyph="VS"
          left={
            <div style={{ width: 700 }}>
              {colHead("LLM", "generate", C.qwen, split + 4)}
              <TokenChips at={r(81.6)} every={4} />
            </div>
          }
          right={
            <div style={{ width: 700 }}>
              {colHead("Decision model", "choose", C.neon, r(85.69))}
              <DecisionCard
                width={700}
                compact
                kind="yes / no"
                request="Is this review about pricing?"
                options={[
                  { label: "Yes", p: 0.08 },
                  { label: "No", p: 0.92 },
                ]}
                delay={r(85.9)}
                optionsAt={r(86.2)}
                scoreAt={r(86.7)}
                pickAt={r(87.2)}
              />
            </div>
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 88.01 — Qwen3.5-9B, post-trained for one job: a decision in a single pass.
// ─────────────────────────────────────────────────────────────────────────────
const PassRow: React.FC<{
  label: string;
  blocks: number;
  at: number;
  every: number;
  color: string;
  caption: string;
}> = ({ label, blocks, at, every, color, caption }) => {
  const frame = useCurrentFrame();
  return (
    <Reveal delay={at - 6} y={14}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div style={{ width: 260, fontFamily: F.bold, fontSize: 32, color: C.white }}>{label}</div>
        <div style={{ width: 980, display: "flex", gap: 8 }}>
          {Array.from({ length: blocks }, (_, i) => {
            const on = frame >= at + i * every;
            return (
              <div
                key={i}
                style={{
                  width: 32,
                  height: 40,
                  borderRadius: 6,
                  background: on ? color : `${C.gray}1c`,
                  boxShadow: on && blocks === 1 ? glow(color, 0.9) : "none",
                }}
              />
            );
          })}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color }}>{caption}</div>
      </div>
    </Reveal>
  );
};

export const BaseModel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const block = (mark: React.ReactNode, name: string, sub: string, at: number, accent: string) => (
    <Reveal delay={at} y={24}>
      <div
        style={{
          width: 520,
          padding: "40px 30px",
          borderRadius: 26,
          background: "rgba(42,50,58,0.85)",
          border: `1px solid ${accent}66`,
          boxShadow: glow(accent, 0.35),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
        }}
      >
        {mark}
        <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white, whiteSpace: "nowrap" }}>{name}</div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: accent }}>{sub}</div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        {block(<Mark name="qwen" size={96} delay={r(88.9)} />, "Qwen3.5-9B", "9B parameters", r(88.9), C.teal)}
        <Arrow width={200} delay={r(92.2)} color={C.neon} label="post-trained" />
        {block(
          <Mark name="microsoft" size={96} delay={r(92.4)} />,
          "Decision-1",
          "one job: score a decision",
          r(92.4),
          C.neon,
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <PassRow label="Chat LLM" blocks={24} at={r(94.3)} every={2} color={C.qwen} caption="1 pass per token" />
        <PassRow label="Decision-1" blocks={1} at={r(95.9)} every={1} color={C.neon} caption="1 pass, done" />
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 97.05 — A request and a fixed set of options, in four shapes.
// ─────────────────────────────────────────────────────────────────────────────
export const Formats: SceneComponent = ({ start }) => {
  const r = rel(start);
  const card = (at: number, kind: string, request: string, options: { label: string; p: number }[]) => (
    <DecisionCard
      compact
      width={780}
      kind={kind}
      request={request}
      options={options}
      delay={at}
      optionsAt={at + 6}
      scoreAt={at + 16}
      pickAt={at + 24}
    />
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Kicker delay={4}>request + fixed options</Kicker>
      <div style={{ display: "grid", gridTemplateColumns: "780px 780px", gap: 30, alignItems: "start" }}>
        {card(r(99.87), "yes / no", "Does this review mention a crash?", [
          { label: "Yes", p: 0.94 },
          { label: "No", p: 0.06 },
        ])}
        {card(r(101.07), "1 of 5", "Which theme fits this review?", [
          { label: "Performance", p: 0.05 },
          { label: "Connectivity", p: 0.08 },
          { label: "Gameplay", p: 0.79 },
          { label: "Pricing", p: 0.03 },
          { label: "Bugs", p: 0.05 },
        ])}
        {card(r(102.81), "rating", "Rate the sentiment, 1 to 5", [
          { label: "1", p: 0.01 },
          { label: "2", p: 0.02 },
          { label: "3", p: 0.07 },
          { label: "4", p: 0.28 },
          { label: "5", p: 0.62 },
        ])}
        {card(r(104.31), "rubric", "Did the agent's action follow the policy?", [
          { label: "Pass", p: 0.88 },
          { label: "Partial", p: 0.09 },
          { label: "Fail", p: 0.03 },
        ])}
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 109.19 — No paragraph back: a probability per option, and code acts on it.
// ─────────────────────────────────────────────────────────────────────────────
export const NoParagraph: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const dimLeft = interpolate(frame, [r(111.15), r(111.15) + 14], [1, 0.55], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 56, alignItems: "flex-start" }}>
        <div style={{ opacity: dimLeft }}>
          <CodeBlock
            title="chat LLM · reply"
            width={790}
            size={25}
            delay={2}
            markAt={r(116.2)}
            accent={C.qwen}
            lines={[
              { text: "Sure! This review seems to be" },
              { text: "mostly about connectivity, though" },
              { text: "it could also relate to performance," },
              { text: "depending on how you look at it…" },
              { text: "" },
              { text: "theme = regex.match(reply)", mark: "bad", note: "format drift" },
            ]}
          />
        </div>
        <CodeBlock
          title="Decision-1 · response"
          width={790}
          size={25}
          delay={r(111.15)}
          markAt={r(113.4)}
          lines={[
            { text: "{" },
            { text: '"Connectivity": 0.86,', indent: 1, mark: "good" },
            { text: '"Performance":  0.07,', indent: 1 },
            { text: '"Bugs":         0.03, …', indent: 1 },
            { text: "}" },
            { text: 'if p["Connectivity"] > 0.8:', mark: "good" },
            { text: 'route("netcode-team")', indent: 1, mark: "good", note: "acts now" },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 119.25 — Pitched for routing, classification, prioritization, verification,
// workflow control.
// ─────────────────────────────────────────────────────────────────────────────
export const UseCases: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Mark name="microsoft" size={56} delay={2} />
        <Kicker delay={4}>Microsoft pitches it for</Kicker>
      </div>
      <div style={{ display: "flex", gap: 22 }}>
        <UseCard at={r(120.6)} icon="branch" label="Routing" />
        <UseCard at={r(121.3)} icon="layers" label="Classification" />
        <UseCard at={r(122.3)} icon="flag" label="Prioritization" />
        <UseCard at={r(123.3)} icon="check" label="Verification" />
        <UseCard at={r(124.3)} icon="repeat" label="Workflow control" />
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 125.81 — The price tag: input priced, output free.
// ─────────────────────────────────────────────────────────────────────────────
export const PriceTag: SceneComponent = ({ start }) => {
  const r = rel(start);
  const scoreAt = r(132.21);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <CostSheet
        title="Microsoft-Decision-1 · pricing"
        width={1300}
        delay={2}
        lines={[
          { label: "Input tokens", unit: "per 1M tokens", price: "$0.042", weight: 1, at: r(127.35) },
          {
            label: "Output tokens",
            unit: "per 1M tokens",
            price: "$0",
            note: "free",
            weight: 0,
            accent: C.neon,
            at: r(130.53),
          },
        ]}
        note="“Output tokens are free.” — Microsoft"
        noteAt={r(131.4)}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <StrikeChip icon="file" label="an essay" at={scoreAt} strikeAt={scoreAt + 10} size={36} />
        <Arrow delay={scoreAt + 8} color={C.neon} width={100} />
        <Reveal delay={scoreAt + 14} y={14}>
          <div
            style={{
              padding: "16px 34px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}16`,
              boxShadow: glow(C.neon, 0.8),
              fontFamily: F.mono,
              fontSize: 34,
              color: C.neon,
            }}
          >
            Connectivity · 0.86
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 134.67 — Why the Xbox job fit: the themes were fixed; each review is one
// narrow question.
// ─────────────────────────────────────────────────────────────────────────────
export const XboxFit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sortAt = r(144.3);
  const pulse = interpolate(frame, [r(150.09), r(150.09) + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36, height: 90 }}>
        <Kicker delay={4}>Xbox Research</Kicker>
        <StrikeChip label="invent a category" at={r(140.6)} strikeAt={r(141.6)} size={28} />
        <StrikeChip label="summarize" at={r(142.2)} strikeAt={r(143.0)} size={28} />
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 2,
            color: C.gray,
            opacity: interpolate(frame, [r(137.6), r(137.6) + 12], [0, 1], clamp),
          }}
        >
          example themes
        </span>
      </div>
      <SortBins
        bins={THEMES}
        items={REVIEWS}
        question="Which theme?"
        binsAt={r(137.4)}
        locked
        lockAt={r(138.6)}
        sortAt={sortAt}
        every={20}
        travel={16}
        count={Math.floor((r(152.7) - sortAt) / 20)}
        height={700}
      />
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.neon,
          textShadow: textGlow(C.neon, 0.6),
          opacity: pulse,
        }}
      >
        1 review · 1 question · 1 pick
      </div>
    </AbsoluteFill>
  );
};
