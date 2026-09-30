import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { DriftNeedle } from "../../shared/DriftNeedle";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Logo } from "../../shared/Logo";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { DailyTrace, noisy } from "../components/DailyTrace";
import { FrozenCard } from "../components/FrozenCard";
import { ModelTag, OPUS55, RES } from "../components/ModelTag";
import { QuestionField } from "../components/QuestionField";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ── 1:13 · same prompt, different answers; the knobs are gone ───── */

const RUNS = [
  { name: "run 1", answer: "B", lines: [0.9, 0.7, 0.8, 0.4], ok: true },
  { name: "run 2", answer: "D", lines: [0.8, 0.5], ok: false },
  { name: "run 3", answer: "B", lines: [0.95, 0.85, 0.6], ok: true },
];

export const CantFreeze: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const src = interpolate(frame, [r(75.4), r(75.9)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      {/* one prompt */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 420,
          width: 250,
          padding: "26px 24px",
          borderRadius: 18,
          border: `2px solid ${C.teal}`,
          background: `${C.panel}dd`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          opacity: src,
          translate: `0px ${interpolate(src, [0, 1], [20, 0])}px`,
        }}
      >
        <Icon name="file" size={60} color={C.white} strokeWidth={1.6} />
        <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>Question 17</div>
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>identical input</div>
      </div>

      <div style={{ position: "absolute", left: 410, top: 470 }}>
        <ModelTag name="Opus 5.5" size={40} stack delay={r(77.2)} color={OPUS55} />
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {RUNS.map((_, i) => {
          const y = 250 + i * 215 + 75;
          const e = interpolate(frame, [r(77.6) + i * 6, r(77.6) + i * 6 + 14], [0, 1], clamp);
          return (
            <path
              key={i}
              d={`M 620 530 C 680 530, 660 ${y}, 720 ${y}`}
              fill="none"
              stroke={C.teal}
              strokeWidth={3}
              strokeDasharray="8 8"
              opacity={e}
            />
          );
        })}
      </svg>

      <div style={{ position: "absolute", left: 730, top: 250, display: "flex", flexDirection: "column", gap: 35 }}>
        {RUNS.map((run, i) => {
          const at = r(77.7) + i * 6;
          const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const color = run.ok ? C.neon : C.danger;
          return (
            <div
              key={i}
              style={{
                width: 330,
                height: 150,
                borderRadius: 16,
                background: `${C.panel}ee`,
                border: `2px solid ${color}66`,
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "0 22px",
                opacity: e,
                translate: `${interpolate(e, [0, 1], [-20, 0])}px 0px`,
              }}
            >
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 14,
                  border: `3px solid ${color}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.display,
                  fontSize: 52,
                  color,
                }}
              >
                {run.answer}
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 9 }}>
                <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{run.name}</div>
                {run.lines.map((w, j) => (
                  <div key={j} style={{ width: `${w * 100}%`, height: 8, borderRadius: 4, background: `${C.gray}55` }} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* the knobs */}
      <div style={{ position: "absolute", left: 1180, top: 230, display: "flex", flexDirection: "column", gap: 34 }}>
        <Kicker delay={r(78.9)}>sampling</Kicker>
        <Ledger
          items={[
            { label: "temperature", state: "missing", at: r(79.0) },
            { label: "top_p", state: "missing", at: r(79.3) },
            { label: "top_k", state: "missing", at: r(79.6) },
          ]}
          numbered={false}
          width={620}
          size={34}
        />
        <div style={{ height: 10 }} />
        <ToggleRow label="Thinking" sub="always on" icon="lock" on onColor={C.neon} width={620} delay={r(80.7)} />
      </div>
    </AbsoluteFill>
  );
};

/* ── 1:22 · can't freeze the model? freeze everything else ───────── */

const SAME_DIP = noisy(14, 0.66, 0.05, "ln-dip", { at: 7, drop: 0.26 });

export const FreezeElse: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(90.2);
  const frame1 = interpolate(frame, [r(84.4), r(85.2)], [0, 1], { ...clamp, easing: EASE });
  const wobble = Math.sin(frame / 7) * 6;
  const same = interpolate(frame, [r(93.0), r(93.5)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <div style={{ position: "absolute", top: 140, width: "100%", display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(82.6)}>flip it</Kicker>
        </div>
        {/* the frozen frame around everything but the model */}
        <div
          style={{
            position: "absolute",
            left: 170,
            top: 250,
            width: 1580,
            height: 620,
            borderRadius: 34,
            border: `3px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.8),
            background: `${C.teal}10`,
            opacity: frame1,
            scale: `${interpolate(frame1, [0, 1], [1.03, 1])}`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 40,
              top: -26,
              padding: "6px 18px",
              background: C.bg,
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: F.bold,
              fontSize: 30,
              color: C.neon,
              letterSpacing: 3,
            }}
          >
            <Icon name="lock" size={30} color={C.neon} />
            FROZEN
          </div>
        </div>
        <div style={{ position: "absolute", left: 260, top: 400 }}>
          <FrozenCard icon="file" title="Prompts" sub="78, word for word" delay={r(87.2)} />
        </div>
        <div style={{ position: "absolute", left: 1300, top: 400 }}>
          <FrozenCard
            glyph={<Logo name="claude" dir={RES} size={86} delay={r(88.4)} />}
            title="Claude Code"
            sub="version pinned"
            delay={r(88.4)}
          />
        </div>
        {/* the one thing that still moves */}
        <div
          style={{
            position: "absolute",
            left: 960,
            top: 560,
            translate: "-50% -50%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 26,
          }}
        >
          <div
            style={{
              padding: 36,
              borderRadius: 999,
              border: `3px dashed ${C.qwen}`,
              rotate: `${wobble}deg`,
              opacity: interpolate(frame, [r(83.0), r(83.5)], [0, 1], clamp),
            }}
          >
            <div style={{ rotate: `${-wobble}deg` }}>
              <ModelTag name="Opus 5.5" size={44} stack delay={r(83.0)} color={OPUS55} />
            </div>
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              color: C.qwen,
              letterSpacing: 2,
              opacity: interpolate(frame, [r(83.6), r(84.0)], [0, 1], clamp),
            }}
          >
            CAN'T BE FROZEN
          </div>
        </div>
      </Phase>

      <Phase from={split} to={r(96.18) + 10}>
        <div style={{ position: "absolute", top: 140, width: "100%", display: "flex", justifyContent: "center" }}>
          <Terminal
            title="livenerf — runner"
            lines={[
              "livenerf run --day 7",
              "# expected: pinned Claude Code build",
              "found: different build",
              "refusing to start",
            ]}
            delay={split}
            cps={44}
            width={1180}
            fontSize={30}
          />
        </div>
        <div
          style={{
            position: "absolute",
            top: 640,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 70,
            opacity: same,
            translate: `0px ${interpolate(same, [0, 1], [24, 0])}px`,
          }}
        >
          {["harness changed", "model changed"].map((label, i) => (
            <React.Fragment key={label}>
              {i === 1 ? (
                <div style={{ fontFamily: F.display, fontSize: 90, color: C.white, marginTop: -40 }}>=</div>
              ) : null}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
                <DailyTrace
                  values={SAME_DIP}
                  width={520}
                  height={200}
                  color={C.danger}
                  drawAt={r(93.0)}
                  drawDuration={20}
                />
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{label}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── 1:36 · every call sealed; exact-match grading ───────────────── */

const SEALS = [
  { label: "Tools", at: 99.0 },
  { label: "MCP servers", at: 99.6 },
  { label: "Hooks", at: 100.5 },
  { label: "Memory", at: 101.1 },
] as const;

export const Sealed: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(104.7);
  const seal = interpolate(frame, [r(96.3), r(96.8)], [0, 1], { ...clamp, easing: EASE });
  const match = interpolate(frame, [r(105.0), r(105.5)], [0, 1], { ...clamp, easing: EASE });
  const tick = interpolate(frame, [r(105.6), r(105.9)], [0, 1], { ...clamp, easing: EASE });
  const judge = interpolate(frame, [r(106.2), r(106.7)], [0, 1], { ...clamp, easing: EASE });

  const box = (e: number): React.CSSProperties => ({
    opacity: e,
    translate: `0px ${interpolate(e, [0, 1], [24, 0])}px`,
  });

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <div
          style={{
            position: "absolute",
            top: 130,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 28,
            ...box(seal),
          }}
        >
          <div
            style={{
              width: 110,
              height: 110,
              borderRadius: 26,
              border: `4px solid ${C.neon}`,
              boxShadow: glow(C.neon, 1),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `${C.bgDeep}ee`,
            }}
          >
            <Icon name="lock" size={64} color={C.neon} strokeWidth={1.8} />
          </div>
          <div style={{ fontFamily: F.display, fontSize: 80, color: C.white, letterSpacing: 6 }}>SEALED</div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 20 }}>· every call</div>
        </div>
        <div style={{ position: "absolute", left: 140, top: 310, display: "flex", flexDirection: "column", gap: 18 }}>
          <ToggleRow label="System prompt" sub="short · fixed" icon="file" on onColor={C.neon} width={780} delay={r(97.6)} />
          <ToggleRow label="Turns" sub="exactly one" icon="repeat" on onColor={C.neon} width={780} delay={r(101.8)} />
          <ToggleRow label="Working folder" sub="empty" icon="box" on onColor={C.neon} width={780} delay={r(102.7)} />
        </div>
        <div style={{ position: "absolute", left: 1000, top: 310, display: "flex", flexDirection: "column", gap: 18 }}>
          {SEALS.map((s) => (
            <ToggleRow
              key={s.label}
              label={s.label}
              on
              onColor={C.danger}
              flipAt={r(s.at) + 6}
              width={780}
              delay={r(s.at) - 10}
            />
          ))}
        </div>
      </Phase>

      <Phase from={split} to={r(109.7) + 10}>
        <div style={{ position: "absolute", top: 180, width: "100%", display: "flex", justifyContent: "center", gap: 120 }}>
          {/* exact match */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, ...box(match) }}>
            <Kicker delay={split}>exact match</Kicker>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              {[
                ["answer", "C"],
                ["key", "C"],
              ].map(([k, v], i) => (
                <React.Fragment key={k}>
                  {i === 1 ? <div style={{ fontFamily: F.mono, fontSize: 60, color: C.gray }}>==</div> : null}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 170,
                        height: 170,
                        borderRadius: 24,
                        border: `3px solid ${C.teal}`,
                        background: `${C.panel}dd`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: F.display,
                        fontSize: 110,
                        color: C.white,
                      }}
                    >
                      {v}
                    </div>
                    <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{k}</div>
                  </div>
                </React.Fragment>
              ))}
            </div>
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: 55,
                background: C.neon,
                boxShadow: glow(C.neon, 1.4),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: tick,
                scale: `${interpolate(tick, [0, 1], [0.6, 1])}`,
              }}
            >
              <Icon name="check" size={70} color={C.bgDeep} strokeWidth={3} />
            </div>
          </div>

          {/* no AI judge */}
          <div
            style={{
              width: 700,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 40,
              ...box(judge),
            }}
          >
            <Kicker delay={r(106.2)} accent={C.danger}>
              AI judge
            </Kicker>
            <div
              style={{
                position: "relative",
                width: 640,
                padding: "40px 0 30px",
                borderRadius: 24,
                border: `2px solid ${C.danger}66`,
                background: `${C.panel}aa`,
                display: "flex",
                justifyContent: "center",
              }}
            >
              <DriftNeedle label="judge's standard" delay={r(106.4)} moveAt={r(107.8)} moveDuration={50} offset={0.7} width={560} />
              <div
                style={{
                  position: "absolute",
                  left: -20,
                  top: "50%",
                  width: 680,
                  height: 8,
                  borderRadius: 4,
                  background: C.danger,
                  rotate: "-14deg",
                  boxShadow: glow(C.danger, 1),
                  scale: `${interpolate(frame, [r(106.6), r(107.0)], [0, 1], clamp)} 1`,
                  transformOrigin: "left center",
                }}
              />
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.danger, opacity: judge }}>never used</div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── 1:49 · screening 2,336 questions down to 78 ─────────────────── */

const QF_COLS = 73;
const QF_ROWS = 32;

export const Screening: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stat = (at: number) => interpolate(frame, [r(at), r(at) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 130, display: "flex", alignItems: "center", gap: 40 }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 96,
            color: C.white,
            opacity: stat(112.6),
            lineHeight: 1,
          }}
        >
          <CountUp to={2336} delay={r(112.6)} duration={50} group />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <ChipRow
            items={["GPQA Diamond", "MMLU-Pro", "Competition math"]}
            delay={r(115.8)}
            stagger={34}
            justify="flex-start"
            size={26}
          />
        </div>
        <div
          style={{
            padding: "10px 22px",
            borderRadius: 12,
            background: C.neon,
            fontFamily: F.bold,
            fontSize: 30,
            color: C.bgDeep,
            opacity: stat(119.8),
            scale: `${interpolate(stat(119.8), [0, 1], [1.3, 1])}`,
          }}
        >
          × 4 tries
        </div>
      </div>

      <div style={{ position: "absolute", left: 110, top: 290 }}>
        <QuestionField
          cols={QF_COLS}
          rows={QF_ROWS}
          right={2133}
          signal={78}
          appearAt={r(112.6)}
          firstTryAt={r(121.4)}
          sortAt={r(125.0)}
          seed="ln-screen"
        />
      </div>

      <div style={{ position: "absolute", left: 1560, top: 300, display: "flex", flexDirection: "column", gap: 44 }}>
        <div style={{ opacity: stat(121.4) }}>
          <div style={{ fontFamily: F.display, fontSize: 84, color: C.teal, lineHeight: 1 }}>≈93%</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 8 }}>right on try 1</div>
        </div>
        <div style={{ opacity: stat(125.0) }}>
          <div style={{ fontFamily: F.display, fontSize: 84, color: C.white, lineHeight: 1 }}>97%</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 8 }}>no signal</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[
            { at: 127.9, color: C.teal, label: "4 / 4 right" },
            { at: 128.9, color: C.danger, label: "0 / 4 right" },
            { at: 129.4, color: C.neon, label: "mixed · 78" },
          ].map((l) => (
            <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 14, opacity: stat(l.at) }}>
              <div style={{ width: 22, height: 22, borderRadius: 4, background: l.color, opacity: l.color === C.neon ? 1 : 0.5 }} />
              <div style={{ fontFamily: F.mono, fontSize: 24, color: l.color === C.neon ? C.neon : C.white }}>{l.label}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 2:10 · only coin flips can show a drop ──────────────────────── */

const Pip: React.FC<{ ok: boolean; at: number; flash?: boolean }> = ({ ok, at, flash }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE });
  const color = ok ? C.neon : C.danger;
  return (
    <div
      style={{
        width: 70,
        height: 70,
        borderRadius: 16,
        border: `3px solid ${color}`,
        background: flash ? `${C.danger}44` : `${color}1a`,
        boxShadow: flash ? glow(C.danger, 1.2) : "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: e,
        scale: `${interpolate(e, [0, 1], [0.7, 1])}`,
      }}
    >
      <Icon name={ok ? "check" : "cross"} size={40} color={color} strokeWidth={3} />
    </div>
  );
};

const TRY_ROWS = [
  { label: "Always right", now: [1, 1, 1, 1], weak: [1, 1, 1, 1], at: 130.4, verdict: "no change" },
  { label: "Coin flip", now: [1, 0, 1, 0], weak: [1, 0, 0, 0], at: 133.4, verdict: "drops" },
  { label: "Always wrong", now: [0, 0, 0, 0], weak: [0, 0, 0, 0], at: 131.6, verdict: "no change" },
];

export const CoinFlips: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const weakAt = r(139.0);
  const head = interpolate(frame, [weakAt - 6, weakAt + 6], [0, 1], clamp);
  const keep = interpolate(frame, [r(134.2), r(134.8)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 180, top: 170, display: "flex", gap: 0 }}>
        <div style={{ width: 380 }} />
        <div style={{ width: 400, fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>
          4 TRIES · OPUS 5.5
        </div>
        <div style={{ width: 400, fontFamily: F.mono, fontSize: 24, color: C.danger, letterSpacing: 2, opacity: head }}>
          SLIGHTLY WEAKER MODEL
        </div>
      </div>
      <div style={{ position: "absolute", left: 180, top: 240, display: "flex", flexDirection: "column", gap: 56 }}>
        {TRY_ROWS.map((row, i) => {
          const isFlip = row.label === "Coin flip";
          const e = interpolate(frame, [r(row.at), r(row.at) + 12], [0, 1], { ...clamp, easing: EASE });
          const ve = interpolate(frame, [weakAt + 20 + i * 5, weakAt + 32 + i * 5], [0, 1], clamp);
          return (
            <div
              key={row.label}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "26px 0",
                borderRadius: 22,
                background: isFlip ? `${C.neon}${keep > 0.5 ? "12" : "00"}` : "transparent",
                border: `2px solid ${isFlip && keep > 0.5 ? C.neon : "transparent"}`,
                boxShadow: isFlip && keep > 0.5 ? glow(C.neon, 0.5) : "none",
                opacity: isFlip ? 1 : interpolate(keep, [0, 1], [1, 0.55]),
              }}
            >
              <div style={{ width: 380, paddingLeft: 30, opacity: e }}>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: isFlip ? C.neon : C.white }}>{row.label}</div>
                {isFlip ? (
                  <div style={{ fontFamily: F.mono, fontSize: 24, color: C.neon, opacity: keep }}>
                    kept · 78 questions
                  </div>
                ) : null}
              </div>
              <div style={{ width: 400, display: "flex", gap: 14 }}>
                {row.now.map((ok, j) => (
                  <Pip key={j} ok={ok === 1} at={r(row.at) + j * 3} />
                ))}
              </div>
              <div style={{ width: 400, display: "flex", gap: 14 }}>
                {row.weak.map((ok, j) => (
                  <Pip key={j} ok={ok === 1} at={weakAt + 4 + i * 5 + j * 2} flash={ok !== row.now[j]} />
                ))}
              </div>
              <div
                style={{
                  width: 220,
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: isFlip ? C.danger : C.gray,
                  opacity: ve,
                }}
              >
                {row.verdict}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ── 2:21 · the trap: coin flips aren't quite coin flips ─────────── */

export const Trap: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1500;
  const x = (p: number) => ((p - 30) / 50) * W;
  const axis = interpolate(frame, [r(142.0), r(142.6)], [0, 1], { ...clamp, easing: EASE });
  const sel = interpolate(frame, [r(144.6), r(145.1)], [0, 1], { ...clamp, easing: EASE });
  const move = interpolate(frame, [r(149.6), r(151.6)], [0, 1], { ...clamp, easing: EASE });
  const fresh = interpolate(frame, [r(148.1), r(148.6)], [0, 1], { ...clamp, easing: EASE });
  const lockIn = interpolate(frame, [r(152.7), r(153.2)], [0, 1], { ...clamp, easing: EASE });
  const freshVal = 55 + 7 * move;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 150, width: "100%", display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(142.0)} accent={C.qwen}>
          the trap · regression to the mean
        </Kicker>
      </div>
      <div style={{ position: "absolute", left: (1920 - W) / 2, top: 560, width: W, opacity: axis }}>
        {/* track */}
        <div style={{ height: 10, borderRadius: 5, background: `${C.panel}` }} />
        {[30, 40, 50, 60, 70, 80].map((t) => (
          <div
            key={t}
            style={{
              position: "absolute",
              left: x(t),
              top: 26,
              translate: "-50% 0px",
              fontFamily: F.mono,
              fontSize: 24,
              color: t === 50 ? C.white : C.gray,
            }}
          >
            {t}%
          </div>
        ))}
        {/* coin-flip line */}
        <div
          style={{
            position: "absolute",
            left: x(50) - 2,
            top: -260,
            width: 4,
            height: 290,
            background: `repeating-linear-gradient(to bottom, ${C.white}aa 0 10px, transparent 10px 18px)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: x(50),
            top: -310,
            translate: "-50% 0px",
            fontFamily: F.bold,
            fontSize: 28,
            color: C.white,
            whiteSpace: "nowrap",
          }}
        >
          50/50
        </div>

        {/* at selection */}
        <div
          style={{
            position: "absolute",
            left: x(55),
            top: -150,
            translate: `-50% ${interpolate(sel, [0, 1], [-16, 0])}px`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            opacity: sel * interpolate(lockIn, [0, 1], [1, 0.4]),
          }}
        >
          <div style={{ fontFamily: F.display, fontSize: 56, color: C.qwen }}>55%</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, whiteSpace: "nowrap" }}>at selection</div>
          <div style={{ width: 4, height: 50, background: C.qwen }} />
          <div style={{ width: 26, height: 26, borderRadius: 13, background: C.qwen, marginTop: -4 }} />
        </div>

        {/* fresh samples */}
        <div
          style={{
            position: "absolute",
            left: x(freshVal),
            top: -12,
            translate: "-50% 0px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            opacity: fresh,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              background: C.neon,
              boxShadow: glow(C.neon, 1.4),
            }}
          />
          <div style={{ width: 4, height: 50, background: C.neon }} />
          <div style={{ fontFamily: F.display, fontSize: 72, color: C.neon, textShadow: textGlow(C.neon, 1) }}>
            {Math.round(freshVal)}%
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, whiteSpace: "nowrap" }}>fresh samples</div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 110,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          opacity: lockIn,
          translate: `0px ${interpolate(lockIn, [0, 1], [20, 0])}px`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "14px 28px",
            borderRadius: 14,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}14`,
            fontFamily: F.bold,
            fontSize: 30,
            color: C.white,
          }}
        >
          <Icon name="lock" size={30} color={C.neon} />
          stats use the fresh rate
        </div>
      </div>
    </AbsoluteFill>
  );
};
