import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { CodeBlock } from "../../shared/CodeBlock";
import { ContextBudget, type BudgetSegment } from "../../shared/ContextBudget";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { RoundTrips } from "../../shared/RoundTrips";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ── Held off ───────────────────────────────────────────────────── */

const TOOLS = [
  "IDE agent",
  "CLI agent",
  "Desktop app",
  "Browser agent",
  "Chat client",
  "Review bot",
  "Pi",
  "Cloud agent",
  "Notebook AI",
  "Workflow tool",
  "Support bot",
  "Data agent",
];

const ToolTile: React.FC<{ label: string; at: number; plugAt: number; holdAt: number }> = ({ label, at, plugAt, holdAt }) => {
  const frame = useCurrentFrame();
  const isPi = label === "Pi";
  const plug = interpolate(frame, [plugAt, plugAt + 8], [0, 1], { ...clamp, easing: EASE });
  const hold = interpolate(frame, [holdAt, holdAt + 10], [0, 1], clamp);
  return (
    <Reveal delay={at} y={16}>
      <div
        style={{
          width: 360,
          height: 150,
          borderRadius: 16,
          border: `1px solid ${isPi ? C.neon : `${C.gray}55`}`,
          background: isPi ? `${C.neon}12` : `${C.panel}cc`,
          boxShadow: isPi ? glow(C.neon, 0.5) : "none",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 14,
          position: "relative",
        }}
      >
        <span style={{ fontFamily: isPi ? F.display : F.bold, fontSize: isPi ? 54 : 30, color: isPi ? C.white : C.gray }}>{label}</span>
        {isPi ? (
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontFamily: F.mono,
              fontSize: 20,
              color: C.neon,
              opacity: hold,
            }}
          >
            <Icon name="clock" size={22} color={C.neon} />
            holding off
          </span>
        ) : (
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 14px",
              borderRadius: 8,
              background: `${C.teal}33`,
              border: `1px solid ${C.teal}`,
              fontFamily: F.mono,
              fontSize: 20,
              color: C.white,
              opacity: plug,
              translate: `0px ${(1 - plug) * 8}px`,
            }}
          >
            <Icon name="link" size={20} color={C.neon} />
            MCP
          </span>
        )}
      </div>
    </Reveal>
  );
};

export const HeldOff: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(150.32) + 8} style={{ flexDirection: "column", gap: 40 }}>
        <Kicker delay={r(144.4)}>MCP · across agent tooling</Kicker>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 360px)", gap: 26 }}>
          {TOOLS.map((t, i) => (
            <ToolTile key={t} label={t} at={r(144.4) + i * 2} plugAt={r(145.0) + i * 4} holdAt={r(147.6)} />
          ))}
        </div>
      </Phase>
      <Phase from={r(150.32)} to={r(155.66) + 2} style={{ flexDirection: "column", gap: 40 }}>
        <Kicker delay={r(150.4)}>pi 1.0 · how MCP gets in</Kicker>
        <BranchFork
          trunk={{ label: "MCP", sub: "in Pi 1.0" }}
          branches={[
            { label: "The obvious way", sub: "native tool calls", accent: C.gray },
            { label: "Codemode", sub: "through code", accent: C.neon },
          ]}
          active={1}
          activeAt={r(154.02)}
          delay={r(150.5)}
          width={1500}
          height={520}
          nodeWidth={440}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/* ── Code mode ──────────────────────────────────────────────────── */

export const CodeMode: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Kicker delay={r(155.8)}>code mode · as agent tools use the term</Kicker>
      <div style={{ display: "flex", gap: 110, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Reveal delay={r(157.3)} y={12}>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon, textShadow: textGlow(C.neon, 0.5) }}>Writes code</span>
          </Reveal>
          <RoundTrips
            left={{ label: "Model", icon: "sparkle" }}
            right={{ label: "Tools", icon: "server" }}
            mode="batched"
            trips={4}
            scriptLabel="{ } little script"
            resultLabel="one result"
            counterLabel="model turns"
            at={r(158.6)}
            every={14}
            delay={r(157.4)}
            width={760}
            height={640}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Reveal delay={r(161.9)} y={12}>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>One call at a time</span>
          </Reveal>
          <RoundTrips
            left={{ label: "Model", icon: "sparkle" }}
            right={{ label: "Tools", icon: "server" }}
            mode="sequential"
            trips={4}
            counterLabel="model turns"
            at={r(162.3)}
            every={7}
            delay={r(162.0)}
            width={760}
            height={640}
            accent={C.qwen}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── Beyond text ────────────────────────────────────────────────── */

const PICKER: { provider: string; model: string; virtual?: boolean }[] = [
  { provider: "anthropic", model: "claude" },
  { provider: "openai", model: "gpt" },
  { provider: "google", model: "gemini" },
  { provider: "extension", model: "your-virtual-model", virtual: true },
];

const ModelPicker: React.FC<{ at: number; virtualAt: number; layerAt: number }> = ({ at, virtualAt, layerAt }) => {
  const frame = useCurrentFrame();
  const layer = interpolate(frame, [layerAt, layerAt + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ position: "relative", padding: 34 }}>
      {/* the model layer, outlined once the narration names it */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 26,
          border: `2px solid ${C.neon}`,
          boxShadow: glow(C.neon, 0.6),
          opacity: layer,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 34,
          top: -18,
          padding: "2px 14px",
          background: C.bg,
          fontFamily: F.mono,
          fontSize: 22,
          color: C.neon,
          letterSpacing: 2,
          opacity: layer,
        }}
      >
        MODEL LAYER
      </div>
      <Reveal delay={at} y={20}>
        <div
          style={{
            width: 820,
            borderRadius: 18,
            border: `1px solid ${C.teal}66`,
            background: `${C.panel}ee`,
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "14px 24px", fontFamily: F.mono, fontSize: 22, color: C.gray, borderBottom: `1px solid ${C.teal}33` }}>
            ❯ /model
          </div>
          {PICKER.map((m, i) => {
            const t = m.virtual ? virtualAt : at + 6 + i * 4;
            const e = interpolate(frame, [t, t + 12], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={m.model}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  height: 82,
                  margin: m.virtual ? "10px 14px 14px" : 0,
                  padding: "0 24px",
                  borderRadius: m.virtual ? 12 : 0,
                  border: m.virtual ? `2px dashed ${C.neon}` : "none",
                  background: m.virtual ? `${C.neon}12` : "transparent",
                  opacity: e,
                  translate: `0px ${(1 - e) * 16}px`,
                }}
              >
                <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, width: 190 }}>{m.provider}</span>
                <span style={{ fontFamily: F.mono, fontSize: 28, color: m.virtual ? C.white : C.gray }}>{m.model}</span>
                {m.virtual ? (
                  <span
                    style={{
                      marginLeft: "auto",
                      fontFamily: F.bold,
                      fontSize: 22,
                      color: C.bg,
                      background: C.neon,
                      padding: "4px 14px",
                      borderRadius: 8,
                    }}
                  >
                    virtual
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </Reveal>
    </div>
  );
};

export const BeyondText: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(171.02) + 8} style={{ flexDirection: "column", gap: 40 }}>
        <Kicker delay={r(165.3)}>the same door · beyond language models</Kicker>
        <CodeBlock
          title="codemode · sketch"
          delay={r(165.4)}
          markAt={r(169.38)}
          size={30}
          width={1500}
          lines={[
            { text: "// written by the model, run by Pi" },
            { text: 'const bugs = await github.search("crash")', note: "MCP tool" },
            { text: "const summary = digest(bugs)" },
            { text: 'const cover = await image.generate("release art")', mark: "good", note: "image model" },
            { text: "return { summary, cover }" },
          ]}
        />
      </Phase>
      <Phase from={r(171.02)} to={r(180.56) + 2} style={{ flexDirection: "row", gap: 70 }}>
        <Reveal delay={r(171.2)} y={20}>
          <div
            style={{
              width: 420,
              padding: "40px 36px",
              borderRadius: 22,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}0f`,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 20,
            }}
          >
            <Icon name="layers" size={70} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Extension</span>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>registers a model</span>
          </div>
        </Reveal>
        <Reveal delay={r(171.9)} y={0}>
          <span style={{ fontFamily: F.mono, fontSize: 60, color: C.neon }}>→</span>
        </Reveal>
        <ModelPicker at={r(171.5)} virtualAt={r(172.6)} layerAt={r(175.6)} />
      </Phase>
    </AbsoluteFill>
  );
};

/* ── Deferred tool loading ──────────────────────────────────────── */

const SERVERS = ["github", "browser", "database"];
const TOOLS_PER = 6;
const TOOL_SIZE = 2.3;

const upfront = (from: number): BudgetSegment[] => [
  { size: 4, kind: "system", at: from },
  ...Array.from({ length: SERVERS.length * TOOLS_PER }, (_, i) => ({ size: TOOL_SIZE, kind: "tool" as const, at: from + 6 + i * 3 })),
];

export const Deferred: SceneComponent = ({ start }) => {
  const r = rel(start);
  const a = r(190.3);
  const b = r(195.3);
  const firstMsgA = r(193.4);
  const toolsA = upfront(a);
  const lastA = toolsA.length;
  const stubs = SERVERS.length * TOOLS_PER;

  const deferred: BudgetSegment[] = [
    { size: 4, kind: "system", at: b },
    ...Array.from({ length: stubs }, (_, i) => ({ size: 0.3, kind: "stub" as const, at: b + 6 + i })),
    { size: 3, kind: "chat", at: r(197.0) },
    { size: 2, kind: "chat", at: r(199.0) },
    { size: TOOL_SIZE, kind: "tool", at: r(199.9) },
    { size: 2, kind: "chat", at: r(200.6) },
    { size: TOOL_SIZE, kind: "tool", at: r(201.0) },
  ];
  const chatIdx = 1 + stubs;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(190.06) + 8} style={{ flexDirection: "column", gap: 44 }}>
        <Kicker delay={r(180.7)}>deferred tool loading</Kicker>
        <CodeBlock
          title="one tool, as the model sees it"
          delay={r(185.46)}
          size={30}
          width={1400}
          lines={[
            { text: "{" },
            { text: '"name": "create_issue",', indent: 1 },
            { text: '"description": "Create an issue in a repository. Use when…",', indent: 1 },
            { text: '"parameters": { "title": "string", "body": "string", "labels": "string[]" }', indent: 1 },
            { text: "}" },
          ]}
        />
        <Reveal delay={r(187.4)} y={14}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: F.mono, fontSize: 30, color: C.qwen }}>
            <Icon name="file" size={34} color={C.qwen} />
            × every tool · in the context window
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(190.06)} to={r(201.82) + 2} style={{ flexDirection: "column", gap: 70 }}>
        <ContextBudget
          label="Every tool, up front"
          segments={[...toolsA, { size: 3, kind: "chat", at: firstMsgA }]}
          capacity={100}
          delay={a}
          brackets={SERVERS.map((s, k) => ({
            from: 1 + k * TOOLS_PER,
            to: (k + 1) * TOOLS_PER,
            label: `${s} · MCP`,
            at: a + 8 + k * TOOLS_PER * 3,
          }))}
          marker={{ after: lastA - 1, label: "first message", at: firstMsgA }}
          meterLabel="of context"
        />
        <ContextBudget
          label="Deferred"
          sub="names only, until needed"
          segments={deferred}
          capacity={100}
          delay={b}
          brackets={[
            { from: chatIdx + 2, to: chatIdx + 2, label: "loaded", at: r(199.9), color: C.qwen },
            { from: chatIdx + 4, to: chatIdx + 4, label: "loaded", at: r(201.0), color: C.qwen },
          ]}
          marker={{ after: chatIdx - 1, label: "first message", at: r(197.0) }}
          meterLabel="of context"
        />
      </Phase>
    </AbsoluteFill>
  );
};

/* ── Side by side ───────────────────────────────────────────────── */

const PairCard: React.FC<{ at: number; icon: IconName; title: string; sub: string; accent: string }> = ({ at, icon, title, sub, accent }) => (
  <Reveal delay={at} y={24}>
    <div
      style={{
        width: 600,
        height: 260,
        borderRadius: 22,
        border: `1px solid ${accent}`,
        background: `${accent}10`,
        boxShadow: glow(accent, 0.4),
        display: "flex",
        alignItems: "center",
        gap: 30,
        padding: "0 44px",
      }}
    >
      <Icon name={icon} size={86} color={accent} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>{title}</span>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{sub}</span>
      </div>
    </div>
  </Reveal>
);

export const SideBySide: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const growAt = r(206.4);
  const fixAt = r(209.4);
  const grow = interpolate(frame, [growAt, growAt + 24], [0, 0.46], { ...clamp, easing: EASE });
  const fix = interpolate(frame, [fixAt, fixAt + 22], [0, 1], { ...clamp, easing: EASE });
  const fill = grow - (0.46 - 0.07) * fix;
  const tone = fix > 0.5 ? C.neon : C.qwen;
  const W = 1500;

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <PairCard at={r(202.0)} icon="link" title="MCP" sub="through Codemode" accent={C.neon} />
        <Reveal delay={r(202.5)} y={0}>
          <span style={{ fontFamily: F.display, fontSize: 90, color: C.gray }}>+</span>
        </Reveal>
        <PairCard at={r(202.8)} icon="download" title="Deferred tools" sub="loaded on demand" accent={C.neon} />
      </div>
      <Reveal delay={r(205.34)} y={20}>
        <div style={{ width: W }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>context, before the first message</span>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: tone }}>{fix > 0.5 ? "on demand" : "tool descriptions"}</span>
          </div>
          <div style={{ position: "relative", height: 90, borderRadius: 14, border: `1px solid ${C.gray}55`, background: `${C.bgDeep}cc`, overflow: "hidden" }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: W,
                background: `linear-gradient(90deg, ${tone}88, ${tone}44)`,
                transform: `scaleX(${Math.max(0, fill)})`,
                transformOrigin: "left",
              }}
            />
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/* ── Subscribe ──────────────────────────────────────────────────── */

export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(212.4)} pressAt={r(214.3)} />
    </AbsoluteFill>
  );
};
