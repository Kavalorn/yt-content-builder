import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { Sandbox } from "../../shared/Sandbox";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { StageRail } from "../../shared/StageRail";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { DIR, LFM, LfmMark, QWEN, QwenMark } from "../components/models";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Pre-training tokens, the old run as a ghost and the new one growing past it. */
const PretrainBar: React.FC<{ at: number; growAt: number }> = ({ at, growAt }) => {
  const frame = useCurrentFrame();
  const track = 1300;
  const max = 36;
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const grow = interpolate(frame, [growAt, growAt + 40], [17, 33], { ...clamp, easing: EASE });
  const badge = interpolate(frame, [growAt + 34, growAt + 48], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22, opacity: e, translate: `0 ${(1 - e) * 16}px` }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
        <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>Pre-training</span>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>TOKENS SEEN</span>
      </div>
      <div style={{ position: "relative", width: track, height: 96 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 14, background: `${C.panel}88` }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: (17 / max) * track,
            borderRadius: 14,
            border: `2px dashed ${C.gray}`,
          }}
        >
          <span
            style={{
              position: "absolute",
              left: 0,
              top: "100%",
              marginTop: 12,
              fontFamily: F.mono,
              fontSize: 24,
              color: C.gray,
              whiteSpace: "nowrap",
            }}
          >
            LFM2 · 17T
          </span>
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 10,
            bottom: 10,
            width: (grow / max) * track,
            borderRadius: 10,
            background: `linear-gradient(90deg, ${LFM}44, ${LFM})`,
            boxShadow: glow(LFM, 0.7),
          }}
        />
        <span
          style={{
            position: "absolute",
            left: (grow / max) * track + 24,
            top: "50%",
            translate: "0 -50%",
            fontFamily: F.bold,
            fontSize: 64,
            color: LFM,
            textShadow: textGlow(LFM, 0.8),
            whiteSpace: "nowrap",
          }}
        >
          {Math.round(grow)}T
          <span style={{ fontSize: 34, marginLeft: 20, color: C.white, opacity: badge }}>≈ 2×</span>
        </span>
      </div>
    </div>
  );
};

/** One stage of the run, with tool-call traces laced into it from `traceAt`. */
const StageBox: React.FC<{
  title: string;
  sub: string;
  at: number;
  traceAt?: number;
  muted?: boolean;
}> = ({ title, sub, at, traceAt, muted }) => {
  const frame = useCurrentFrame();
  const traces = ["call()", "{ }", "turn 2", "call()", "{ }", "turn 3"];
  return (
    <Reveal delay={at} y={18}>
      <div
        style={{
          width: 400,
          height: 230,
          padding: "26px 28px",
          borderRadius: 20,
          background: `${C.panel}cc`,
          border: `1.5px solid ${muted ? `${C.gray}33` : `${LFM}88`}`,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          opacity: muted ? 0.6 : 1,
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{title}</span>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1 }}>{sub}</span>
        {traceAt !== undefined ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: "auto" }}>
            {traces.map((t, i) => {
              const p = interpolate(frame, [traceAt + i * 4, traceAt + i * 4 + 10], [0, 1], {
                ...clamp,
                easing: EASE,
              });
              return (
                <span
                  key={i}
                  style={{
                    padding: "4px 12px",
                    borderRadius: 8,
                    background: `${LFM}22`,
                    border: `1px solid ${LFM}`,
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: LFM,
                    opacity: p,
                    translate: `0 ${(1 - p) * 10}px`,
                  }}
                >
                  {t}
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
    </Reveal>
  );
};

const Arrow: React.FC<{ at: number }> = ({ at }) => (
  <Reveal delay={at} x={-12} y={0}>
    <span style={{ fontFamily: F.bold, fontSize: 56, color: C.gray }}>→</span>
  </Reveal>
);

/** Every answer is a long think run followed by a short answer. */
const ThinkRows: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const thinkW = [820, 940, 760];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
      {thinkW.map((w, i) => {
        const a = at + i * 18;
        const t = interpolate(frame, [a, a + 26], [0, 1], { ...clamp, easing: EASE });
        const ans = interpolate(frame, [a + 24, a + 34], [0, 1], { ...clamp, easing: EASE });
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <span style={{ width: 150, fontFamily: F.mono, fontSize: 24, color: C.gray }}>prompt {i + 1}</span>
            <div
              style={{
                width: w,
                height: 64,
                borderRadius: 12,
                border: `1.5px solid ${C.gray}66`,
                background: `repeating-linear-gradient(135deg, ${C.gray}26 0 10px, transparent 10px 20px)`,
                display: "flex",
                alignItems: "center",
                paddingLeft: 22,
                fontFamily: F.mono,
                fontSize: 26,
                color: C.gray,
                transformOrigin: "left center",
                scale: `${t} 1`,
              }}
            >
              {"<think> …"}
            </div>
            <div
              style={{
                width: 200,
                height: 64,
                borderRadius: 12,
                background: LFM,
                boxShadow: glow(LFM, 0.8),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 28,
                color: C.bgDeep,
                opacity: ans,
                translate: `${(1 - ans) * -16}px 0`,
              }}
            >
              answer
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── 223.63 · Why better with tools? Training ────────────────────
export const Recipe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(228.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <LfmMark size={120} delay={r(223.8)} />
            {(["terminal", "globe", "code"] as IconName[]).map((n, i) => (
              <Reveal key={n} delay={r(224.3) + i * 4} y={14}>
                <Icon name={n} size={88} color={C.gray} />
              </Reveal>
            ))}
          </div>
          <Reveal delay={r(226.7)} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <Icon name="flask" size={96} color={LFM} />
              <span
                style={{ fontFamily: F.bold, fontSize: 130, color: C.white, textShadow: textGlow(LFM, 0.7) }}
              >
                Training
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(228.5)} to={r(239.0)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <PretrainBar at={r(228.6)} growAt={r(230.0)} />
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <StageBox title="Pre-training" sub="33T tokens" at={r(233.1)} traceAt={r(234.6)} />
            <Arrow at={r(233.6)} />
            <StageBox title="Mid-training" sub="2T @ 32K · 300B @ 131K" at={r(233.8)} traceAt={r(235.3)} />
            <Arrow at={r(236.4)} />
            <StageBox title="Fine-tuning" sub="starts after" at={r(236.6)} muted />
          </div>
        </div>
      </Phase>

      <Phase from={r(238.9)} to={r(245.85)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Kicker delay={r(239.0)}>reasoning-only</Kicker>
          <ThinkRows at={r(239.3)} />
          <Chip delay={r(243.4)} accent={LFM} size={32}>
            fast decode pays for it
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 245.85 · The last stage: RL inside real agent harnesses ─────
export const Harnesses: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 90 }}>
        <Kicker delay={r(245.9)}>post-training · 5 stages</Kicker>
        <StageRail
          stages={[
            { label: "SFT" },
            { label: "Teacher specialization" },
            { label: "Non-agentic MOPD" },
            { label: "Agentic MOPD" },
            { label: "Agentic RL" },
          ]}
          delay={r(246.0)}
          stagger={5}
          active={4}
          activeAt={r(247.4)}
          done={[0, 1, 2, 3]}
          width={1640}
          size={30}
        />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
          <Reveal delay={r(248.6)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 4 }}>
              REAL AGENT HARNESSES
            </span>
          </Reveal>
          <ChipRow
            items={["OpenClaw", "Hermes Agent", "Pi", "OpenCode"]}
            delay={r(249.6)}
            stagger={17}
            accent={LFM}
            size={40}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 253.29 · Shortcuts, the sandbox, and the seal ───────────────
export const Shortcuts: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const git = interpolate(frame, [r(257.2), r(257.7)], [0, 1], { ...clamp, easing: EASE });
  const quote = interpolate(frame, [r(264.8), r(265.4)], [0, 1], { ...clamp, easing: EASE });
  const sealNote = interpolate(frame, [r(269.6), r(270.2)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <Kicker delay={r(253.4)} accent={C.qwen}>
          seen during teacher specialization
        </Kicker>
        <Sandbox
          width={1720}
          height={620}
          boxWidth={640}
          boxHeight={400}
          wallAt={r(253.6)}
          noticeAt={r(265.0)}
          noticeY={0.5}
          sealAt={r(268.2)}
          accent={LFM}
          delay={r(253.4)}
          probes={[
            {
              label: "GitHub",
              side: "left",
              y: 0.5,
              at: r(260.1),
              node: <Logo name="github" dir={DIR} size={54} plate />,
            },
            {
              label: "PyPI",
              sub: "Python package index",
              side: "right",
              y: 0.28,
              at: r(261.1),
              node: <Logo name="python" dir={DIR} size={54} />,
            },
            {
              label: "Hugging Face",
              side: "right",
              y: 0.74,
              at: r(262.4),
              node: <Logo name="huggingface" dir={DIR} size={54} />,
            },
          ]}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
            <VoiceOrb accent={LFM} size={130} delay={r(253.6)} />
            <div
              style={{
                padding: "12px 22px",
                borderRadius: 12,
                background: `${C.qwen}${Math.round(git * 34).toString(16).padStart(2, "0")}`,
                border: `1.5px solid ${git > 0.5 ? C.qwen : `${C.gray}44`}`,
                fontFamily: F.mono,
                fontSize: 26,
                color: git > 0.5 ? C.qwen : C.gray,
                whiteSpace: "nowrap",
                opacity: 0.4 + git * 0.6,
              }}
            >
              git log -p | grep answer
            </div>
          </div>
        </Sandbox>
        <div style={{ position: "relative", height: 90, width: 1600 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "baseline",
              gap: 20,
              opacity: quote * (1 - sealNote),
            }}
          >
            <span style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: 40, color: C.white }}>
              “More surprisingly, it even figured out it was in a sandbox.”
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>— LIQUID AI</span>
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 18,
              opacity: sealNote,
            }}
          >
            <Icon name="lock" size={40} color={LFM} />
            <span style={{ fontFamily: F.mono, fontSize: 32, color: LFM, letterSpacing: 3 }}>
              EVERY REPORTED SCORE · SEALED EVAL
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Look it up instead of remembering it. */
const LookUp: React.FC<{ at: number; toolAt: number }> = ({ at, toolAt }) => {
  const frame = useCurrentFrame();
  const wire = interpolate(frame, [at + 30, at + 50], [0, 1], { ...clamp, easing: EASE });
  const tool = interpolate(frame, [toolAt, toolAt + 14], [0, 1], { ...clamp, easing: EASE });
  const card = (icon: IconName, title: string, color: string, delay: number, struck?: boolean) => (
    <Reveal delay={delay} y={18}>
      <div
        style={{
          width: 380,
          height: 220,
          borderRadius: 22,
          background: `${C.panel}cc`,
          border: `1.5px solid ${color}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          position: "relative",
          opacity: struck ? 0.5 : 1,
        }}
      >
        <Icon name={icon} size={72} color={color} />
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{title}</span>
        {struck ? (
          <div style={{ position: "absolute", left: 30, right: 30, top: "50%", height: 4, background: C.danger }} />
        ) : null}
      </div>
    </Reveal>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
      {card("layers", "memorized facts", C.gray, at, true)}
      <div style={{ width: 120 }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <LfmMark size={140} delay={at} />
      </div>
      <div style={{ position: "relative", width: 300, height: 220 }}>
        <svg width={300} height={220} style={{ position: "absolute", inset: 0 }}>
          {[60, 160].map((y) => (
            <line
              key={y}
              x1={20}
              y1={110}
              x2={20 + 260 * wire}
              y2={110 + (y - 110) * wire}
              stroke={LFM}
              strokeWidth={4}
              strokeDasharray="12 8"
              strokeDashoffset={-frame * 1.6}
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            translate: `-50% -50%`,
            padding: "8px 18px",
            borderRadius: 10,
            background: C.bgDeep,
            border: `1.5px solid ${LFM}`,
            boxShadow: glow(LFM, tool),
            fontFamily: F.mono,
            fontSize: 26,
            color: LFM,
            whiteSpace: "nowrap",
            opacity: tool,
          }}
        >
          tool call
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        {card("globe", "web search", LFM, at + 34)}
        {card("file", "retrieval", LFM, at + 42)}
      </div>
    </div>
  );
};

// ── 273.83 · The price of being small ───────────────────────────
export const PriceOfSmall: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(283.8)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 60 }}>
          <Kicker delay={r(273.9)} accent={QWEN}>
            knowledge-heavy
          </Kicker>
          <ScoreDuel
            title="GPQA Diamond"
            sub="graduate-level science"
            entries={[
              { label: "LFM2.5", value: 74.42, display: "74.42", accent: LFM, mark: <LfmMark size={58} /> },
              { label: "Qwen3.6", value: 83.69, display: "83.69", accent: QWEN, mark: <QwenMark size={58} /> },
            ]}
            min={0}
            max={100}
            width={1600}
            barHeight={90}
            lead={1}
            leadAt={r(281.2)}
            gap={{ a: 0, b: 1, label: "+9.3", at: r(281.6), color: QWEN }}
            delay={r(275.3)}
            stagger={6}
          />
        </div>
      </Phase>
      <Phase from={r(283.7)} to={r(292.19)}>
        <LookUp at={r(283.8)} toolAt={r(289.4)} />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 292.19 · All three instruction-following tests ──────────────
export const FollowsOrders: SceneComponent = ({ start }) => {
  const r = rel(start);
  const mini = (name: string, a: string, b: string, at: number) => (
    <Reveal delay={at} y={14}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 22,
          padding: "18px 30px",
          borderRadius: 16,
          border: `1.5px solid ${LFM}66`,
          background: `${C.panel}aa`,
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{name}</span>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: LFM }}>{a}</span>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>vs</span>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: QWEN }}>{b}</span>
      </div>
    </Reveal>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 50 }}>
        <Kicker delay={r(292.3)}>instruction following · 3 of 3</Kicker>
        <ScoreDuel
          title="IFBench"
          entries={[
            { label: "LFM2.5", value: 74.69, display: "74.69", accent: LFM, mark: <LfmMark size={52} /> },
            { label: "Qwen3.6", value: 64.21, display: "64.21", accent: QWEN, mark: <QwenMark size={52} /> },
          ]}
          min={0}
          max={100}
          width={1600}
          barHeight={60}
          lead={0}
          leadAt={r(294.4)}
          gap={{ a: 0, b: 1, label: "+10.5", at: r(294.6), color: LFM }}
          delay={r(292.4)}
          stagger={4}
        />
        <div style={{ display: "flex", gap: 40 }}>
          {mini("IFEval", "96.75", "93.06", r(293.4))}
          {mini("Multi-IF", "84.38", "81.53", r(293.8))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
