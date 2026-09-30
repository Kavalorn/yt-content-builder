import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DailyRuns } from "../../shared/DailyRuns";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Logo } from "../../shared/Logo";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { DailyTrace, noisy } from "../components/DailyTrace";
import { FrozenCard } from "../components/FrozenCard";
import { ModelTag, OPUS5, OPUS55, RES } from "../components/ModelTag";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Top: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 130 }) => (
  <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center" }}>
    {children}
  </div>
);

/* ── 3:41 · rules first, published, then data ───────────────────── */

export const Prereg: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = (at: number, d = 12) => interpolate(frame, [r(at), r(at) + d], [0, 1], { ...clamp, easing: EASE });
  const railY = 700;
  const pinX = 420;
  const dotsFrom = 720;
  const dotsTo = 1720;

  return (
    <AbsoluteFill>
      <Top>
        <Kicker delay={r(221.6)}>pre-registered</Kicker>
      </Top>

      {/* rail */}
      <div
        style={{
          position: "absolute",
          left: 150,
          top: railY,
          width: 1620,
          height: 4,
          borderRadius: 2,
          background: `${C.gray}66`,
          scale: `${e(222.0, 20)} 1`,
          transformOrigin: "left center",
        }}
      />

      {/* the rules document */}
      <div
        style={{
          position: "absolute",
          left: pinX - 190,
          top: 250,
          width: 380,
          padding: "30px 30px 34px",
          borderRadius: 20,
          background: `${C.panel}ee`,
          border: `2px solid ${C.neon}`,
          boxShadow: glow(C.neon, 0.6),
          display: "flex",
          flexDirection: "column",
          gap: 14,
          opacity: e(225.0),
          translate: `0px ${interpolate(e(225.0), [0, 1], [24, 0])}px`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="file" size={40} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Analysis rules</div>
        </div>
        {[88, 70, 94, 62, 80].map((w, i) => (
          <div key={i} style={{ width: `${w}%`, height: 11, borderRadius: 6, background: `${C.gray}44` }} />
        ))}
        <div
          style={{
            position: "absolute",
            right: -30,
            bottom: -22,
            rotate: "-8deg",
            padding: "8px 18px",
            borderRadius: 10,
            border: `3px solid ${C.neon}`,
            background: C.bgDeep,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: F.bold,
            fontSize: 26,
            color: C.neon,
            letterSpacing: 2,
            opacity: e(229.1, 8),
            scale: `${interpolate(e(229.1, 8), [0, 1], [1.5, 1])}`,
          }}
        >
          <Icon name="globe" size={26} color={C.neon} />
          PUBLISHED
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: pinX - 2,
          top: 480,
          width: 4,
          height: railY - 480,
          background: C.neon,
          opacity: e(225.0),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: pinX - 14,
          top: railY - 12,
          width: 28,
          height: 28,
          borderRadius: 14,
          background: C.neon,
          boxShadow: glow(C.neon, 1.2),
          opacity: e(225.0),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: pinX,
          top: railY + 36,
          translate: "-50% 0px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontFamily: F.mono,
          fontSize: 24,
          color: C.white,
          whiteSpace: "nowrap",
          opacity: e(230.3),
        }}
      >
        <Icon name="clock" size={26} color={C.neon} />
        public timestamp
      </div>

      {/* the data, afterwards */}
      {Array.from({ length: 30 }, (_, i) => {
        const x = dotsFrom + (i / 29) * (dotsTo - dotsFrom);
        const on = interpolate(frame, [r(227.3) + i * 1.4, r(227.3) + i * 1.4 + 6], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - 9,
              top: railY - 7,
              width: 18,
              height: 18,
              borderRadius: 9,
              background: C.gray,
              opacity: on,
              scale: `${on}`,
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: dotsFrom,
          top: railY + 36,
          fontFamily: F.mono,
          fontSize: 24,
          color: C.gray,
          opacity: e(228.2),
        }}
      >
        data points →
      </div>

      {/* nothing tweaked afterwards */}
      <div
        style={{
          position: "absolute",
          left: pinX,
          top: railY - 120,
          width: dotsTo - pinX,
          height: 60,
          borderTop: `3px dashed ${C.neon}`,
          borderLeft: `3px dashed ${C.neon}`,
          borderRight: `3px dashed ${C.neon}`,
          borderRadius: "10px 10px 0 0",
          opacity: e(231.0),
          scale: `${e(231.0, 20)} 1`,
          transformOrigin: "left center",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: (pinX + dotsTo) / 2 + 150,
          top: railY - 172,
          translate: "-50% 0px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "6px 16px",
          background: C.bg,
          fontFamily: F.bold,
          fontSize: 30,
          color: C.neon,
          whiteSpace: "nowrap",
          opacity: e(231.4),
        }}
      >
        <Icon name="lock" size={30} color={C.neon} />
        no edits after this point
      </div>
    </AbsoluteFill>
  );
};

/* ── 3:53 · baseline, two windows, three conditions ─────────────── */

export const Windows: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 130, width: "100%", display: "flex", justifyContent: "center" }}>
        <DailyRuns
          days={30}
          width={1640}
          cellHeight={70}
          delay={r(233.7)}
          stagger={0.5}
          numbers
          phases={[
            { from: 1, to: 10, label: "Baseline", sub: "days 1–10", color: C.teal, at: r(233.9) },
            { from: 11, to: 20, label: "Window A", sub: "days 11–20", color: C.neon, at: r(236.0) },
            { from: 21, to: 30, label: "Window B", sub: "days 21–30", color: C.neon, at: r(236.6) },
          ]}
        />
      </div>
      <div style={{ position: "absolute", top: 450, width: "100%", display: "flex", justifyContent: "center" }}>
        <Ledger
          items={[
            { label: "Clears the 99% interval", sub: "in window A and in window B", at: r(238.3) },
            { label: "At least 3 points", sub: "smaller moves don't count", at: r(241.4) },
            { label: "Absent in the control arm", sub: "otherwise it isn't the model", at: r(243.3) },
          ]}
          gate="All three, or no call"
          gateAt={r(245.0)}
          width={1280}
          size={40}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ── 4:06 · the control arm ──────────────────────────────────────── */

const MAIN = noisy(20, 0.64, 0.04, "ln-main", { at: 12, drop: 0.22 });
const CTRL = noisy(20, 0.56, 0.04, "ln-ctrl", { at: 12, drop: 0.22 });

export const ControlArm: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = (at: number, d = 12) => interpolate(frame, [r(at), r(at) + d], [0, 1], { ...clamp, easing: EASE });
  const lanes = [
    { y: 290, name: "Opus 5.5", sub: "the panel", color: OPUS55, at: 246.4, values: MAIN },
    { y: 620, name: "Opus 5", sub: "control arm", color: OPUS5, at: 249.3, values: CTRL },
  ];

  return (
    <AbsoluteFill>
      <Top top={120}>
        <Kicker delay={r(246.3)} accent={C.qwen}>
          the control arm
        </Kicker>
      </Top>

      {lanes.map((l) => (
        <React.Fragment key={l.name}>
          <div style={{ position: "absolute", left: 110, top: l.y + 30 }}>
            <ModelTag name={l.name} sub={l.sub} size={50} delay={r(l.at)} color={l.color} />
          </div>
          <div
            style={{
              position: "absolute",
              left: 450,
              top: l.y + 88,
              width: 300,
              height: 4,
              background: `repeating-linear-gradient(90deg, ${l.color} 0 10px, transparent 10px 20px)`,
              backgroundPositionX: frame * 1.5,
              opacity: e(252.2),
            }}
          />
          <div style={{ position: "absolute", left: 1020, top: l.y }}>
            <DailyTrace
              values={l.values}
              width={640}
              height={180}
              color={l.color}
              drawAt={r(253.9)}
              drawDuration={22}
              marker={{ day: 11.5, at: r(254.8), color: C.white }}
            />
          </div>
        </React.Fragment>
      ))}

      {/* same science questions, same pipeline */}
      <div
        style={{
          position: "absolute",
          left: 750,
          top: 290,
          width: 230,
          height: 510,
          borderRadius: 24,
          border: `2px solid ${C.teal}`,
          background: `${C.panel}cc`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          opacity: e(251.4),
          translate: `0px ${interpolate(e(251.4), [0, 1], [20, 0])}px`,
        }}
      >
        <Icon name="flask" size={60} color={C.white} strokeWidth={1.6} />
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, textAlign: "center", lineHeight: 1.15 }}>
          same
          <br />
          science
          <br />
          questions
        </div>
        <div style={{ width: 120, height: 2, background: `${C.teal}88` }} />
        <Icon name="layers" size={60} color={C.white} strokeWidth={1.6} />
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, textAlign: "center", lineHeight: 1.15 }}>
          same
          <br />
          pipeline
        </div>
      </div>

      {/* verdict */}
      <div
        style={{
          position: "absolute",
          left: 1690,
          top: 330,
          display: "flex",
          flexDirection: "column",
          gap: 26,
          width: 210,
        }}
      >
        <div style={{ opacity: e(255.9) }}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>the model</div>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 44,
              color: C.gray,
              textDecoration: "line-through",
              textDecorationColor: C.danger,
              textDecorationThickness: 5,
            }}
          >
            changed
          </div>
        </div>
        <div style={{ opacity: e(257.3) }}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>harness or platform</div>
          <div style={{ fontFamily: F.display, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 1) }}>
            changed
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 1020,
          top: 870,
          width: 640,
          textAlign: "center",
          fontFamily: F.bold,
          fontSize: 30,
          color: C.white,
          opacity: e(254.4),
        }}
      >
        both slide on the same day
      </div>
    </AbsoluteFill>
  );
};

/* ── 4:19 · the platform is already weird ────────────────────────── */

type Kind = "pass" | "swap" | "refuse";
const PACKETS: Kind[] = ["pass", "pass", "swap", "pass", "pass", "refuse", "pass", "swap", "pass", "refuse", "pass", "pass", "refuse", "pass"];

const Packet: React.FC<{ kind: Kind; spawn: number }> = ({ kind, spawn }) => {
  const frame = useCurrentFrame();
  const t = frame - spawn;
  if (t < 0 || t > 64) return null;
  const toGate = interpolate(t, [0, 22], [0, 1], { ...clamp, easing: EASE_IO });
  const after = interpolate(t, [24, 46], [0, 1], { ...clamp, easing: EASE_IO });
  const fade = interpolate(t, [0, 4, 54, 64], [0, 1, 1, 0], clamp);
  const gateX = 820;
  let x = 330 + (gateX - 330) * toGate;
  let y = 480;
  if (kind === "pass") x += (1340 - gateX) * after;
  else y += (730 - 480) * after;
  const color = kind === "pass" ? OPUS55 : kind === "swap" ? OPUS5 : C.danger;
  const text = kind === "pass" ? "5.5" : kind === "swap" ? "5" : "✕";
  return (
    <div
      style={{
        position: "absolute",
        left: x - 36,
        top: y - 36,
        width: 72,
        height: 72,
        borderRadius: 16,
        border: `3px solid ${color}`,
        background: `${color}22`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.display,
        fontSize: 30,
        color,
        opacity: fade,
      }}
    >
      {text}
    </div>
  );
};

export const Platform: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = (at: number, d = 12) => interpolate(frame, [r(at), r(at) + d], [0, 1], { ...clamp, easing: EASE });
  const flowAt = r(261.0);
  const every = 13;
  const spawnOf = (i: number) => flowAt + i * every;
  // A packet is binned 46 frames after it spawns.
  const rejected = PACKETS.filter((k, i) => k !== "pass" && frame >= spawnOf(i) + 46).length;
  const excluded = [5, 17, 22, 40, 51, 63];

  return (
    <AbsoluteFill>
      <Top top={120}>
        <Kicker delay={r(259.2)} accent={C.qwen}>
          the platform is already weird
        </Kicker>
      </Top>

      {/* source */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 410,
          width: 180,
          height: 140,
          borderRadius: 20,
          border: `2px solid ${C.teal}`,
          background: `${C.panel}cc`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: e(259.3),
        }}
      >
        <Icon name="file" size={44} color={C.white} />
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>requests</div>
      </div>

      {/* safety classifier */}
      <div
        style={{
          position: "absolute",
          left: 720,
          top: 340,
          width: 200,
          height: 280,
          borderRadius: 22,
          border: `3px solid ${C.qwen}`,
          background: `${C.qwen}14`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          opacity: e(261.2),
        }}
      >
        <Icon name="shield" size={64} color={C.qwen} />
        <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white, textAlign: "center", lineHeight: 1.1 }}>
          safety
          <br />
          classifier
        </div>
      </div>

      {PACKETS.map((k, i) => (
        <Packet key={i} kind={k} spawn={spawnOf(i)} />
      ))}

      {/* kept */}
      <div
        style={{
          position: "absolute",
          left: 1300,
          top: 540,
          width: 110,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 22,
          color: C.neon,
          opacity: e(262.0),
        }}
      >
        scored
      </div>

      {/* rejected bin */}
      <div
        style={{
          position: "absolute",
          left: 640,
          top: 760,
          width: 360,
          height: 150,
          borderRadius: 20,
          border: `3px dashed ${C.danger}`,
          background: `${C.danger}10`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 26,
          opacity: e(262.5),
        }}
      >
        <div style={{ fontFamily: F.display, fontSize: 74, color: C.danger }}>{rejected}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>rejected</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: e(268.2) }}>and counted</div>
        </div>
      </div>

      {/* legend */}
      <div style={{ position: "absolute", left: 110, top: 640, display: "flex", flexDirection: "column", gap: 14 }}>
        {[
          { c: OPUS5, t: "answered by Opus 5", at: 262.3, logo: true },
          { c: C.danger, t: "refused · biology, some math", at: 265.0, logo: false },
        ].map((l) => (
          <div key={l.t} style={{ display: "flex", alignItems: "center", gap: 12, opacity: e(l.at) }}>
            <div style={{ width: 22, height: 22, borderRadius: 5, border: `3px solid ${l.c}` }} />
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.white, whiteSpace: "nowrap" }}>{l.t}</div>
            {l.logo ? <Logo name="claude" dir={RES} size={30} delay={r(l.at)} /> : null}
          </div>
        ))}
      </div>

      {/* the panel, with touched questions excluded */}
      <div style={{ position: "absolute", left: 1470, top: 330, opacity: e(270.3) }}>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginBottom: 14 }}>the panel</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 38px)", gap: 7 }}>
          {Array.from({ length: 78 }, (_, i) => {
            const out = excluded.includes(i) && frame >= r(270.9) + excluded.indexOf(i) * 3;
            return (
              <div
                key={i}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 7,
                  border: `2px solid ${out ? C.danger : `${C.neon}88`}`,
                  background: out ? "transparent" : `${C.neon}22`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  color: C.danger,
                  fontFamily: F.bold,
                }}
              >
                {out ? "✕" : null}
              </div>
            );
          })}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.danger, marginTop: 14, opacity: e(271.3) }}>
          touched → excluded
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 4:32 · the audit: flagged, kept, and analysed both ways ─────── */

const FLAGGED = [3, 9, 14, 22, 30, 37, 41];

const MiniPanel: React.FC<{ title: string; sub: string; drop: boolean; delay: number }> = ({ title, sub, drop, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 700,
        padding: "30px 34px",
        borderRadius: 22,
        background: `${C.panel}cc`,
        border: `2px solid ${drop ? C.qwen : C.neon}88`,
        display: "flex",
        flexDirection: "column",
        gap: 20,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [26, 0])}px`,
      }}
    >
      <div>
        <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{sub}</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(16, 30px)", gap: 8 }}>
        {Array.from({ length: 48 }, (_, i) => {
          const flagged = FLAGGED.includes(i);
          return (
            <div
              key={i}
              style={{
                width: 30,
                height: 30,
                borderRadius: 6,
                border: `2px solid ${flagged ? C.qwen : `${C.neon}88`}`,
                background: flagged ? (drop ? "transparent" : `${C.qwen}44`) : `${C.neon}22`,
                opacity: flagged && drop ? 0.35 : 1,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export const Audit: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 150, width: "100%", display: "flex", justifyContent: "center", gap: 200 }}>
        <StatCard value="8" label="answer keys look wrong" accent={C.qwen} delay={r(273.3)} size={130} />
        <StatCard value="30" label="ambiguous questions" accent={C.qwen} delay={r(276.7)} size={130} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 470,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          gap: 60,
        }}
      >
        <MiniPanel title="Main analysis" sub="flagged questions stay in" drop={false} delay={r(278.1)} />
        <MiniPanel title="Separate analysis" sub="rerun without them" drop delay={r(280.0)} />
      </div>
    </AbsoluteFill>
  );
};

/* ── 4:43 · built with Claude, so built to be checked ───────────── */

export const WrittenByClaude: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(289.2);
  const e = (at: number, d = 12) => interpolate(frame, [r(at), r(at) + d], [0, 1], { ...clamp, easing: EASE });
  const loopDraw = e(287.8, 30);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <Top top={130}>
          <Kicker delay={r(283.4)} accent={C.qwen}>
            one more twist
          </Kicker>
        </Top>
        {/* Claude writes the code… */}
        <div
          style={{
            position: "absolute",
            left: 230,
            top: 380,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            opacity: e(285.8),
          }}
        >
          <Logo name="claude" dir={RES} size={150} delay={r(285.8)} />
          <div style={{ fontFamily: F.display, fontSize: 56, color: C.white }}>Claude</div>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>helped write it</div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 760,
            top: 400,
            width: 400,
            padding: "30px 30px",
            borderRadius: 20,
            background: `${C.bgDeep}ee`,
            border: `2px solid ${C.teal}`,
            display: "flex",
            flexDirection: "column",
            gap: 12,
            opacity: e(286.4),
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>livenerf/</div>
          {["runner", "graders", "analysis"].map((f) => (
            <div key={f} style={{ fontFamily: F.mono, fontSize: 24, color: C.white, paddingLeft: 24 }}>
              {f}
            </div>
          ))}
        </div>
        {/* …that measures Claude */}
        <div style={{ position: "absolute", left: 1330, top: 420, opacity: e(287.8) }}>
          <ModelTag name="Opus 5.5" sub="being measured" size={60} stack delay={r(287.8)} color={OPUS55} />
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <marker id="ln-arrow" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill={C.neon} />
            </marker>
          </defs>
          <line x1={560} y1={500} x2={740} y2={500} stroke={C.teal} strokeWidth={4} opacity={e(286.4)} markerEnd="url(#ln-arrow)" />
          <line x1={1180} y1={500} x2={1300} y2={500} stroke={C.teal} strokeWidth={4} opacity={e(287.8)} markerEnd="url(#ln-arrow)" />
          <path
            d="M 1440 700 C 1440 860, 380 860, 380 700"
            fill="none"
            stroke={C.qwen}
            strokeWidth={4}
            strokeDasharray="12 10"
            opacity={loopDraw}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            top: 870,
            width: "100%",
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 32,
            color: C.qwen,
            opacity: e(288.2),
          }}
        >
          the same family on both ends
        </div>
      </Phase>

      <Phase from={split} to={r(297.75) + 10}>
        <div style={{ position: "absolute", top: 230, width: "100%", display: "flex", justifyContent: "center", gap: 70 }}>
          <FrozenCard
            glyph={<div style={{ fontFamily: F.mono, fontSize: 64, color: C.white }}>a == b</div>}
            title="Graders"
            sub="plain functions"
            badge="check"
            delay={r(289.4)}
            width={420}
          />
          <FrozenCard icon="sliders" title="Thresholds" sub="locked in advance" delay={r(291.4)} width={420} />
          <FrozenCard icon="database" title="Raw data" sub="public" badge="globe" delay={r(292.7)} width={420} />
        </div>
        <div
          style={{
            position: "absolute",
            top: 680,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            opacity: e(294.4),
            translate: `0px ${interpolate(e(294.4), [0, 1], [20, 0])}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "22px 40px",
              borderRadius: 18,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}12`,
              boxShadow: glow(C.neon, 0.8),
            }}
          >
            <Icon name="eye" size={48} color={C.neon} />
            <div style={{ fontFamily: F.display, fontSize: 56, color: C.white }}>
              Verify, <span style={{ color: C.neon }}>don't trust</span>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
