import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { LevelGauges } from "../../shared/LevelGauges";
import { MeterBar } from "../../shared/MeterBar";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SplitRing } from "../../shared/SplitRing";
import { CountUp } from "../../shared/Stat";
import { Highlight, Kicker } from "../../shared/Type";
import { VigilTrace } from "../../shared/VigilTrace";
import { C, EASE, F, glow, mixHex, textGlow, useEnter } from "../../shared/theme";
import { Figure } from "../components/Figure";
import { LampPanel } from "../components/LampPanel";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const column: React.CSSProperties = {
  position: "relative",
  width: 820,
  height: 840,
  borderRadius: 28,
  background: `linear-gradient(165deg, ${C.panel}dd, ${C.bg}cc)`,
  border: `1.5px solid ${C.teal}55`,
  padding: "44px 48px",
  overflow: "hidden",
};

const headline: React.CSSProperties = {
  fontFamily: F.bold,
  fontSize: 54,
  color: C.white,
  marginTop: 22,
};

/** Placeholder for a prophecy nobody has read out yet. */
const Unknown: React.FC<{ until: number }> = ({ until }) => {
  const frame = useCurrentFrame();
  const out = interpolate(frame, [until - 6, until + 4], [1, 0], clamp);
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(frame / 22));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.display,
        fontSize: 260,
        color: C.teal,
        opacity: out * pulse,
        textShadow: textGlow(C.teal, 0.6),
      }}
    >
      ?
    </div>
  );
};

/** Prophecy one: AI-written code piles up and one crowned engineer keeps it standing. */
const Tower: React.FC<{ from: number; pulseAt: number }> = ({ from, pulseAt }) => {
  const frame = useCurrentFrame();
  const blocks = 11;
  const pulse = interpolate(frame, [pulseAt, pulseAt + 14], [0, 1], clamp);
  const files = ["gen_api.ts", "agent_v2.py", "infra.tf", "billing.go", "queue.rs", "auth.ts", "etl.py", "cache.go", "ui.tsx", "search.py", "jobs.ts"];
  // EKG trace — the system's pulse, kept alive.
  const ekg = "M0 40 L120 40 L140 40 L150 10 L162 70 L174 28 L184 40 L320 40 L340 40 L350 10 L362 70 L374 28 L384 40 L520 40 L540 40 L550 10 L562 70 L574 28 L584 40 L720 40";
  const run = (frame * 9) % 900;

  return (
    <div style={{ position: "absolute", left: 48, right: 48, bottom: 40, height: 620 }}>
      <div style={{ position: "absolute", right: 30, bottom: 120, width: 380, display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 6 }}>
        {Array.from({ length: blocks }, (_, i) => {
          const at = from + i * 13;
          const k = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
          const w = 340 - (i % 3) * 26 - i * 6;
          return (
            <div
              key={i}
              style={{
                width: w,
                height: 34,
                marginLeft: ((i * 37) % 3) * 14 - 14,
                borderRadius: 6,
                border: `1.5px solid ${C.teal}`,
                background: `${C.teal}26`,
                opacity: k,
                transform: `translateY(${(1 - k) * -40}px)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 12px",
                fontFamily: F.mono,
                fontSize: 17,
                color: C.gray,
              }}
            >
              <span>{files[i]}</span>
              <span style={{ color: C.neon, fontSize: 14, letterSpacing: 2 }}>AI</span>
            </div>
          );
        })}
      </div>
      <Figure size={170} crown crownAt={from + 30} delay={from + 4} lit={pulse * 0.7} color={C.white} style={{ position: "absolute", left: 20, bottom: 130 }} />
      <svg width={720} height={80} style={{ position: "absolute", left: 0, bottom: 10, opacity: pulse }}>
        <path d={ekg} fill="none" stroke={C.teal} strokeOpacity={0.35} strokeWidth={3} />
        <path
          d={ekg}
          fill="none"
          stroke={C.neon}
          strokeWidth={4}
          strokeDasharray="160 900"
          strokeDashoffset={-run}
          style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }}
        />
      </svg>
    </div>
  );
};

/** Prophecy two: an AI scan line sweeps the office and every seat behind it empties. */
const Office: React.FC<{ from: number; sweepAt: number; sweepEnd: number }> = ({ from, sweepAt, sweepEnd }) => {
  const frame = useCurrentFrame();
  const cols = 5;
  const rows = 4;
  const cell = 128;
  const w = cols * cell;
  const scan = interpolate(frame, [sweepAt, sweepEnd], [-0.08, 1.08], clamp);
  const enter = interpolate(frame, [from, from + 14], [0, 1], { ...clamp, easing: EASE });
  const sre = 17;

  const seats = Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    // Row-staggered so the sweep reads as a wave rather than a curtain.
    const x = (c + 0.5 + Math.floor(i / cols) * 0.18) / (cols + 0.6);
    const eaten = interpolate(scan, [x - 0.02, x + 0.04], [0, 1], clamp);
    return { i, eaten };
  });
  const left = seats.filter((s) => s.eaten < 0.5).length;

  return (
    <div style={{ position: "absolute", left: 48, right: 48, bottom: 60, height: 620, opacity: enter }}>
      <div style={{ position: "relative", width: w, margin: "40px auto 0" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${cell}px)`, rowGap: 22 }}>
          {seats.map(({ i, eaten }) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <PersonGlyph
                size={84}
                color={mixHex(C.white, C.gray, eaten)}
                fill={0.8 * (1 - eaten)}
                stroke={1 - eaten * 0.6}
              />
              {/* the desk */}
              <div style={{ width: 96, height: 6, borderRadius: 3, marginTop: 4, background: eaten > 0.5 ? `${C.gray}44` : C.teal }} />
              {i === sre ? (
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: F.mono,
                    fontSize: 18,
                    letterSpacing: 2,
                    color: eaten > 0.5 ? C.danger : C.neon,
                    textDecoration: eaten > 0.5 ? "line-through" : undefined,
                  }}
                >
                  SRE
                </div>
              ) : null}
            </div>
          ))}
        </div>
        {scan > -0.08 && scan < 1.08 ? (
          <div
            style={{
              position: "absolute",
              top: -30,
              bottom: -20,
              left: scan * w,
              width: 4,
              background: C.danger,
              boxShadow: `0 0 26px ${C.danger}, 0 0 60px ${C.danger}88`,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -34,
                left: -28,
                padding: "4px 12px",
                borderRadius: 8,
                background: C.danger,
                fontFamily: F.bold,
                fontSize: 22,
                color: C.bgDeep,
              }}
            >
              AI
            </div>
          </div>
        ) : null}
      </div>
      <div
        style={{
          position: "absolute",
          right: 0,
          bottom: 0,
          display: "flex",
          alignItems: "baseline",
          gap: 16,
          fontFamily: F.mono,
          color: C.gray,
          fontSize: 22,
          letterSpacing: 2,
        }}
      >
        HEADCOUNT
        <span style={{ fontFamily: F.bold, fontSize: 64, color: left === 0 ? C.danger : C.white, letterSpacing: 0 }}>{left}</span>
      </div>
    </div>
  );
};

/** Two prophecies side by side: the crowned SRE holding up an AI-written tower, and AI emptying the office. */
export const TwoProphecies: SceneComponent = ({ start }) => {
  const r = rel(start);
  const leftHead = useEnter(r(3.6), 16);
  const rightHead = useEnter(r(13.7), 16);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 60 }}>
      <Reveal delay={r(0.1)} y={30}>
        <div style={column}>
          <Kicker delay={r(0.3)}>Prophecy 01</Kicker>
          <div style={{ ...headline, opacity: leftHead, transform: `translateY(${(1 - leftHead) * 16}px)` }}>
            All jobs become <span style={{ color: C.neon, textShadow: textGlow(C.neon) }}>SRE</span>
          </div>
          <Unknown until={r(3.5)} />
          <Tower from={r(3.9)} pulseAt={r(9.95)} />
        </div>
      </Reveal>
      <Reveal delay={r(0.5)} y={30}>
        <div style={column}>
          <Kicker delay={r(0.7)} accent={C.danger}>
            Prophecy 02
          </Kicker>
          <div style={{ ...headline, opacity: rightHead, transform: `translateY(${(1 - rightHead) * 16}px)` }}>
            AI takes <span style={{ color: C.danger }}>every</span> job
          </div>
          <Unknown until={r(13.55)} />
          <Office from={r(13.6)} sweepAt={r(14.6)} sweepEnd={r(18.6)} />
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const PLAN_ROWS = ["09:00", "11:30", "14:00", "16:30", "03:00"];

/** Neither prophecy says what next year's Tuesday looks like: a blank day planner, then one question. */
export const WhichTuesday: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(21.0), r(22.0)], [0, 1], { ...clamp, easing: EASE });
  const turn = interpolate(frame, [r(24.84), r(25.6)], [0, 1], { ...clamp, easing: EASE });
  const qPulse = 0.8 + 0.2 * Math.sin(frame / 10);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 90, display: "flex", gap: 40 }}>
        {["All jobs become SRE", "AI takes every job"].map((t, i) => (
          <Reveal key={t} delay={r(19.8) + i * 5}>
            <div
              style={{
                position: "relative",
                padding: "14px 30px",
                borderRadius: 999,
                border: `1.5px solid ${C.gray}66`,
                fontFamily: F.regular,
                fontSize: 30,
                color: C.gray,
              }}
            >
              {t}
              <div
                style={{
                  position: "absolute",
                  left: 22,
                  top: "50%",
                  height: 3,
                  width: `calc(${strike * 100}% - ${strike * 44}px)`,
                  background: C.danger,
                }}
              />
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ opacity: 1 - turn * 0.82, marginTop: 70 }}>
        <Reveal delay={r(20.4)} y={30}>
          <div
            style={{
              width: 900,
              borderRadius: 26,
              background: `linear-gradient(165deg, ${C.panel}ee, ${C.bg}dd)`,
              border: `1.5px solid ${C.teal}66`,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "26px 40px",
                borderBottom: `1.5px solid ${C.panel}`,
                background: `${C.teal}22`,
              }}
            >
              <span style={{ fontFamily: F.display, fontSize: 96, color: C.white, letterSpacing: 4 }}>TUE</span>
              <span
                style={{
                  padding: "10px 22px",
                  borderRadius: 999,
                  border: `2px solid ${C.neon}`,
                  boxShadow: glow(C.neon, 0.6),
                  fontFamily: F.mono,
                  fontSize: 30,
                  color: C.neon,
                  letterSpacing: 3,
                }}
              >
                +1 YEAR
              </span>
            </div>
            {PLAN_ROWS.map((t, i) => (
              <Reveal key={t} delay={r(21.6) + i * 6} x={-20} y={0}>
                <div style={{ display: "flex", alignItems: "center", gap: 30, padding: "16px 40px" }}>
                  <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, width: 110 }}>{t}</span>
                  <div
                    style={{
                      flex: 1,
                      height: 54,
                      borderRadius: 10,
                      border: `2px dashed ${C.gray}66`,
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: 22,
                      fontFamily: F.bold,
                      fontSize: 32,
                      color: C.teal,
                    }}
                  >
                    ?
                  </div>
                </div>
              </Reveal>
            ))}
            <div style={{ height: 18 }} />
          </div>
        </Reveal>
      </div>

      {turn > 0 ? (
        <div
          style={{
            position: "absolute",
            fontFamily: F.display,
            fontSize: 420,
            lineHeight: 1,
            color: C.neon,
            opacity: turn * qPulse,
            transform: `translateY(${(1 - turn) * 40 + 40}px)`,
            textShadow: textGlow(C.neon, 1.4),
          }}
        >
          ?
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** 95 % of incident response handled by AI, and the 5 % that matters pulled out of the ring. */
export const NinetyFive: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <SplitRing
        size={700}
        thickness={96}
        pop={40}
        startAngle={99}
        slices={[
          { value: 95, display: "95%", label: "handled by AI", color: C.teal, at: r(28.5) },
          { value: 5, display: "5%", label: "what matters", color: C.danger, at: r(30.2) },
        ]}
        focus={1}
        focusAt={r(31.8)}
        dimOthers={0.45}
        centerAt={r(28.7)}
        center={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <Icon name="bell" size={84} color={C.gray} />
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.gray }}>INCIDENTS</span>
          </div>
        }
        style={{ marginLeft: -60 }}
      />
    </AbsoluteFill>
  );
};

/** Not replaced — deskilled: the word that is wrong is struck, the engineer stays, the skill drains. */
export const QuietlyDeskilling: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(36.3), r(37.1)], [0, 1], { ...clamp, easing: EASE });
  const second = useEnter(r(37.95), 16);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 140 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
        <Figure size={260} delay={r(35.0)} label="Reliability engineer" sub="still here" />
        <MeterBar label="Skill" value={0.9} steps={[{ at: r(38.1), value: 0.32 }]} over={48} ghost delay={r(35.3)} width={520} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        <Reveal delay={r(35.1)}>
          <div style={{ position: "relative", fontFamily: F.display, fontSize: 132, color: C.gray, lineHeight: 1 }}>
            REPLACING
            <div
              style={{
                position: "absolute",
                left: -10,
                top: "52%",
                height: 10,
                borderRadius: 5,
                width: `calc(${strike * 100}% + ${strike * 20}px)`,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
              }}
            />
          </div>
        </Reveal>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 132,
            lineHeight: 1,
            opacity: second,
            transform: `translateY(${(1 - second) * 24}px)`,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          <Highlight delay={r(38.3)}>DESKILLING</Highlight>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Rewind to 1983, and the paper: Lisanne Bainbridge, "Ironies of Automation", Automatica. */
export const Ironies1983: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const paper = useEnter(r(43.6), 20);
  const settle = interpolate(frame, [r(41.5), r(43.6)], [1, 0.55], clamp);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 110 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <Kicker delay={r(39.8)}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>◀◀ Rewind</span>
        </Kicker>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 280,
            lineHeight: 1,
            marginTop: 20,
            color: C.neon,
            textShadow: textGlow(C.neon, settle * 1.4),
            opacity: interpolate(frame, [r(39.75), r(40.1)], [0, 1], clamp),
          }}
        >
          <CountUp from={2026} to={1983} delay={r(39.9)} duration={r(41.6) - r(39.9)} />
        </div>
      </div>

      <div
        style={{
          width: 760,
          padding: "48px 56px",
          borderRadius: 18,
          background: `linear-gradient(170deg, ${C.panel}, ${C.bg})`,
          border: `1.5px solid ${C.teal}88`,
          boxShadow: glow(C.teal, 0.5),
          opacity: paper,
          transform: `translateY(${(1 - paper) * 50}px) rotate(${(1 - paper) * 3 - 1.2}deg)`,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>AUTOMATICA · VOL. 19 · 1983</div>
        <div style={{ fontFamily: F.bold, fontSize: 66, lineHeight: 1.05, color: C.white, marginTop: 22 }}>
          Ironies of <span style={{ color: C.neon }}>Automation</span>
        </div>
        <div style={{ height: 2, background: `${C.teal}88`, margin: "30px 0" }} />
        <Reveal delay={r(44.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                border: `2px solid ${C.neon}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 30,
                color: C.neon,
              }}
            >
              LB
            </div>
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>Lisanne Bainbridge</div>
              <div style={{ fontFamily: F.mono, fontSize: 21, letterSpacing: 2, color: C.gray, marginTop: 4 }}>
                COGNITIVE PSYCHOLOGIST
              </div>
            </div>
          </div>
        </Reveal>
        <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 14 }}>
          {[1, 0.94, 0.97, 0.88, 0.62].map((w, i) => (
            <Reveal key={i} delay={r(45.6) + i * 4} y={0} x={-14}>
              <div style={{ height: 12, width: `${w * 100}%`, borderRadius: 6, background: `${C.gray}33` }} />
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The paradox itself. First as three gauges that move one at a time with the
 * voice (automation up, stakes up, practice down); then as one operator's
 * shift — a flat trace that is almost all waiting, broken by two disasters.
 */
export const OperatorParadox: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const drawAt = r(64.4);
  const drawOver = r(70.4) - r(64.4);
  const hits = [0.52, 0.9].map((x) => drawAt + Math.round(x * drawOver));
  const alarm = Math.max(...hits.map((h) => interpolate(frame, [h, h + 3, h + 22], [0, 1, 0], clamp)));

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(64.06)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
            <Kicker delay={r(49.8)}>The factory floor</Kicker>
            <LampPanel delay={r(49.9)} />
            <Figure size={120} color={C.gray} sub="operator · watching" delay={r(50.6)} />
          </div>
          <LevelGauges
            delay={r(52.6)}
            width={760}
            height={560}
            gauges={[
              { label: "Automation", icon: "cpu" },
              { label: "Human stakes", icon: "user", accent: C.danger },
              { label: "Practice", icon: "repeat" },
            ]}
            states={[
              [0.3, 0.3, 0.8],
              [0.92, 0.3, 0.8],
              [0.92, 0.95, 0.8],
              [0.92, 0.95, 0.12],
            ]}
            at={[r(53.7), r(55.6), r(61.8)]}
          />
        </div>
      </Phase>

      <Phase from={r(64.06)} to={r(73.42) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70, marginTop: 40 }}>
          <VigilTrace
            width={1600}
            height={280}
            drawAt={drawAt}
            drawOver={drawOver}
            incidents={[{ x: 0.52, label: "failure" }, { x: 0.9, label: "failure" }]}
            quiet={{ from: 0.02, to: 0.49, label: "passive monitoring" }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
            <Figure size={120} color={C.gray} delay={r(70.4)} />
            <MeterBar
              label="Practice"
              value={0.12}
              decayColor={C.danger}
              status="unprepared"
              statusAt={r(71.0)}
              delay={r(70.6)}
              width={720}
            />
          </div>
        </div>
      </Phase>

      {/* Every alarm at once: the frame edge flashes red on each spike. */}
      <AbsoluteFill style={{ boxShadow: `inset 0 0 220px ${C.danger}`, opacity: alarm * 0.75, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
