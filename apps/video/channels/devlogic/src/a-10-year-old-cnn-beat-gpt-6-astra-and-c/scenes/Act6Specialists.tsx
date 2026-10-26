import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentTui } from "../../shared/AgentTui";
import { Icon, type IconName } from "../../shared/Icons";
import { Lesion } from "../../shared/Lesion";
import { Logo } from "../../shared/Logo";
import { Phase } from "../../shared/Scene";
import { StepLadder, type LadderStep } from "../../shared/StepLadder";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BAD, CLAUDE, CNN, DIR, GPT, Mark, NAME } from "../components/cast";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ramp = (frame: number, at: number, over = 14) =>
  interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });

const rise = (p: number, by = 24): React.CSSProperties => ({
  opacity: p,
  translate: `0px ${interpolate(p, [0, 1], [by, 0])}px`,
});

const mono = (size: number, color: string = C.gray): React.CSSProperties => ({
  fontFamily: F.mono,
  fontSize: size,
  letterSpacing: 3,
  textTransform: "uppercase",
  color,
});

const card: React.CSSProperties = {
  background: `linear-gradient(160deg, ${C.panel}EE, ${C.bg}EE)`,
  border: "1px solid rgba(255,255,255,0.10)",
  borderRadius: 22,
  boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
};

/** A step that has not arrived yet: far past the end of any scene. */
const LATER = 1e7;

/**
 * The specialist lane, drawn identically in the three scenes that walk it so
 * the geometry never jumps: every step is always in the ladder, the ones
 * still to come just haven't risen. `lit` is the step the scene is about.
 */
const Lane: React.FC<{ delays: number[]; lit: number }> = ({ delays, lit }) => {
  const steps: LadderStep[] = [
    { label: "Inception v3", sub: "2015 · baseline" },
    { label: "Stanford", sub: "2017" },
    { label: "PanDerm", sub: "foundation model" },
    { label: "DERM", sub: "in the NHS" },
  ].map((s, i) => ({ ...s, accent: i === lit ? CNN : C.teal }));
  return <StepLadder steps={steps} delays={delays} width={1500} height={330} openTop />;
};

const Stat: React.FC<{ value: string; label: string; p: number; accent?: string; icon?: IconName }> = ({
  value,
  label,
  p,
  accent = CNN,
  icon,
}) => (
  <div style={{ ...card, ...rise(p, 24), minWidth: 330, padding: "26px 30px", display: "flex", flexDirection: "column", gap: 10 }}>
    {icon ? <Icon name={icon} size={38} color={accent} /> : null}
    <div style={{ fontFamily: F.bold, fontSize: 54, color: accent, lineHeight: 1, textShadow: textGlow(accent, 0.4) }}>{value}</div>
    <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>{label}</div>
  </div>
);

// ── 434.99 · Not a dunk: Inception v3 is only the baseline ────
export const Baseline: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const llm = ramp(frame, r(435.5), 16);
  const offTrack = ramp(frame, r(438.8), 14);
  const head = ramp(frame, r(443.0), 16);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 210, top: 130 }}>
        <Lane delays={[r(441.3), r(443.6), LATER, LATER]} lit={frame < r(443.6) ? 0 : 1} />
      </div>
      <div
        style={{
          position: "absolute",
          right: 120,
          top: 150,
          ...card,
          ...rise(llm, 24),
          padding: "22px 28px",
          display: "flex",
          alignItems: "center",
          gap: 16,
          opacity: llm * (1 - 0.5 * offTrack),
          borderStyle: "dashed",
        }}
      >
        <Mark who="gpt" size={42} />
        <Mark who="claude" size={42} />
        <div style={{ ...mono(20) }}>general models · off the lane</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 580, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, ...rise(head, 16) }}>
          <Logo name="google" dir={DIR} size={56} delay={r(443.0)} />
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Stanford · same Google network</div>
          <div style={{ ...mono(22) }}>Nature · 2017</div>
        </div>
        <div style={{ display: "flex", gap: 30 }}>
          <Stat value="≈ 130,000" label="skin images" icon="image" p={ramp(frame, r(446.4), 16)} />
          <Stat value="2,000+" label="diseases" icon="layers" p={ramp(frame, r(448.6), 16)} />
          <Stat value="= 21" label="board-certified dermatologists" icon="users" p={ramp(frame, r(450.9), 16)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 454.75 · PanDerm: two million images, lesions over time ───
export const PanDerm: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const visits = [
    { t: "visit 1", extent: 0.62, at: r(463.4) },
    { t: "visit 2", extent: 0.8, at: r(464.2) },
    { t: "visit 3", extent: 1, at: r(465.0) },
  ];
  const flag = ramp(frame, r(465.6), 12);
  const plus = ramp(frame, r(462.4), 16);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 210, top: 130 }}>
        <Lane delays={[r(454.8), r(454.8), r(456.9), LATER]} lit={2} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 590, display: "flex", justifyContent: "center", alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <Stat value="2M+" label="skin images" icon="image" p={ramp(frame, r(458.6), 16)} />
          <Stat value="4" label="kinds of imaging" icon="layers" p={ramp(frame, r(460.6), 16)} />
        </div>
        <div style={{ ...card, ...rise(plus, 24), padding: "30px 36px", display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <div style={{ fontFamily: F.display, fontSize: 76, color: CNN, textShadow: textGlow(CNN, 0.6) }}>+10.2%</div>
            <div style={{ ...mono(22, C.white) }}>vs clinicians · early melanoma</div>
          </div>
          <div style={{ display: "flex", gap: 26, alignItems: "flex-end" }}>
            {visits.map((v, i) => (
              <div key={v.t} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, position: "relative" }}>
                <Lesion kind="melanoma" view="clinical" size={190} seed={4} extent={v.extent} delay={v.at} />
                <div style={{ ...mono(19) }}>{v.t}</div>
                {i === 1 ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: -8,
                      bottom: 26,
                      borderRadius: 20,
                      border: `3px solid ${CNN}`,
                      boxShadow: glow(CNN, 0.8),
                      opacity: flag,
                    }}
                  />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A result reported as a range: the span between the low and high end of a scale. */
const RangeBar: React.FC<{ label: string; lo: number; hi: number; display: string; at: number; accent: string }> = ({
  label,
  lo,
  hi,
  display,
  at,
  accent,
}) => {
  const frame = useCurrentFrame();
  const p = ramp(frame, at, 18);
  const W = 760;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28, ...rise(ramp(frame, at - 6, 12), 14) }}>
      <div style={{ width: 300, fontFamily: F.regular, fontSize: 30, color: C.white }}>{label}</div>
      <div style={{ position: "relative", width: W, height: 40, borderRadius: 10, background: "rgba(42,50,58,0.8)" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: (W * lo) / 100,
            borderRadius: 10,
            background: `${accent}55`,
            transformOrigin: "left",
            scale: `${p} 1`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: (W * lo) / 100,
            width: Math.max(8, (W * (hi - lo)) / 100),
            top: -6,
            bottom: -6,
            borderRadius: 6,
            background: accent,
            boxShadow: glow(accent, 0.8),
            opacity: interpolate(p, [0.8, 1], [0, 1], clamp),
          }}
        />
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 40, color: accent, whiteSpace: "nowrap" }}>{display}</div>
    </div>
  );
};

// ── 469.23 · DERM in the NHS ──────────────────────────────────
export const DermNhs: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(469.6), 16);
  const ties = ramp(frame, r(483.5), 14);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 210, top: 130 }}>
        <Lane delays={[r(469.3), r(469.3), r(469.3), r(469.5)]} lit={3} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, ...rise(head, 16) }}>
          <Icon name="shield" size={46} color={CNN} />
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>DERM · Skin Analytics</div>
          <div style={{ ...mono(22) }}>UKCA class IIa</div>
          <div style={{ ...mono(22, CNN) }}>8,571 lesions</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <RangeBar label="Melanomas caught" lo={95} hi={100} display="95–100%" at={r(477.0)} accent={CNN} />
          <RangeBar label="Harmless cleared" lo={70.1} hi={73.4} display="≈ 70%" at={r(479.6)} accent={C.teal} />
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "12px 26px",
            borderRadius: 999,
            border: `2px solid ${C.qwen}`,
            ...rise(ties, 12),
          }}
        >
          <Icon name="link" size={30} color={C.qwen} />
          <div style={{ fontFamily: F.regular, fontSize: 28, color: C.white }}>several authors tied to the company</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 486.43 · The final irony: Claude Code built the test ──────
export const FinalIrony: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const built = ramp(frame, r(488.0), 16);
  const lost = ramp(frame, r(492.4), 16);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 70 }}>
      <AgentTui
        title="claude"
        model="Claude Code"
        width={1080}
        height={620}
        size={25}
        delay={r(486.6)}
        lines={[
          { kind: "user", text: "analyse the 200-lesion results, draft the write-up", at: r(488.0) },
          { kind: "tool", text: "Read results.csv", at: r(488.9) },
          { kind: "tool", text: "Bash  python score.py --top1 --top2", at: r(489.5) },
          { kind: "agent", text: "Inception v3 125 · GPT-6 Astra 84 · Claude Fable 5.1 85", at: r(490.3) },
          { kind: "tool", text: "Write draft.md", at: r(491.1) },
          { kind: "agent", text: "First draft ready.", at: r(491.7) },
        ]}
        status="analysis · write-up"
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 520 }}>
        <div style={{ ...card, ...rise(built, 20), padding: "28px 32px", display: "flex", alignItems: "center", gap: 22, borderColor: `${CLAUDE}88` }}>
          <Logo name="claude" dir={DIR} size={70} delay={r(488.0)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>Claude Code</div>
            <div style={{ ...mono(22, CNN) }}>built the test</div>
          </div>
        </div>
        <div style={{ ...card, ...rise(lost, 20), padding: "28px 32px", display: "flex", alignItems: "center", gap: 22, borderColor: `${BAD}88` }}>
          <Logo name="claude" dir={DIR} size={70} delay={r(492.4)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{NAME.claude}</div>
            <div style={{ ...mono(22, BAD) }}>lost it · 85 / 200</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A 9 × 9 Go board filling stone by stone. */
const GoBoard: React.FC<{ at: number; size?: number }> = ({ at, size = 560 }) => {
  const frame = useCurrentFrame();
  const n = 9;
  const pad = 40;
  const step = (size - pad * 2) / (n - 1);
  const stones: [number, number][] = [
    [2, 2], [6, 6], [6, 2], [2, 6], [3, 4], [5, 4], [4, 3], [4, 5], [3, 3], [5, 5],
    [2, 4], [6, 4], [4, 2], [4, 6], [3, 5], [5, 3], [1, 3], [7, 5], [3, 1], [5, 7],
  ];
  const e = ramp(frame, at - 10, 16);
  return (
    <svg width={size} height={size} style={{ ...rise(e, 24), overflow: "visible" }}>
      <rect x={0} y={0} width={size} height={size} rx={18} fill={C.panel} stroke="rgba(255,255,255,0.12)" />
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <line x1={pad} y1={pad + i * step} x2={size - pad} y2={pad + i * step} stroke={C.gray} strokeOpacity={0.45} />
          <line x1={pad + i * step} y1={pad} x2={pad + i * step} y2={size - pad} stroke={C.gray} strokeOpacity={0.45} />
        </g>
      ))}
      {stones.map(([x, y], i) => {
        const p = ramp(frame, at + i * 4, 8);
        const black = i % 2 === 0;
        return (
          <circle
            key={i}
            cx={pad + x * step}
            cy={pad + y * step}
            r={step * 0.44}
            fill={black ? C.bgDeep : "#E9ECEF"}
            stroke={black ? CNN : "#B9C0C6"}
            strokeWidth={black ? 2 : 1}
            opacity={p}
          />
        );
      })}
    </svg>
  );
};

// ── 495.71 · The Go lesson: build the engine, don't be it ─────
export const GoEngine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const hn = ramp(frame, r(495.9), 14);
  const engine = ramp(frame, r(498.3), 16);
  const llm = ramp(frame, r(500.9), 16);
  const nogo = ramp(frame, r(502.2), 12);
  const a = ramp(frame, r(503.7), 16);
  const b = ramp(frame, r(504.6), 16);
  const verbs = [
    { v: "build", at: r(506.6) },
    { v: "tune", at: r(507.3) },
    { v: "call", at: r(507.9) },
  ];
  const notOne = ramp(frame, r(508.9), 14);
  const strike = interpolate(frame, [r(509.3), r(509.9)], [0, 1], { ...clamp, easing: EASE_IO });
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(503.65)}>
        <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", ...mono(24, "#FF8A3D"), opacity: hn }}>
          Hacker News · the lesson
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <div style={{ ...card, ...rise(engine, 24), width: 400, padding: "30px 32px", display: "flex", flexDirection: "column", gap: 14, borderColor: `${CNN}88` }}>
            <Icon name="cpu" size={50} color={CNN} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Small Go engine</div>
            <div style={{ ...mono(20) }}>KataGo</div>
            <div style={{ fontFamily: F.bold, fontSize: 36, color: CNN, textShadow: textGlow(CNN, 0.5) }}>superhuman</div>
          </div>
          <GoBoard at={r(497.9)} />
          <div style={{ ...card, ...rise(llm, 24), width: 400, padding: "30px 32px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", gap: 12 }}>
              <Mark who="gpt" size={50} />
              <Mark who="claude" size={50} />
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Frontier LLMs</div>
            <div style={{ ...mono(20) }}>general models</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: nogo }}>
              <Icon name="cross" size={34} color={BAD} />
              <div style={{ fontFamily: F.bold, fontSize: 36, color: BAD }}>weak at Go</div>
            </div>
          </div>
        </div>
      </Phase>
      <Phase from={r(503.55)} to={r(510.7)}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
            <div style={{ ...card, ...rise(a, 24), width: 420, padding: "34px 34px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", gap: 12 }}>
                <Mark who="gpt" size={52} />
                <Mark who="claude" size={52} />
              </div>
              <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>General model</div>
            </div>
            <div style={{ position: "relative", ...rise(notOne, 12), padding: "8px 24px", borderRadius: 999, border: `2px dashed ${C.gray}` }}>
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.gray }}>diagnostician</div>
              <div style={{ position: "absolute", left: 14, right: 14, top: "50%", height: 4, background: BAD, transformOrigin: "left", scale: `${strike} 1` }} />
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 300 }}>
            <div style={{ display: "flex", gap: 10 }}>
              {verbs.map((v) => {
                const p = ramp(frame, v.at, 10);
                return (
                  <div
                    key={v.v}
                    style={{
                      ...rise(p, 10),
                      padding: "8px 16px",
                      borderRadius: 999,
                      background: `${GPT}22`,
                      border: `2px solid ${GPT}`,
                      fontFamily: F.bold,
                      fontSize: 26,
                      color: C.white,
                    }}
                  >
                    {v.v}
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", alignItems: "center", width: "100%", opacity: b }}>
              <div style={{ flex: 1, height: 4, background: C.gray, transformOrigin: "left", scale: `${b} 1` }} />
              <div style={{ width: 0, height: 0, borderTop: "12px solid transparent", borderBottom: "12px solid transparent", borderLeft: `18px solid ${C.gray}` }} />
            </div>
          </div>
          <div style={{ ...card, ...rise(b, 24), width: 420, padding: "34px 34px", display: "flex", flexDirection: "column", gap: 16, borderColor: `${CNN}aa`, boxShadow: glow(CNN, 0.7) }}>
            <Mark who="cnn" size={52} />
            <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>Specialist</div>
            <div style={{ ...mono(20, CNN) }}>skin · Go · …</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", width: 90, opacity: b }}>
            <div style={{ flex: 1, height: 4, background: CNN }} />
            <div style={{ width: 0, height: 0, borderTop: "12px solid transparent", borderBottom: "12px solid transparent", borderLeft: `18px solid ${CNN}` }} />
          </div>
          <div style={{ ...rise(ramp(frame, r(505.4), 16), 24) }}>
            <Lesion kind="melanoma" view="dermoscopic" size={240} seed={4} accent={CNN} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 510.55 · What the network's own page says ─────────────────
export const SeeADermatologist: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const page = ramp(frame, r(510.7), 16);
  const warn = ramp(frame, r(513.0), 14);
  const doc = ramp(frame, r(515.9), 16);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ ...card, ...rise(page, 30), width: 1300, padding: "40px 50px", display: "flex", flexDirection: "column", gap: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="file" size={40} color={C.gray} />
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Model card</div>
          <div style={{ ...mono(20) }}>Lynch Lab · {NAME.cnn}</div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "26px 32px",
            borderRadius: 16,
            border: `3px solid ${BAD}`,
            background: `${BAD}14`,
            boxShadow: glow(BAD, 0.6 * warn),
            ...rise(warn, 14),
          }}
        >
          <Icon name="bell" size={50} color={BAD} />
          <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white, lineHeight: 1.2 }}>
            It will miss skin cancers, including melanoma.
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 40, ...rise(doc, 24) }}>
        <Lesion kind="naevus" view="clinical" size={150} seed={31} />
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 90, height: 4, background: CNN }} />
          <div style={{ width: 0, height: 0, borderTop: "12px solid transparent", borderBottom: "12px solid transparent", borderLeft: `18px solid ${CNN}` }} />
        </div>
        <div
          style={{
            width: 150,
            height: 150,
            borderRadius: 75,
            border: `3px solid ${CNN}`,
            boxShadow: glow(CNN, 0.9),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: C.panel,
          }}
        >
          <Icon name="user" size={80} color={C.white} />
        </div>
        <div style={{ fontFamily: F.display, fontSize: 64, color: C.white, textShadow: textGlow(CNN, 0.4) }}>Dermatologist</div>
      </div>
    </AbsoluteFill>
  );
};
