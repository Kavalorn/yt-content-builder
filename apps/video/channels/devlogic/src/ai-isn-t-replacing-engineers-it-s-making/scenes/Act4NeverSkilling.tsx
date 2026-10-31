import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { Icon, type IconName } from "../../shared/Icons";
import { LoopRing } from "../../shared/LoopRing";
import { MeterBar } from "../../shared/MeterBar";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Cursor } from "../../shared/PointerPath";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SplitRing } from "../../shared/SplitRing";
import { ToggleRow } from "../../shared/ToggleRow";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, mixHex, textGlow, useEnter } from "../../shared/theme";
import { Figure } from "../components/Figure";
import { Plane } from "../components/Plane";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const colHead: React.CSSProperties = {
  fontFamily: F.bold,
  fontSize: 52,
  color: C.white,
};

/** The new word first, then the two profiles: a full bar draining, and a bar that was never filled. */
export const NeverSkilling: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(218.69)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(214.0)} accent={C.danger}>
            Worse than deskilling
          </Kicker>
          <div style={{ fontFamily: F.display, fontSize: 170, lineHeight: 1, color: C.white, textShadow: textGlow(C.danger, 0.5) }}>
            <Reveal delay={r(215.6)}>
              <Highlight delay={r(216.4)} accent={C.danger}>
                NEVER-SKILLING
              </Highlight>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={r(218.69)} to={r(224.55) + 10}>
        <div style={{ display: "flex", gap: 60 }}>
          <Panel delay={r(218.8)} width={760} height={620} padding={56}>
            <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={colHead}>Deskilling</div>
              <Figure size={190} sub="senior · had it" delay={r(219.0)} />
              <MeterBar label="Skill" value={0.9} steps={[{ at: r(219.6), value: 0.28 }]} over={40} ghost status="lost" statusAt={r(220.6)} delay={r(219.1)} width={648} />
            </div>
          </Panel>
          <Panel delay={r(221.6)} width={760} height={620} padding={56} accent={C.danger}>
            <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ ...colHead, color: C.danger }}>Never-skilling</div>
              <Figure size={150} sub="junior · day one" delay={r(221.8)} />
              <MeterBar label="Skill" empty emptyLabel="never built" delay={r(222.4)} width={648} />
            </div>
          </Panel>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The junior's training pipeline: routine tickets stream in from the left,
 * the AI swallows every one, and the rail to the junior is cut — the reps
 * counter never moves.
 */
export const BrokenPipeline: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1640;
  const srcX = 150;
  const aiX = 800;
  const jrX = 1400;
  const laneY = 250;
  const flowAt = r(225.4);
  const every = 13;
  const travel = 42;
  const crack = useEnter(r(226.8), 12);
  const rail = interpolate(frame, [r(224.8), r(225.8)], [0, 1], { ...clamp, easing: EASE });
  const callout = useEnter(r(231.8), 14);
  const count = Math.max(0, Math.floor((frame - flowAt) / every) + 1);
  const shown = Array.from({ length: Math.min(count, 60) }, (_, k) => count - 1 - k).filter((i) => i >= 0);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: W, height: 640 }}>
        <svg width={W} height={640} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <line x1={srcX} x2={srcX + (aiX - srcX) * rail} y1={laneY} y2={laneY} stroke={C.teal} strokeWidth={4} />
          <line
            x1={aiX}
            x2={aiX + (jrX - aiX) * rail}
            y1={laneY}
            y2={laneY}
            stroke={C.gray}
            strokeOpacity={0.6}
            strokeWidth={4}
            strokeDasharray="14 12"
          />
        </svg>

        {/* routine tickets, every one of them caught by the AI */}
        {shown.map((i) => {
          const t0 = flowAt + i * every;
          const k = interpolate(frame, [t0, t0 + travel], [0, 1], clamp);
          if (k >= 1) return null;
          const x = srcX + (aiX - srcX - 60) * k;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x - 26,
                top: laneY - 20 + ((i * 7) % 3) * 4 - 4,
                width: 52,
                height: 40,
                borderRadius: 6,
                border: `2px solid ${C.teal}`,
                background: `${C.panel}`,
                opacity: interpolate(k, [0, 0.1, 0.85, 1], [0, 1, 1, 0]),
              }}
            >
              <div style={{ margin: "9px 8px 0", height: 4, background: `${C.gray}88`, borderRadius: 2 }} />
              <div style={{ margin: "6px 8px 0", width: 22, height: 4, background: `${C.gray}88`, borderRadius: 2 }} />
            </div>
          );
        })}

        {/* source */}
        <Reveal delay={r(224.7)} style={{ position: "absolute", left: srcX - 130, top: laneY + 70, width: 260, textAlign: "center" }}>
          <Icon name="file" size={70} color={C.teal} />
          <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray, marginTop: 10 }}>ROUTINE TICKETS</div>
        </Reveal>

        {/* the AI, eating the queue */}
        <div style={{ position: "absolute", left: aiX - 90, top: laneY - 90 }}>
          <Reveal delay={r(224.8)}>
            <VoiceOrb size={180} delay={r(224.8)} speed={1.6}>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.bgDeep }}>AI</span>
            </VoiceOrb>
          </Reveal>
        </div>
        <Reveal delay={r(225.6)} style={{ position: "absolute", left: aiX - 160, top: laneY + 110, width: 320, textAlign: "center" }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.neon }}>TRIAGED · {count}</div>
        </Reveal>

        {/* the cut in the training rail */}
        <div
          style={{
            position: "absolute",
            left: (aiX + jrX) / 2 - 40,
            top: laneY - 40,
            width: 80,
            height: 80,
            borderRadius: 40,
            background: C.bg,
            border: `3px solid ${C.danger}`,
            boxShadow: glow(C.danger, 0.8),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: crack,
          }}
        >
          <Icon name="cross" size={44} color={C.danger} />
        </div>
        <div
          style={{
            position: "absolute",
            left: (aiX + jrX) / 2 - 200,
            width: 400,
            top: laneY - 110,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.gray,
            opacity: crack,
          }}
        >
          TRAINING PIPELINE
        </div>

        {/* the junior, waiting for reps that never arrive */}
        <div style={{ position: "absolute", left: jrX - 20, top: laneY - 120 }}>
          <Figure size={170} sub="junior" delay={r(224.9)} />
        </div>
        <div
          style={{
            position: "absolute",
            left: jrX - 100,
            top: laneY + 150,
            width: 380,
            opacity: callout,
            transform: `translateY(${(1 - callout) * 14}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 16, fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color: C.gray }}>
            HANDS-ON REPS
            <span style={{ fontFamily: F.bold, fontSize: 64, color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>0</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: jrX - 100, top: laneY + 260 }}>
          <MeterBar label="System intuition" empty emptyLabel="empty" delay={r(232.6)} width={380} height={26} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The gap feeds the dependency that widens the gap. */
export const ViciousCycle: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <LoopRing
        radius={290}
        nodeWidth={360}
        nodes={[
          { label: "Skill gap", icon: "alert", accent: C.danger, at: r(236.4) },
          { label: "Lean harder on AI", icon: "cpu", at: r(237.9) },
          { label: "Fewer reps", icon: "repeat", at: r(239.0) },
        ]}
        returnLabel="wider"
        spinAt={r(239.4)}
        speed={0.35}
        accel={0.2}
        centerAt={r(240.6)}
        center={
          <div style={{ fontFamily: F.mono, fontSize: 30, letterSpacing: 4, color: C.danger, textShadow: textGlow(C.danger, 0.5) }}>
            DEPENDENCY
          </div>
        }
      />
    </AbsoluteFill>
  );
};

/**
 * Fix one: switch the AI off on purpose for some routine incidents. The pilot
 * analogy sits beside it, then gives way to the trade it buys.
 */
export const DeliberateInefficiency: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const drill = useEnter(r(254.2), 14);
  const queue: { sub: string; flip?: number }[] = [
    { sub: "pod crashloop · checkout" },
    { sub: "disk 90% · db-replica-2", flip: r(253.4) },
    { sub: "cert renewal · edge" },
  ];

  return (
    <AbsoluteFill style={{ padding: "140px 140px 80px", alignItems: "stretch", justifyContent: "flex-start" }}>
      <Kicker delay={r(242.95)}>Fix 01</Kicker>
      <div style={{ height: 18 }} />
      <Title delay={r(245.4)} size={76} align="left">
        Deliberate <Highlight delay={r(246.2)}>inefficiency</Highlight>
      </Title>

      <div style={{ display: "flex", gap: 70, marginTop: 60, flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Reveal delay={r(250.6)}>
            <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, marginBottom: 4 }}>ROUTINE INCIDENTS</div>
          </Reveal>
          {queue.map((q, i) => (
            <div key={q.sub} style={{ position: "relative" }}>
              <ToggleRow
                label="AI auto-remediation"
                sub={q.sub}
                icon="repeat"
                on
                flipAt={q.flip}
                onColor={C.neon}
                width={860}
                delay={r(250.8) + i * 5}
              />
              {q.flip !== undefined ? (
                <div
                  style={{
                    position: "absolute",
                    right: 150,
                    top: -16,
                    padding: "6px 16px",
                    borderRadius: 8,
                    background: C.qwen,
                    fontFamily: F.mono,
                    fontSize: 20,
                    letterSpacing: 2,
                    color: C.bgDeep,
                    opacity: drill,
                    transform: `translateY(${(1 - drill) * -10}px)`,
                  }}
                >
                  HUMAN-ONLY DRILL
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div style={{ position: "relative", flex: 1 }}>
          <Phase from={r(248.4)} to={r(258.2)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
              <div style={{ transform: `rotate(${Math.sin(frame / 25) * 3}deg)` }}>
                <Plane size={150} color={C.neon} />
              </div>
              <ToggleRow label="Autopilot" sub="hand-flying practice" icon="pointer" on flipAt={r(249.8)} onColor={C.neon} width={560} delay={r(248.6)} />
            </div>
          </Phase>
          <Phase from={r(258.2)} to={r(262.13) + 10}>
            <BalanceScale
              width={760}
              height={560}
              left={{ label: "Speed today", icon: "clock", weights: ["slower fix"], at: r(258.6) }}
              right={{ label: "Team tomorrow", icon: "users", weights: ["reps", "intuition", "judgment"], at: r(259.0), accent: C.neon }}
              weightEvery={6}
              tilt={0.6}
              tiltAt={r(260.2)}
              delay={r(258.3)}
            />
          </Phase>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** One AI recommendation and a finger on "Approve", over and over. */
const RubberStamp: React.FC<{ clickAt: number; every: number }> = ({ clickAt, every }) => {
  const frame = useCurrentFrame();
  const since = frame - clickAt;
  const clicks = since < 0 ? 0 : Math.floor(since / every) + 1;
  const phase = since < 0 ? every : since % every;
  const press = since >= 0 && phase < 5 ? 1 : 0;
  const ids = [4182, 4183, 4185, 4186, 4190, 4191, 4194, 4197, 4199, 4203];
  const id = ids[Math.max(0, clicks - 1) % ids.length];

  return (
    <div style={{ position: "relative", width: 660 }}>
      <div
        style={{
          padding: 32,
          borderRadius: 20,
          background: `linear-gradient(165deg, ${C.panel}, ${C.bg})`,
          border: `1.5px solid ${C.teal}66`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>
          <Icon name="sparkle" size={24} color={C.teal} />
          AI RECOMMENDATION
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, marginTop: 14 }}>Roll back deploy #{id}</div>
        <div style={{ display: "flex", gap: 16, marginTop: 26 }}>
          <div
            style={{
              padding: "14px 34px",
              borderRadius: 12,
              background: C.neon,
              fontFamily: F.bold,
              fontSize: 28,
              color: C.bgDeep,
              transform: `translateY(${press * 3}px)`,
              boxShadow: press ? glow(C.neon, 1.2) : undefined,
            }}
          >
            Approve
          </div>
          <div style={{ padding: "14px 34px", borderRadius: 12, border: `1.5px solid ${C.gray}66`, fontFamily: F.bold, fontSize: 28, color: C.gray }}>
            Details
          </div>
        </div>
      </div>
      <Cursor size={50} style={{ position: "absolute", left: 120, top: 178 + press * 4 }} />
      <div style={{ position: "absolute", right: 24, top: 24, fontFamily: F.mono, fontSize: 24, color: C.neon }}>×{clicks}</div>
    </div>
  );
};

const SIGNALS: { label: string; icon: IconName; y: number }[] = [
  { label: "Metrics", icon: "chart", y: 60 },
  { label: "Logs", icon: "file", y: 230 },
  { label: "Traces", icon: "branch", y: 400 },
];

/** Fix two: the approve-button loop that numbs, against a workspace that pulls signals together for the engineer to reason over. */
export const InTheLoop: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const wireAt = r(272.6);

  return (
    <AbsoluteFill style={{ padding: "140px 120px 80px", alignItems: "stretch", justifyContent: "flex-start" }}>
      <Kicker delay={r(262.2)}>Fix 02</Kicker>
      <div style={{ display: "flex", gap: 80, marginTop: 40 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 40 }}>
          <Reveal delay={r(262.6)}>
            <div style={{ ...colHead, color: C.gray }}>Human on the side</div>
          </Reveal>
          <Reveal delay={r(263.4)}>
            <RubberStamp clickAt={r(264.4)} every={20} />
          </Reveal>
          <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
            <Figure size={110} color={mixHex(C.white, C.gray, interpolate(frame, [r(267), r(270)], [0, 1], clamp))} delay={r(266.5)} />
            <MeterBar
              label="Engagement"
              value={0.85}
              steps={[{ at: r(267.0), value: 0.12 }]}
              over={80}
              decayColor={C.gray}
              status="passive"
              statusAt={r(269.0)}
              delay={r(266.6)}
              width={480}
            />
          </div>
        </div>

        <div style={{ width: 2, background: `${C.teal}55` }} />

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 40 }}>
          <Reveal delay={r(262.9)}>
            <div style={{ ...colHead, color: C.neon, textShadow: textGlow(C.neon, 0.5) }}>Human in the loop</div>
          </Reveal>
          <div style={{ position: "relative", height: 520 }}>
            <svg width={760} height={520} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              {SIGNALS.map((s, i) => {
                const k = interpolate(frame, [wireAt + i * 6, wireAt + i * 6 + 18], [0, 1], { ...clamp, easing: EASE });
                const x1 = 300;
                const y1 = s.y + 50;
                const x2 = 560;
                const y2 = 250;
                const d = `M${x1} ${y1} C${x1 + 120} ${y1} ${x2 - 120} ${y2} ${x2} ${y2}`;
                return (
                  <path
                    key={s.label}
                    d={d}
                    fill="none"
                    stroke={C.neon}
                    strokeWidth={3}
                    strokeDasharray={400}
                    strokeDashoffset={400 * (1 - k)}
                    style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
                  />
                );
              })}
            </svg>
            {SIGNALS.map((s, i) => (
              <Reveal key={s.label} delay={r(271.4) + i * 5} x={-20} y={0} style={{ position: "absolute", left: 0, top: s.y }}>
                <div
                  style={{
                    width: 300,
                    height: 100,
                    padding: "0 24px",
                    borderRadius: 16,
                    background: `${C.panel}dd`,
                    border: `1.5px solid ${C.teal}88`,
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                  }}
                >
                  <Icon name={s.icon} size={42} color={C.neon} />
                  <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{s.label}</span>
                </div>
              </Reveal>
            ))}
            <div style={{ position: "absolute", left: 560, top: 160 }}>
              <Figure size={170} lit={interpolate(frame, [wireAt + 20, wireAt + 40], [0, 1], clamp)} sub="engaged" delay={r(271.6)} />
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Back to the 5 %: a prompt can't fix it, the sharp engineer does — the slice turns from alarm to neon. */
export const SharpEngineer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const saved = interpolate(frame, [r(282.45), r(283.2)], [0, 1], clamp);
  const strike = interpolate(frame, [r(280.5), r(281.2)], [0, 1], { ...clamp, easing: EASE });
  const caret = Math.floor(frame / 15) % 2 === 0 ? 1 : 0;
  const crisis = mixHex(C.danger, C.neon, saved);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 170 }}>
      <SplitRing
        size={600}
        thickness={84}
        pop={36}
        startAngle={99}
        sweep={14}
        slices={[
          { value: 95, display: "95%", color: C.teal, at: r(278.1) },
          { value: 5, display: "5%", label: "the crisis", color: crisis, at: r(278.3) },
        ]}
        focus={1}
        focusAt={r(278.7)}
        style={{ marginLeft: -40 }}
      />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <Reveal delay={r(279.0)}>
          <div
            style={{
              position: "relative",
              width: 600,
              padding: "26px 30px",
              borderRadius: 16,
              background: `${C.panel}dd`,
              border: `1.5px solid ${C.gray}66`,
              fontFamily: F.mono,
              fontSize: 32,
              color: C.white,
              opacity: 1 - strike * 0.45,
            }}
          >
            <span style={{ color: C.teal }}>&gt; </span>fix production
            <span style={{ opacity: caret * (1 - strike), color: C.neon }}>▍</span>
            <div
              style={{
                position: "absolute",
                left: 20,
                top: "50%",
                height: 6,
                width: `calc(${strike * 100}% - ${strike * 40}px)`,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
              }}
            />
          </div>
        </Reveal>
        <Figure size={240} color={saved > 0 ? mixHex(C.gray, C.neon, saved) : C.gray} lit={saved} delay={r(279.4)} />
      </div>
    </AbsoluteFill>
  );
};
