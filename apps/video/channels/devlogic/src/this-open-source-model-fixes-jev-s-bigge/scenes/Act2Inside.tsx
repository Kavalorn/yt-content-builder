import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { ReliabilityDiagram } from "../../shared/ReliabilityDiagram";
import { Phase } from "../../shared/Scene";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ProbBars } from "../components/ProbBars";
import { PromptTrack, trackLayout, type PromptSeg } from "../components/PromptTrack";
import { PAD, Stage, Tag } from "../components/Stage";
import { TicketCard } from "../components/TicketCard";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

const LOGOS = "yt-video-37";

// The one prompt layout of act 2. Every scene that draws it uses these
// widths, so the strip never jumps between cuts.
const TRACK_W = 1680;
const TRACK_H = 124;
const TRACK_X = 120;
const BASE: PromptSeg[] = [
  { label: "situation", kind: "context", w: 1.3 },
  { label: "question", kind: "context", w: 1.1 },
  { label: "thinking…", kind: "think", w: 3.2 },
  { label: "question", kind: "repeat", w: 1.1 },
  { label: "billing", kind: "option", w: 0.9 },
  { label: "returns", kind: "option", w: 0.9 },
  { label: "shipping", kind: "option", w: 0.9 },
  { label: "other", kind: "option", w: 0.8 },
  { label: "answer", kind: "answer", w: 0.9 },
];
const LAY = trackLayout(BASE, TRACK_W);
const OPTIONS = [4, 5, 6, 7];
const ANSWER = 8;

/** Every segment already on screen — for the scenes that inherit the strip. */
const settled = (over: Partial<Record<number, Partial<PromptSeg>>> = {}): PromptSeg[] =>
  BASE.map((s, i) => ({ ...s, at: -30, fill: 1, ...over[i] }));

/** A thin bracket over a run of segments, with a label. */
const Brace: React.FC<{ from: number; to: number; label: string; color: string; at: number; top: number }> = ({
  from,
  to,
  label,
  color,
  at,
  top,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  const x1 = TRACK_X + LAY[from].x;
  const x2 = TRACK_X + LAY[to].x + LAY[to].w;
  return (
    <div style={{ position: "absolute", left: x1, top, width: x2 - x1, opacity: e }}>
      <Tag color={color} size={24} style={{ textAlign: "center", marginBottom: 10 }}>
        {label}
      </Tag>
      <div
        style={{
          height: 14,
          borderTop: `3px solid ${color}`,
          borderLeft: `3px solid ${color}`,
          borderRight: `3px solid ${color}`,
          borderRadius: "8px 8px 0 0",
          transformOrigin: "center",
          scale: `${e} 1`,
        }}
      />
    </div>
  );
};

// ── 67.47 · Reason and stay honest ───────────────────────────────
export const Recipe: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const build = r(72.41);
  const base = ramp(frame, r(72.6), 16);
  const lora = ramp(frame, r(75.6), 14);
  const head = ramp(frame, r(79.0), 14);
  const whole = ramp(frame, r(80.4), 14);
  const pill = (icon: IconName, text: string, at: number, color: string) => {
    const e = ramp(frame, at, 14);
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "30px 46px",
          borderRadius: 999,
          background: `${C.panel}dd`,
          border: `2px solid ${color}`,
          boxShadow: glow(color, 0.6),
          opacity: e,
          translate: `0px ${(1 - e) * 20}px`,
        }}
      >
        <Icon name={icon} size={60} color={color} />
        <span style={{ fontFamily: F.bold, fontSize: 60, color: C.white }}>{text}</span>
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <Phase from={0} to={build} style={{ padding: PAD }}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          {pill("sparkle", "Reasoning", r(68.6), C.neon)}
          <span style={{ fontFamily: F.display, fontSize: 90, color: C.gray, opacity: ramp(frame, r(69.8)) }}>+</span>
          {pill("target", "Honest numbers", r(70.4), C.neon)}
        </div>
      </Phase>

      <Phase from={build} to={r(81.6)} style={{ padding: PAD }}>
        <div style={{ position: "relative", width: 1300, height: 640 }}>
          {/* base model */}
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              width: 1100,
              height: 250,
              borderRadius: 26,
              background: `linear-gradient(180deg, ${C.panel}, ${C.bgDeep})`,
              border: `2px solid ${C.teal}`,
              display: "flex",
              alignItems: "center",
              gap: 40,
              padding: "0 56px",
              boxSizing: "border-box",
              opacity: base,
              translate: `0px ${(1 - base) * 40}px`,
            }}
          >
            <Logo name="qwen" dir={LOGOS} size={120} plate delay={r(72.6)} />
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontFamily: F.bold, fontSize: 78, color: C.white }}>Qwen 3.5</div>
              <Tag color={C.gray} size={26}>
                9B · base model
              </Tag>
            </div>
          </div>
          {/* low-rank adapter */}
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 272,
              width: 1100,
              height: 74,
              borderRadius: 16,
              background: `repeating-linear-gradient(90deg, ${C.teal}66 0 18px, ${C.teal}22 18px 26px)`,
              border: `2px solid ${C.teal}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 36px",
              boxSizing: "border-box",
              opacity: lora,
              translate: `0px ${(1 - lora) * -40}px`,
            }}
          >
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>LoRA adapter</span>
            <Tag color={C.neon}>low-rank · small</Tag>
          </div>
          {/* pointer head */}
          <div
            style={{
              position: "absolute",
              left: 290,
              bottom: 368,
              width: 520,
              height: 120,
              borderRadius: 22,
              background: `${C.neon}1f`,
              border: `3px solid ${C.neon}`,
              boxShadow: glow(C.neon, 1.2),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 22,
              opacity: head,
              translate: `0px ${(1 - head) * -40}px`,
            }}
          >
            <Icon name="target" size={54} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 50, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>
              Pointer head
            </span>
          </div>
          {/* the whole thing */}
          <div
            style={{
              position: "absolute",
              left: 1140,
              bottom: 0,
              height: 488,
              width: 30,
              borderTop: `3px solid ${C.neon}`,
              borderRight: `3px solid ${C.neon}`,
              borderBottom: `3px solid ${C.neon}`,
              borderRadius: "0 12px 12px 0",
              opacity: whole,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 1196,
              bottom: 214,
              fontFamily: F.display,
              fontSize: 64,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
              opacity: whole,
              translate: `${(1 - whole) * -16}px 0px`,
            }}
          >
            Jeeves
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 81.33 · What it reads, what it writes ────────────────────────
export const PromptLayout: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const segs: PromptSeg[] = BASE.map((s, i) => {
    const at = [r(81.8), r(83.0), r(84.3), r(87.5), r(88.1), r(88.3), r(88.5), r(88.7), 9999][i];
    return { ...s, at, fill: 50 };
  });
  const top = 470;
  return (
    <AbsoluteFill>
      <Brace from={0} to={1} label="reads" color={C.gray} at={r(82.6)} top={top - 90} />
      <Brace from={2} to={2} label="writes" color={C.neon} at={r(84.6)} top={top - 90} />
      <Brace from={3} to={7} label="repeated" color={C.teal} at={r(87.6)} top={top - 90} />
      <PromptTrack segments={segs} width={TRACK_W} height={TRACK_H} style={{ position: "absolute", left: TRACK_X, top }} />
    </AbsoluteFill>
  );
};

// ── 89.73 · The pointer head ─────────────────────────────────────
const SCORES = [0.92, 0.86, 0.34, 0.14];

export const PointerHead: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const top = 200;
  const vTop = top + TRACK_H + 30;
  const cell = 24;
  const cells = 6;
  const vBottom = vTop + cells * (cell + 5);
  const textEnd = r(93.79);
  const soft = r(101.89);
  const typed = Math.round(interpolate(frame, [r(90.3), r(91.3)], [0, 7], clamp));
  const strike = ramp(frame, r(92.2), 10);
  const aVec = ramp(frame, r(95.0), 12);
  const oVec = ramp(frame, r(97.4), 12);
  const arcs = ramp(frame, r(99.0), 18);
  const scores = ramp(frame, r(100.6), 16);
  const ax = TRACK_X + LAY[ANSWER].cx;

  const vec = (cx: number, color: string, e: number, seed: number) => (
    <div
      key={`v-${seed}`}
      style={{
        position: "absolute",
        left: cx - cell / 2,
        top: vTop,
        display: "flex",
        flexDirection: "column",
        gap: 5,
        opacity: e,
        translate: `0px ${(1 - e) * -12}px`,
      }}
    >
      {Array.from({ length: cells }, (_, k) => {
        const v = Math.abs(Math.sin(seed * 12.9 + k * 4.1));
        return (
          <div
            key={k}
            style={{
              width: cell,
              height: cell,
              borderRadius: 5,
              background: color,
              opacity: 0.25 + v * 0.75,
            }}
          />
        );
      })}
    </div>
  );

  return (
    <AbsoluteFill>
      <PromptTrack
        segments={settled({ [ANSWER]: { at: r(89.9), litAt: r(89.9) } })}
        width={TRACK_W}
        height={TRACK_H}
        style={{ position: "absolute", left: TRACK_X, top }}
      />

      {/* the answer is never written as text */}
      <Phase from={0} to={textEnd} style={{ alignItems: "flex-end", justifyContent: "flex-start" }}>
        <div
          style={{
            position: "absolute",
            right: 120,
            top: vTop + 40,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 20,
            opacity: ramp(frame, r(90.2)),
          }}
        >
          <Tag color={C.gray} size={24}>
            text output
          </Tag>
          <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 30 }}>
            <div
              style={{
                position: "relative",
                fontFamily: F.mono,
                fontSize: 110,
                color: strike > 0.5 ? C.gray : C.white,
                padding: "10px 34px",
                borderRadius: 18,
                border: `2px solid ${C.gray}66`,
                background: `${C.panel}cc`,
                minWidth: 560,
              }}
            >
              {'"Billing"'.slice(0, typed + 1)}
              {typed < 7 ? <span style={{ color: C.neon }}>▍</span> : null}
              <div
                style={{
                  position: "absolute",
                  left: 20,
                  right: 20,
                  top: "52%",
                  height: 8,
                  background: C.danger,
                  boxShadow: glow(C.danger, 1),
                  transformOrigin: "left center",
                  scale: `${strike} 1`,
                }}
              />
            </div>
            <div style={{ opacity: strike }}>
              <Icon name="cross" size={110} color={C.danger} strokeWidth={2.6} />
            </div>
          </div>
        </div>
      </Phase>

      {/* hidden states, compared */}
      <Phase from={textEnd} to={soft}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {OPTIONS.map((o, j) => {
            const ox = TRACK_X + LAY[o].cx;
            const depth = 90 + (ax - ox) * 0.22;
            const len = 1 - arcs;
            return (
              <path
                key={o}
                d={`M ${ax} ${vBottom + 8} C ${ax} ${vBottom + depth}, ${ox} ${vBottom + depth}, ${ox} ${vBottom + 8}`}
                stroke={C.neon}
                strokeWidth={3}
                fill="none"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={len}
                opacity={0.4 + (1 - j * 0.15) * 0.5}
              />
            );
          })}
        </svg>
        {vec(ax, C.neon, aVec, 9)}
        {OPTIONS.map((o, j) => vec(TRACK_X + LAY[o].cx, C.teal, oVec, j + 2))}
        <div
          style={{
            position: "absolute",
            left: ax - 150,
            top: vTop - 2,
            width: 120,
            textAlign: "right",
            opacity: aVec,
          }}
        >
          <Tag color={C.neon} size={22}>
            hidden
          </Tag>
          <Tag color={C.neon} size={22}>
            state
          </Tag>
        </div>
        {OPTIONS.map((o, j) => {
          const ox = TRACK_X + LAY[o].cx;
          const w = 118;
          return (
            <div key={`s-${o}`} style={{ position: "absolute", left: ox - w / 2, top: vBottom + 260, width: w, opacity: scores }}>
              <div style={{ height: 150, display: "flex", alignItems: "flex-end" }}>
                <div
                  style={{
                    width: "100%",
                    height: 150 * SCORES[j],
                    borderRadius: 10,
                    background: `linear-gradient(0deg, ${C.teal}, ${C.neon})`,
                    boxShadow: j < 2 ? glow(C.neon, 0.6) : "none",
                    transformOrigin: "bottom center",
                    scale: `1 ${scores}`,
                  }}
                />
              </div>
              <Tag color={C.gray} size={18} style={{ textAlign: "center", marginTop: 10 }}>
                score
              </Tag>
            </div>
          );
        })}
      </Phase>

      {/* softmax over one temperature */}
      <Phase from={soft} to={r(110.9)}>
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 420,
            display: "flex",
            flexDirection: "column",
            gap: 46,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              fontFamily: F.mono,
              fontSize: 64,
              color: C.white,
              opacity: ramp(frame, soft + 2),
            }}
          >
            <span>softmax(</span>
            <span style={{ color: C.teal }}>s</span>
            <span style={{ color: C.gray }}>/</span>
            <span
              style={{
                color: C.bg,
                background: C.neon,
                borderRadius: 12,
                padding: "0 20px",
                boxShadow: glow(C.neon, 0.6 + ramp(frame, r(107.2), 10)),
                opacity: ramp(frame, r(103.3)),
              }}
            >
              T
            </span>
            <span>)</span>
            <div style={{ marginLeft: 26, display: "flex", flexDirection: "column", gap: 6, opacity: ramp(frame, r(105.1)) }}>
              <Tag color={C.neon} size={22}>
                one number
              </Tag>
              <Tag color={C.gray} size={22}>
                fitted on dev set
              </Tag>
            </div>
          </div>
          <ProbBars
            width={960}
            labelWidth={220}
            rows={[
              { label: "billing", p: 0.83, bare: true, lit: true, at: soft + 10 },
              { label: "returns", p: 0.14, bare: true, at: soft + 13 },
              { label: "shipping", p: 0.02, bare: true, at: soft + 16 },
              { label: "other", p: 0.01, bare: true, at: soft + 19 },
            ]}
            to={[0.46, 0.4, 0.09, 0.05]}
            shiftAt={r(104.2)}
          />
        </div>
        <ReliabilityDiagram
          bins={[0.02, 0.06, 0.12, 0.2, 0.3, 0.4, 0.5, 0.58, 0.66, 0.74]}
          to={[0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.74, 0.85, 0.94]}
          shiftAt={r(107.5)}
          size={380}
          delay={soft + 8}
          stagger={2}
          style={{ position: "absolute", left: 1290, top: 380 }}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 110.61 · The small details ───────────────────────────────────
export const SmallDetails: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const top = 330;
  const swapAt = r(118.4);
  const swapEnd = r(122.0);
  const rows: { icon: IconName; what: React.ReactNode; at: number; verdictAt: number }[] = [
    {
      icon: "flask",
      what: (
        <>
          markers <span style={{ color: C.gray }}>→</span> plain words
        </>
      ),
      at: swapAt + 4,
      verdictAt: r(120.4),
    },
    {
      icon: "flask",
      what: (
        <>
          no repeated question <span style={{ color: C.gray }}>after thinking</span>
        </>
      ),
      at: r(122.3),
      verdictAt: r(124.6),
    },
  ];

  return (
    <AbsoluteFill>
      <Tag color={C.gray} size={26} style={{ position: "absolute", left: TRACK_X, top: 150, opacity: ramp(frame, r(110.8)) }}>
        small details · big effects
      </Tag>
      <div
        style={{
          position: "absolute",
          right: 120,
          top: 128,
          display: "flex",
          alignItems: "center",
          gap: 20,
          opacity: ramp(frame, r(114.6)),
        }}
      >
        <Tag color={C.gray} size={22}>
          unused tokens from
        </Tag>
        <Logo name="qwen" dir={LOGOS} size={64} plate delay={r(114.6)} />
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Qwen</span>
      </div>
      <PromptTrack
        segments={settled({ 3: { struckAt: r(122.8) } })}
        width={TRACK_W}
        height={TRACK_H}
        style={{ position: "absolute", left: TRACK_X, top }}
        tags={{
          at: r(113.9),
          texts: ["⟨u1⟩", "⟨u2⟩", "⟨u3⟩", "⟨u4⟩", "⟨u5⟩", "", "", "", "⟨u6⟩"],
          swapAt,
          swapTexts: ["State:", "Question:", "Reasoning:", "Question:", "Options:", "", "", "", "Answer:"],
          swapEnd,
        }}
      />

      <div
        style={{
          position: "absolute",
          left: TRACK_X,
          top: top + TRACK_H + 90,
          width: TRACK_W,
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        {rows.map((row, i) => {
          const e = ramp(frame, row.at, 14);
          const v = ramp(frame, row.verdictAt, 12);
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                padding: "26px 40px",
                borderRadius: 22,
                background: `${C.panel}cc`,
                border: `2px solid ${v > 0.5 ? C.danger : C.gray}55`,
                opacity: e,
                translate: `0px ${(1 - e) * 18}px`,
              }}
            >
              <Icon name={row.icon} size={46} color={C.gray} />
              <Tag color={C.gray} size={22} style={{ width: 170 }}>
                ablation {i + 1}
              </Tag>
              <div style={{ flex: 1, fontFamily: F.bold, fontSize: 44, color: C.white }}>{row.what}</div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "10px 26px",
                  borderRadius: 999,
                  border: `2px solid ${C.danger}`,
                  background: `${C.danger}1c`,
                  boxShadow: glow(C.danger, 0.6),
                  opacity: v,
                  translate: `0px ${(1 - v) * -12}px`,
                }}
              >
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.danger }}>↓</span>
                <span style={{ fontFamily: F.bold, fontSize: 38, color: C.danger }}>worse</span>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── 126.37 · The shoe ticket, answered ───────────────────────────
const FRUSTRATION = ["calm", "annoyed", "frustrated", "very angry", "furious"];

export const ShoeOutput: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const esc = ramp(frame, r(133.1), 22);
  const mood = ramp(frame, r(136.2), 24);
  const torn = ramp(frame, r(139.2), 14);
  const scaleW = 740;
  const marker = 2.5 * mood; // between "frustrated" (2) and "very angry" (3)

  const section = (label: string, at: number, children: React.ReactNode) => {
    const e = ramp(frame, at, 12);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 18, opacity: e, translate: `0px ${(1 - e) * 14}px` }}>
        <Tag color={C.gray} size={22}>
          {label}
        </Tag>
        {children}
      </div>
    );
  };

  return (
    <Stage style={{ flexDirection: "row", gap: 60 }}>
      <TicketCard delay={r(126.5)} issueAt={[r(126.6), r(126.7), r(126.8)]} width={700} k={0.7} />
      <Panel delay={r(127.0)} padding={46} width={920} accent={C.neon}>
        <div style={{ display: "flex", flexDirection: "column", gap: 42 }}>
          {section(
            "team",
            r(128.8),
            <div style={{ position: "relative" }}>
              <ProbBars
                width={828}
                labelWidth={200}
                barHeight={48}
                rows={[
                  { label: "Billing", p: 0.46, lit: true, at: r(129.1) },
                  { label: "Returns", p: 0.4, lit: true, at: r(130.6), color: C.neon },
                  { label: "Rest", p: 0.14, at: r(131.6), color: C.gray },
                ]}
              />
              <div
                style={{
                  position: "absolute",
                  left: -24,
                  top: -12,
                  width: 12,
                  height: 48 * 2 + 20 + 24,
                  borderLeft: `3px solid ${C.qwen}`,
                  borderTop: `3px solid ${C.qwen}`,
                  borderBottom: `3px solid ${C.qwen}`,
                  borderRadius: "10px 0 0 10px",
                  opacity: torn,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 440,
                  top: 28,
                  padding: "8px 20px",
                  borderRadius: 12,
                  background: C.bgDeep,
                  border: `2px solid ${C.qwen}`,
                  boxShadow: glow(C.qwen, 0.8),
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.qwen,
                  opacity: torn,
                  translate: `0px ${(1 - torn) * -10}px`,
                }}
              >
                torn · 6 pts
              </div>
            </div>,
          )}

          {section(
            "escalate to a human",
            r(132.9),
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div style={{ position: "relative", width: 600, height: 48, borderRadius: 10, background: `${C.panel}99`, overflow: "hidden" }}>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${72 * esc}%`,
                    borderRadius: 10,
                    background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
                  }}
                />
              </div>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{Math.round(72 * esc)}%</span>
              <Tag color={C.neon} size={22}>
                yes
              </Tag>
            </div>,
          )}

          {section(
            "frustration",
            r(135.7),
            <div style={{ position: "relative", width: scaleW, height: 96 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 18, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${C.teal}, ${C.qwen}, ${C.danger})` }} />
              {FRUSTRATION.map((f, i) => (
                <div key={f} style={{ position: "absolute", left: (i / (FRUSTRATION.length - 1)) * scaleW, top: 0, translate: "-50% 0" }}>
                  <div style={{ width: 4, height: 44, margin: "0 auto", background: C.gray, opacity: 0.6 }} />
                  <div
                    style={{
                      marginTop: 12,
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: i === 2 || i === 3 ? C.white : C.gray,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {f}
                  </div>
                </div>
              ))}
              <div
                style={{
                  position: "absolute",
                  left: (marker / (FRUSTRATION.length - 1)) * scaleW,
                  top: 4,
                  width: 36,
                  height: 36,
                  translate: "-50% 0",
                  borderRadius: 999,
                  background: C.qwen,
                  boxShadow: glow(C.qwen, 1.2),
                  opacity: ramp(frame, r(135.9), 8),
                }}
              />
            </div>,
          )}
        </div>
      </Panel>
    </Stage>
  );
};
