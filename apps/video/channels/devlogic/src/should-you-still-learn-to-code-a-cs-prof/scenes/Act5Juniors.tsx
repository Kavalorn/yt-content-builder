import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CycleWave } from "../../shared/CycleWave";
import { GhostEditor } from "../../shared/GhostEditor";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { YesAndMark } from "../components/YesAnd";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GEN = C.qwen;

const TRACK_X0 = 220;
const TRACK_X1 = 1700;
const LANES = { peer: 430, you: 750 };

/** Zig-zag that gets wilder the further it runs: the mess a fast run leaves. */
const tangle = (x0: number, x1: number, y: number) => {
  let d = `M ${x0} ${y}`;
  const steps = Math.max(1, Math.floor((x1 - x0) / 14));
  for (let i = 1; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const amp = 10 + (i / steps) * 70;
    d += ` L ${x.toFixed(1)} ${(y + Math.sin(i * 2.7) * amp + Math.cos(i * 1.3) * amp * 0.5).toFixed(1)}`;
  }
  return d;
};

const RunnerTag: React.FC<{ x: number; y: number; text: string; color: string; at: number }> = ({ x, y, text, color, at }) => {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y - 82,
        translate: "-50% 0px",
        padding: "6px 16px",
        borderRadius: 999,
        border: `1px solid ${color}`,
        background: `${color}1A`,
        fontFamily: F.mono,
        fontSize: 22,
        color,
        whiteSpace: "nowrap",
        opacity: e,
      }}
    >
      {text}
    </div>
  );
};

/**
 * Juniors as a race on two lanes. The vibe coder pulls ahead and drags a
 * tangle that gets wilder until it snaps; the deliberate coder lays clean
 * blocks, gets called slow, picks up AI assistance and finishes.
 */
export const TwoRunners: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lanes = useEnter(r(295.6), 16);
  const peer = interpolate(frame, [r(298.0), r(309.0)], [0, 0.72], clamp);
  const you = interpolate(frame, [r(298.0), r(309.0), r(317.0), r(320.2)], [0, 0.36, 0.6, 0.97], clamp);
  const px = TRACK_X0 + (TRACK_X1 - TRACK_X0) * peer;
  const yx = TRACK_X0 + (TRACK_X1 - TRACK_X0) * you;
  const snap = interpolate(frame, [r(310.2), r(310.8)], [0, 1], clamp);
  const shake = frame > r(309.4) && frame < r(310.8) ? Math.sin(frame * 2.3) * 6 : 0;
  const blocks = Math.floor((yx - TRACK_X0) / 46);
  const company = useEnter(r(303.4), 14);
  const won = useEnter(r(319.6), 12);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Kicker delay={r(295.9)}>Juniors</Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          right: 120,
          top: 100,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 24px",
          borderRadius: 14,
          border: `1px solid ${GEN}88`,
          background: `${GEN}12`,
          fontFamily: F.mono,
          fontSize: 26,
          color: C.white,
          opacity: company * (1 - interpolate(frame, [r(309.4), r(310.4)], [0, 0.6], clamp)),
        }}
      >
        <Icon name="users" size={32} color={GEN} />
        company: <span style={{ color: GEN }}>speed</span> &gt; understanding
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: lanes }}>
        {Object.values(LANES).map((y) => (
          <line key={y} x1={TRACK_X0} x2={TRACK_X1} y1={y + 60} y2={y + 60} stroke={`${C.gray}44`} strokeWidth={2} />
        ))}
        <line x1={TRACK_X1 + 40} x2={TRACK_X1 + 40} y1={330} y2={850} stroke={won > 0 ? C.neon : `${C.gray}66`} strokeWidth={3} strokeDasharray="10 10" />
        <path
          d={tangle(TRACK_X0, Math.max(TRACK_X0 + 1, px - 30), LANES.peer)}
          fill="none"
          stroke={snap > 0.5 ? C.danger : GEN}
          strokeWidth={3}
          opacity={0.85 - snap * 0.55}
          strokeDasharray={snap > 0.5 ? "6 18" : undefined}
          style={{ translate: `${shake}px 0px` }}
        />
      </svg>

      {[
        { y: LANES.peer, label: "Peer · vibe coding", icon: "sparkle" as IconName, color: GEN },
        { y: LANES.you, label: "You · deliberate", icon: "keyboard" as IconName, color: C.neon },
      ].map((l) => (
        <div
          key={l.label}
          style={{
            position: "absolute",
            left: TRACK_X0,
            top: l.y + 76,
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: F.bold,
            fontSize: 32,
            color: C.white,
            opacity: lanes,
          }}
        >
          <Icon name={l.icon} size={34} color={l.color} />
          {l.label}
        </div>
      ))}

      <div style={{ position: "absolute", left: TRACK_X0, top: LANES.you - 18, display: "flex", gap: 6 }}>
        {Array.from({ length: Math.max(0, blocks) }).map((_, i) => (
          <div key={i} style={{ width: 40, height: 36, borderRadius: 5, background: `${C.neon}44`, border: `1px solid ${C.neon}` }} />
        ))}
      </div>

      {[
        { x: px + shake, y: LANES.peer, color: snap > 0.5 ? C.danger : GEN },
        { x: yx, y: LANES.you, color: C.neon },
      ].map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: p.y,
            translate: "-50% -50%",
            width: 58,
            height: 58,
            borderRadius: 29,
            background: p.color,
            boxShadow: glow(p.color, 1.2),
            opacity: lanes,
          }}
        />
      ))}

      {snap > 0 ? (
        <div style={{ position: "absolute", left: px, top: LANES.peer - 120, translate: "-50% 0px", opacity: snap, display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="alert" size={44} color={C.danger} />
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>complexity</span>
        </div>
      ) : null}
      <RunnerTag x={yx} y={LANES.you - 20} text={frame < r(317.0) ? "called slow" : "+ AI assist"} color={frame < r(317.0) ? C.gray : C.neon} at={r(301.5)} />
      <div style={{ position: "absolute", left: TRACK_X1 + 40, top: 280, translate: "-50% 0px", opacity: 0.4 + won * 0.6 }}>
        <Icon name="flag" size={56} color={won > 0 ? C.neon : C.gray} />
      </div>
    </AbsoluteFill>
  );
};

/** Booms and busts, today in a trough, and no line drawn past today. */
export const BoomBust: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <div style={{ alignSelf: "flex-start", marginLeft: 120 }}>
        <Kicker delay={r(320.6)}>The job market</Kicker>
      </div>
      <CycleWave
        delay={r(320.6)}
        drawAt={r(320.8)}
        drawDuration={54}
        nowAt={r(322.9)}
        nowLabel="now: good students struggling"
        labelsAt={r(326.4)}
        futureAt={r(325.2)}
        futureLabel="?"
        width={1640}
        height={620}
      />
    </AbsoluteFill>
  );
};

const Ticket: React.FC<{ i: number; at: number }> = ({ i, at }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at + i * 3, 10);
  const a = (frame - at) / 22 + (i * 2 * Math.PI) / 12;
  const rad = 70 + (i % 4) * 34;
  return (
    <div
      style={{
        position: "absolute",
        left: 220 + Math.cos(a) * rad,
        top: 220 + Math.sin(a) * rad,
        translate: "-50% -50%",
        opacity: enter * 0.85,
      }}
    >
      <Icon name="file" size={40} color={i % 5 === 0 ? C.white : C.gray} />
    </div>
  );
};

/**
 * Job sites as a lottery drum: applications tumble, nothing comes out. Next
 * to it the two numbers that matter — it costs nothing, so use it; it costs
 * time, so keep that slice small.
 */
export const Lottery: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slice = interpolate(frame, [r(334.0), r(335.0)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 140 }}>
      <Reveal delay={r(329.6)} y={20}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div
            style={{
              position: "relative",
              width: 440,
              height: 440,
              borderRadius: 220,
              border: `4px solid ${GEN}`,
              background: `radial-gradient(circle, ${GEN}14, transparent 70%)`,
              boxShadow: glow(GEN, 0.6),
            }}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <Ticket key={i} i={i} at={r(329.8)} />
            ))}
          </div>
          <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Online job sites</span>
          <span style={{ fontFamily: F.mono, fontSize: 26, color: GEN, letterSpacing: 3 }}>mostly a lottery</span>
        </div>
      </Reveal>

      <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 50 }}>
        <Reveal delay={r(333.0)} y={14}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ width: 200, fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>cost</span>
            <span style={{ fontFamily: F.display, fontSize: 80, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>$0</span>
            <Icon name="check" size={50} color={C.neon} />
          </div>
        </Reveal>
        <Reveal delay={r(333.8)} y={14}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>your time</span>
            <div style={{ display: "flex", width: 760, height: 64, borderRadius: 12, overflow: "hidden", border: `1px solid ${C.panel}` }}>
              <div
                style={{
                  width: `${100 - slice * 85}%`,
                  background: `${GEN}55`,
                  display: "flex",
                  alignItems: "center",
                  paddingLeft: 14,
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: C.white,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
              >
                job sites
              </div>
              <div
                style={{
                  flex: 1,
                  background: `${C.neon}33`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 28,
                  color: C.neon,
                  opacity: slice,
                }}
              >
                people you know
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Neon on every F, so "four F's" counts itself. */
const Fs: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(" ").map((w, i) => (
      <React.Fragment key={i}>
        {i > 0 ? " " : null}
        {w.startsWith("F") ? (
          <>
            <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.7) }}>F</span>
            {w.slice(1)}
          </>
        ) : (
          w
        )}
      </React.Fragment>
    ))}
  </>
);

const CHAIN = [
  { label: "You", sub: "", y: 300, at: 336.8, weight: 0 },
  { label: "Family", sub: "strongest", y: 470, at: 338.0, weight: 10 },
  { label: "Friends", sub: "good", y: 640, at: 338.7, weight: 6 },
  { label: "Family of Friends", sub: "weaker · still ask", y: 810, at: 339.4, weight: 3 },
];
const CHAIN_X = 170;
const DEV_NAMES = ["development", "IT", "data team", "systems", "digital"];

const CompanyGrid: React.FC<{ at: number; litAt: number; namesAt: number }> = ({ at, litAt, namesAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 16);
  const lit = interpolate(frame, [litAt, litAt + 14], [0, 1], clamp);
  const cols = 15;
  const rows = 8;
  const isDev = (i: number) => {
    const c = i % cols;
    const rr = Math.floor(i / cols);
    return c >= 10 && c <= 13 && rr >= 2 && rr <= 4;
  };
  const nameIdx = Math.max(0, Math.min(DEV_NAMES.length - 1, Math.floor((frame - namesAt) / 24)));
  return (
    <div
      style={{
        width: 860,
        padding: 40,
        boxSizing: "border-box",
        borderRadius: 22,
        background: C.panelSoft,
        border: `1px solid ${C.panel}`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Any company</span>
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>100+ people</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 12 }}>
        {Array.from({ length: cols * rows }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              background: isDev(i) && lit > 0.5 ? C.neon : `${C.gray}44`,
              boxShadow: isDev(i) && lit > 0.5 ? glow(C.neon, 0.6) : "none",
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: lit }}>
        <Icon name="code" size={36} color={C.neon} />
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>{frame >= namesAt ? DEV_NAMES[nameIdx] : "development"}</span>
        <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>group</span>
      </div>
    </div>
  );
};

/**
 * The four F's as a chain of links that thin out with distance, the Google
 * aside, and the company on the other end: past a hundred people there is a
 * development group, whatever the org chart calls it.
 */
export const FourFs: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const link = interpolate(frame, [r(343.4), r(344.2)], [0, 1], { ...clamp, easing: EASE });
  const googleOut = r(343.0);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Kicker delay={r(336.3)}>The four F's</Kicker>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {CHAIN.slice(1).map((c, i) => {
          const t = interpolate(frame, [r(c.at) - 6, r(c.at) + 8], [0, 1], clamp);
          return (
            <line
              key={c.label}
              x1={CHAIN_X + 40}
              x2={CHAIN_X + 40}
              y1={CHAIN[i].y + 40}
              y2={CHAIN[i].y + 40 + (c.y - CHAIN[i].y - 80) * t}
              stroke={C.neon}
              strokeWidth={c.weight}
              strokeLinecap="round"
              opacity={0.4 + c.weight / 16}
            />
          );
        })}
        <path
          d={`M ${CHAIN_X + 300} ${CHAIN[1].y} C 800 ${CHAIN[1].y}, 820 540, 950 540`}
          fill="none"
          stroke={C.neon}
          strokeWidth={4}
          strokeDasharray={800}
          strokeDashoffset={800 * (1 - link)}
          style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
        />
      </svg>
      {CHAIN.map((c, i) => (
        <Reveal key={c.label} delay={r(c.at)} y={14} style={{ position: "absolute", left: CHAIN_X, top: c.y - 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                background: i === 0 ? C.neon : C.bgDeep,
                border: `3px solid ${C.neon}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name={i === 0 ? "user" : "users"} size={40} color={i === 0 ? C.bgDeep : C.neon} />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
                <Fs text={c.label} />
              </span>
              {c.sub ? <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{c.sub}</span> : null}
            </div>
          </div>
        </Reveal>
      ))}

      <Phase from={r(340.2)} to={googleOut + 8} style={{ left: 900, width: 860 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Logo name="google" dir="yt-video-48" size={120} delay={r(340.4)} label="Google" />
          <Reveal delay={r(341.2)} y={10}>
            <span
              style={{
                padding: "10px 24px",
                borderRadius: 999,
                border: `1px solid ${C.gray}88`,
                fontFamily: F.mono,
                fontSize: 28,
                color: C.gray,
              }}
            >
              not required
            </span>
          </Reveal>
        </div>
      </Phase>

      <Phase from={googleOut} to={r(349.17) + 30} style={{ left: 940, width: 860 }}>
        <CompanyGrid at={googleOut} litAt={r(345.4)} namesAt={r(346.6)} />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * One student, one question about a parent, one lead. The path goes in as an
 * analyst and climbs to programming on top.
 */
export const Costco: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lucky = interpolate(frame, [r(354.3), r(354.9)], [0, 1], { ...clamp, easing: EASE });
  const wire = interpolate(frame, [r(351.4), r(352.2)], [0, 1], { ...clamp, easing: EASE });
  const ask = interpolate(frame, [r(349.5), r(349.9), r(351.2), r(351.6)], [0, 1, 1, 0], clamp);
  const STEPS = [
    { label: "Analyst", sub: "first", at: 357.0, h: 150 },
    { label: "Programming", sub: "on top", at: 358.5, h: 280 },
  ];
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line
          x1={330}
          y1={540}
          x2={330 + (640 - 330) * wire}
          y2={540}
          stroke={lucky > 0.5 ? C.neon : C.gray}
          strokeWidth={lucky > 0.5 ? 6 : 3}
          style={{ filter: lucky > 0.5 ? `drop-shadow(0 0 10px ${C.neon})` : "none" }}
        />
      </svg>

      <Reveal delay={r(349.3)} y={16} style={{ position: "absolute", left: 240, top: 540, translate: "-50% -50%" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ width: 150, height: 150, borderRadius: 75, background: C.panelSoft, border: `2px solid ${C.white}88`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="user" size={80} color={C.white} />
          </div>
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>student</span>
        </div>
      </Reveal>
      <div
        style={{
          position: "absolute",
          left: 330,
          top: 380,
          padding: "14px 26px",
          borderRadius: "18px 18px 18px 4px",
          background: `${C.neon}16`,
          border: `1px solid ${C.neon}88`,
          fontFamily: F.bold,
          fontSize: 34,
          color: C.white,
          opacity: ask,
        }}
      >
        What does your parent do?
      </div>

      <Reveal delay={r(351.6)} y={16} style={{ position: "absolute", left: 640, top: 540, translate: "0px -50%" }}>
        <div
          style={{
            width: 440,
            padding: "34px 40px",
            boxSizing: "border-box",
            borderRadius: 20,
            background: C.panelSoft,
            border: `2px solid ${lucky > 0.5 ? C.neon : C.panel}`,
            boxShadow: lucky > 0.5 ? glow(C.neon, 1) : "none",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>parent at</span>
          <span style={{ fontFamily: F.display, fontSize: 76, color: C.white, lineHeight: 1 }}>Costco</span>
          <span style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>corporate</span>
        </div>
      </Reveal>
      <div
        style={{
          position: "absolute",
          left: 860,
          top: 300,
          translate: "-50% 0px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          opacity: lucky,
        }}
      >
        <Icon name="sparkle" size={44} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon, textShadow: textGlow(C.neon, 0.7) }}>“Extremely lucky.”</span>
      </div>

      <div style={{ position: "absolute", left: 1180, bottom: 1080 - 760, display: "flex", alignItems: "flex-end", gap: 16 }}>
        {STEPS.map((s) => {
          const e = interpolate(frame, [r(s.at), r(s.at) + 16], [0, 1], { ...clamp, easing: EASE });
          return (
            <div
              key={s.label}
              style={{
                width: 290,
                height: s.h,
                boxSizing: "border-box",
                padding: 24,
                borderRadius: "14px 14px 0 0",
                background: `${C.teal}${s.h > 200 ? "55" : "33"}`,
                border: `2px solid ${s.h > 200 ? C.neon : C.teal}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-start",
                gap: 4,
                opacity: e,
                translate: `0px ${(1 - e) * 30}px`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{s.label}</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{s.sub}</span>
            </div>
          );
        })}
      </div>
      <Reveal delay={r(356.4)} y={10} style={{ position: "absolute", left: 1180, top: 790 }}>
        <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.neon, textTransform: "uppercase" }}>your way in</span>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The answer resolves the title — YES, AND you write the code — over the same
 * editor the film opened on, now with a person typing in it. Then the line to
 * employers, in his words.
 */
export const Answer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const split = r(364.65);
  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6} style={{ flexDirection: "column", gap: 50 }}>
        <Kicker delay={r(360.7)}>Should you still learn to code?</Kicker>
        <YesAndMark slotsAt={r(360.8)} yesAt={r(362.5)} andAt={r(363.0)} lockAt={r(362.5)} openAt={r(363.0)} size={110} />
        <GhostEditor
          delay={r(361.0)}
          file="assignment_03.py"
          width={1240}
          size={28}
          rows={4}
          cps={24}
          caretIndent={4}
          caretTag="you"
          caretTagAt={r(363.0)}
          lines={[
            { text: "def top_words(text, n):" },
            { text: "    counts = {}" },
            { text: "    for word in text.lower().split():", at: r(363.1) },
          ]}
        />
      </Phase>
      <Phase from={split} to={r(369.94) + 1} style={{ flexDirection: "column", gap: 40 }}>
        <Kicker delay={split + 4}>To companies</Kicker>
        <QuoteBlock delay={r(365.0)} source="Carson Gross" size={62} maxWidth={1500}>
          And companies: let the juniors write at least some of the code. It is in your interest.
        </QuoteBlock>
      </Phase>
    </AbsoluteFill>
  );
};
