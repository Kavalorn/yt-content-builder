import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { GhostEditor } from "../../shared/GhostEditor";
import { Icon, type IconName } from "../../shared/Icons";
import { Cursor } from "../../shared/PointerPath";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { YesAndMark } from "../components/YesAnd";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GEN = C.qwen;

const LINE_W = [0.62, 0.4, 0.78, 0.55, 0.7, 0.35, 0.82, 0.5, 0.66, 0.44];

const Lane: React.FC<{
  label: string;
  icon: IconName;
  color: string;
  at: number;
  lineAt: (i: number) => number;
  reach: number;
  tag?: string;
  tagAt?: number;
}> = ({ label, icon, color, at, lineAt, reach, tag, tagAt = 0 }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 14);
  const arrived = LINE_W.reduce((n, _, i) => n + (frame >= lineAt(i) ? 1 : 0), 0);
  const meter = interpolate(frame, [lineAt(0), lineAt(LINE_W.length - 1) + 12], [0, reach], clamp);
  const tagT = interpolate(frame, [tagAt, tagAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 50, opacity: enter, translate: `0px ${(1 - enter) * 20}px` }}>
      <div style={{ width: 330, display: "flex", alignItems: "center", gap: 18 }}>
        <Icon name={icon} size={50} color={color} />
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, lineHeight: 1.1 }}>{label}</span>
      </div>
      <div
        style={{
          width: 640,
          height: 250,
          boxSizing: "border-box",
          padding: "18px 24px",
          borderRadius: 14,
          background: C.panelSoft,
          border: `1px solid ${color}55`,
          display: "flex",
          flexDirection: "column",
          gap: 9,
        }}
      >
        {LINE_W.map((w, i) => (
          <div
            key={i}
            style={{
              height: 13,
              width: `${w * 100}%`,
              marginLeft: (i % 3) * 30,
              borderRadius: 4,
              background: color,
              opacity: i < arrived ? 0.75 : 0.06,
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>can read it</span>
        <div style={{ width: 420, height: 34, borderRadius: 8, background: `${C.panel}`, overflow: "hidden" }}>
          <div style={{ width: `${meter * 100}%`, height: "100%", background: color, boxShadow: glow(color, 0.8) }} />
        </div>
        {tag ? (
          <span
            style={{
              alignSelf: "flex-start",
              padding: "6px 16px",
              borderRadius: 999,
              border: `1px solid ${color}`,
              background: `${color}18`,
              fontFamily: F.mono,
              fontSize: 22,
              color,
              opacity: tagT,
            }}
          >
            {tag}
          </span>
        ) : (
          <span style={{ height: 38 }} />
        )}
      </div>
    </div>
  );
};

const Trend: React.FC<{ label: string; color: string; at: number }> = ({ label, color, at }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 40], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: interpolate(t, [0, 0.15], [0, 1], clamp) }}>
      <span style={{ width: 330, fontFamily: F.mono, fontSize: 24, color: C.gray, textAlign: "right" }}>{label}</span>
      <div style={{ width: 360 * (0.25 + t * 0.75), height: 20, borderRadius: 6, background: color, boxShadow: glow(color, 0.5) }} />
      <span style={{ fontFamily: F.bold, fontSize: 34, color }}>↑</span>
    </div>
  );
};

/**
 * Reading skill is earned by writing. Hand-typed lines arrive one at a time
 * and each one moves the meter; generated lines land in one block and the
 * meter barely notices. Then the stakes: the more AI writes, the more reading
 * is worth.
 */
export const ReadingSkill: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Lane
        label="Written by hand"
        icon="keyboard"
        color={C.neon}
        at={r(147.0)}
        lineAt={(i) => r(147.5) + i * 15}
        reach={0.86}
        tag="gut feel"
        tagAt={r(153.8)}
      />
      <Lane
        label="Only generated"
        icon="sparkle"
        color={GEN}
        at={r(149.7)}
        lineAt={(i) => r(150.4) + i}
        reach={0.08}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 10 }}>
        <Trend label="code written by AI" color={GEN} at={r(156.6)} />
        <Trend label="value of reading code" color={C.neon} at={r(157.6)} />
      </div>
    </AbsoluteFill>
  );
};

const Broom: React.FC<{ at: number; phase: number; size?: number }> = ({ at, phase, size = 90 }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 10);
  const bob = Math.sin((frame + phase * 9) / 5) * 5;
  return (
    <svg
      width={size}
      height={size * 1.3}
      viewBox="0 0 60 78"
      style={{ opacity: enter, translate: `0px ${bob + (1 - enter) * 14}px`, overflow: "visible" }}
    >
      <line x1={24} y1={2} x2={24} y2={50} stroke={GEN} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M14 50 L34 50 L40 76 L8 76 Z" fill={`${GEN}55`} stroke={GEN} strokeWidth={2.5} strokeLinejoin="round" />
      {[14, 20, 26, 32].map((x) => (
        <line key={x} x1={x + 1} y1={54} x2={x - 1 + (x - 24) * 0.25} y2={74} stroke={GEN} strokeWidth={1.4} opacity={0.8} />
      ))}
      <line x1={24} y1={20} x2={44} y2={30} stroke={GEN} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M40 30 L56 30 L53 46 L43 46 Z" fill={`${C.teal}99`} stroke={C.neon} strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
};

/**
 * The Sorcerer's Apprentice as a running system: the broom copies itself and
 * keeps hauling, the water rises, and the STOP button is pressed twice to no
 * effect. The two status rows are the line's two verbs — understand, control.
 */
export const Apprentice: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const doublings = [164.8, 165.9, 167.0, 168.1, 169.2];
  const brooms = 16;
  const appear = (i: number) => {
    const gen = i === 0 ? 0 : Math.floor(Math.log2(i)) + 1;
    return r(doublings[Math.min(gen, doublings.length - 1)]) + (i % 4);
  };
  const water = interpolate(frame, [r(165.2), r(171.6)], [0, 1], clamp);
  const panel = useEnter(r(165.6), 14);
  const presses = [r(167.6), r(169.0)];
  const pressed = frame >= presses[0];
  const cursorT = interpolate(frame, [presses[0] - 18, presses[0] - 2], [0, 1], { ...clamp, easing: EASE });
  const dip = presses.reduce((s, p) => s + interpolate(frame, [p - 2, p + 2, p + 8], [0, 1, 0], clamp), 0);
  const statusRows = [
    { label: "understood", at: r(169.6) },
    { label: "controllable", at: r(170.3) },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Kicker delay={r(160.8)} accent={C.danger}>
          The trap
        </Kicker>
        <div style={{ height: 18 }} />
        <Title delay={r(161.2)} size={80} align="left">
          The Sorcerer's Apprentice
        </Title>
      </div>

      <div style={{ position: "absolute", left: 120, top: 330, width: 1060, height: 600, borderRadius: 18, overflow: "hidden", border: `1px solid ${C.panel}` }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: `${water * 70}%`,
            background: `linear-gradient(180deg, ${C.teal}66, ${C.teal}22)`,
            borderTop: `2px solid ${C.neon}88`,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 30,
            display: "grid",
            gridTemplateColumns: "repeat(8, 1fr)",
            gridTemplateRows: "repeat(2, 1fr)",
            alignItems: "center",
            justifyItems: "center",
          }}
        >
          {Array.from({ length: brooms }).map((_, i) => (
            <Broom key={i} at={appear(i)} phase={i} />
          ))}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 1260,
          top: 330,
          width: 540,
          height: 600,
          boxSizing: "border-box",
          padding: 40,
          borderRadius: 18,
          background: C.panelSoft,
          border: `1px solid ${pressed ? C.danger : C.panel}`,
          display: "flex",
          flexDirection: "column",
          gap: 30,
          opacity: panel,
          translate: `0px ${(1 - panel) * 20}px`,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
          your system
        </div>
        <div style={{ position: "relative", alignSelf: "center" }}>
          <div
            style={{
              width: 260,
              height: 110,
              borderRadius: 16,
              background: `${C.danger}22`,
              border: `3px solid ${C.danger}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 54,
              color: C.danger,
              translate: `0px ${dip * 6}px`,
            }}
          >
            STOP
          </div>
          <div style={{ position: "absolute", left: 170 + (1 - cursorT) * 160, top: 70 + (1 - cursorT) * 120, opacity: cursorT, translate: `0px ${dip * 6}px` }}>
            <Cursor size={54} />
          </div>
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.danger, textAlign: "center", opacity: pressed ? 1 : 0 }}>
          not responding
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {statusRows.map((s) => (
            <Reveal key={s.label} delay={s.at} y={10}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <Icon name="cross" size={34} color={C.danger} />
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{s.label}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Same model, two jobs. The code machine dumps an answer; the teaching
 * assistant asks the question that gets the student unstuck. "Used properly"
 * is the moment the light moves from one to the other.
 */
export const NotAntiAI: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swap = interpolate(frame, [r(173.1), r(173.8)], [0, 1], { ...clamp, easing: EASE });
  const card = (lit: number, color: string): React.CSSProperties => ({
    width: 640,
    height: 470,
    boxSizing: "border-box",
    padding: 40,
    borderRadius: 20,
    background: C.panelSoft,
    border: `2px solid ${lit > 0.5 ? color : C.panel}`,
    boxShadow: lit > 0.5 ? glow(color, lit) : "none",
    opacity: 0.35 + lit * 0.65,
    display: "flex",
    flexDirection: "column",
    gap: 22,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Kicker delay={r(171.8)}>Same AI, two jobs</Kicker>
      <Reveal delay={r(171.9)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <div style={card(1 - swap, GEN)}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="code" size={50} color={GEN} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Code machine</span>
            </div>
            {[0.8, 0.55, 0.9, 0.62, 0.74, 0.4, 0.86, 0.5].map((w, i) => (
              <div key={i} style={{ height: 14, width: `${w * 100}%`, marginLeft: (i % 3) * 26, borderRadius: 4, background: GEN, opacity: 0.6 }} />
            ))}
          </div>
          <div style={card(swap, C.neon)}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="chat" size={50} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Teaching assistant</span>
            </div>
            {["What does the error say?", "Which line runs first?"].map((q, i) => (
              <Reveal key={q} delay={r(174.3) + i * 18} y={12}>
                <div
                  style={{
                    alignSelf: "flex-start",
                    padding: "16px 24px",
                    borderRadius: "18px 18px 18px 4px",
                    background: `${C.neon}16`,
                    border: `1px solid ${C.neon}66`,
                    fontFamily: F.regular,
                    fontSize: 32,
                    color: C.white,
                  }}
                >
                  {q}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const BRICKS = ["PATH", "Makefile", "linker error", "npm ERR!", "chmod", "venv", "cmake", "SDK"];
const WALL_X = 860;
const PATH_Y = 700;
const BRICK_W = 170;
const BRICK_H = 70;

const Learner: React.FC<{ x: number; at: number; dropAt?: number }> = ({ x, at, dropAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 10);
  const drop = dropAt === undefined ? 0 : interpolate(frame, [dropAt, dropAt + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: PATH_Y,
        translate: `-50% calc(-50% + ${drop * 220}px)`,
        width: 40,
        height: 40,
        borderRadius: 20,
        background: drop > 0.05 ? C.danger : `${C.neon}88`,
        opacity: enter * (1 - drop),
      }}
    />
  );
};

/**
 * Stuck on the wrong wall. The learner walks into a wall made of toolchain,
 * not of the lesson; the quote puts the blame on the environment; then the
 * queue behind them starts falling off the path.
 */
export const StuckWall: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const walk = interpolate(frame, [r(177.4), r(179.4)], [0, 1], { ...clamp, easing: EASE });
  const stuck = frame > r(179.4);
  const jitter = stuck && frame < r(187.9) ? Math.sin(frame * 1.7) * 3 : 0;
  const x = 260 + walk * (WALL_X - 60 - 260) + jitter;
  const wall = useEnter(r(178.6), 14);
  const label = useEnter(r(180.4), 14);
  const ask = interpolate(frame, [r(186.2), r(186.6), r(188.4), r(188.8)], [0, 1, 1, 0], clamp);
  const goal = useEnter(r(177.6), 14);
  const quoteDim = interpolate(frame, [r(187.6), r(188.2)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 1 - quoteDim * 0.3 }}>
        <line x1={180} x2={1740} y1={PATH_Y} y2={PATH_Y} stroke={`${C.gray}55`} strokeWidth={4} strokeDasharray="2 14" strokeLinecap="round" />
      </svg>

      <div
        style={{
          position: "absolute",
          left: 1640,
          top: PATH_Y,
          translate: "-50% -100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          opacity: goal * (1 - quoteDim * 0.3),
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>the lesson</span>
        <Icon name="flag" size={70} color={C.neon} />
      </div>

      <div
        style={{
          position: "absolute",
          left: WALL_X,
          top: PATH_Y - BRICK_H * 2.5,
          width: BRICK_W * 2 + 8,
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          opacity: wall * (1 - quoteDim * 0.3),
          translate: `0px ${(1 - wall) * 20}px`,
        }}
      >
        {BRICKS.map((b, i) => {
          const named = interpolate(frame, [r(184.1) + i * 4, r(184.1) + i * 4 + 8], [0, 1], clamp);
          return (
            <div
              key={b}
              style={{
                width: BRICK_W,
                height: BRICK_H,
                boxSizing: "border-box",
                borderRadius: 8,
                border: `1px solid ${C.gray}88`,
                background: `repeating-linear-gradient(45deg, ${C.gray}26 0 6px, ${C.bgDeep}E6 6px 12px)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 22,
                color: C.white,
              }}
            >
              <span style={{ opacity: named }}>{b}</span>
            </div>
          );
        })}
        <div
          style={{
            width: "100%",
            marginTop: 14,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: C.gray,
            opacity: label,
          }}
        >
          accidental complexity
        </div>
      </div>

      <div style={{ opacity: 1 - quoteDim * 0.3 }}>
        <Learner x={x} at={r(177.3)} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Learner key={i} x={WALL_X - 120 - i * 70} at={r(189.7) + i * 3} dropAt={i % 2 === 0 ? r(190.9) + i * 4 : undefined} />
        ))}
        <div
          style={{
            position: "absolute",
            left: x,
            top: PATH_Y - 90,
            translate: "-50% -50%",
            width: 64,
            height: 64,
            borderRadius: 32,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}22`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 38,
            color: C.neon,
            opacity: ask,
          }}
        >
          ?
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "flex", justifyContent: "center" }}>
        <QuoteBlock delay={r(188.0)} source="Carson Gross" size={50} maxWidth={1500}>
          This isn't a problem with you, this is a problem with your environment.
        </QuoteBlock>
      </div>
    </AbsoluteFill>
  );
};

const STOPS: { x: number; label: string; sub: string; icon: IconName; at: number; color: string }[] = [
  { x: 300, label: "Berkeley", sub: "CS program", icon: "flag", at: 194.6, color: C.white },
  { x: 780, label: "Unix, alone", sub: "stuck", icon: "terminal", at: 196.0, color: C.danger },
  { x: 1220, label: "Dropped out", sub: "of the program", icon: "cross", at: 197.6, color: C.danger },
  { x: 1640, label: "CS professor", sub: "Montana State", icon: "users", at: 199.1, color: C.neon },
];
const ROUTE_Y = 520;

/**
 * The detour behind "he knows": a straight route that breaks at a terminal,
 * and the long way round that ends at the front of a classroom.
 */
export const Berkeley: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const seg = (a: number, b: number) => interpolate(frame, [r(a), r(b)], [0, 1], { ...clamp, easing: EASE });
  const s1 = seg(195.2, 196.0);
  const s2 = seg(196.8, 197.6);
  const detour = seg(198.3, 199.2);
  const detourLen = 900;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Kicker delay={r(193.1)}>His own detour</Kicker>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={STOPS[0].x} y1={ROUTE_Y} x2={STOPS[0].x + (STOPS[1].x - STOPS[0].x) * s1} y2={ROUTE_Y} stroke={C.gray} strokeWidth={5} />
        <line
          x1={STOPS[1].x}
          y1={ROUTE_Y}
          x2={STOPS[1].x + (STOPS[2].x - STOPS[1].x) * s2}
          y2={ROUTE_Y}
          stroke={C.danger}
          strokeWidth={5}
          strokeDasharray="14 12"
        />
        <path
          d={`M ${STOPS[2].x} ${ROUTE_Y + 70} C ${STOPS[2].x + 60} ${ROUTE_Y + 330}, ${STOPS[3].x - 120} ${ROUTE_Y + 330}, ${STOPS[3].x} ${ROUTE_Y + 70}`}
          fill="none"
          stroke={C.neon}
          strokeWidth={5}
          strokeDasharray={detourLen}
          strokeDashoffset={detourLen * (1 - detour)}
          style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }}
        />
      </svg>
      {STOPS.map((s) => (
        <Reveal key={s.label} delay={r(s.at)} y={16} style={{ position: "absolute", left: s.x, top: ROUTE_Y, translate: "-50% -50%" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                background: C.bgDeep,
                border: `3px solid ${s.color}`,
                boxShadow: glow(s.color, 0.6),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name={s.icon} size={58} color={s.color} />
            </div>
          </div>
          <div style={{ position: "absolute", left: "50%", top: -110, translate: "-50% 0px", textAlign: "center", whiteSpace: "nowrap" }}>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{s.label}</div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: s.color === C.white ? C.gray : s.color }}>{s.sub}</div>
          </div>
        </Reveal>
      ))}
    </AbsoluteFill>
  );
};

/** The file he hands out: a coding agent told to teach, not to produce. */
export const AgentsMd: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const handout = interpolate(frame, [r(205.4), r(206.4)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 90 }}>
      <GhostEditor
        delay={r(200.5)}
        file="AGENTS.md"
        width={1120}
        size={34}
        rows={8}
        cps={26}
        accent={C.neon}
        lines={[
          { text: "# AGENTS.md" },
          { text: "" },
          { text: "## Role", at: r(201.4) },
          { text: "You are a teaching assistant.", at: r(202.0) },
          { text: "", at: r(203.3) },
          { text: "## Not", at: r(203.6) },
          { text: "A code generator.", at: r(204.0) },
        ]}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        {[0, 1, 2].map((i) => {
          const t = interpolate(handout, [i * 0.2, i * 0.2 + 0.6], [0, 1], clamp);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, opacity: interpolate(t, [0, 0.3], [0.25, 1], clamp) }}>
              <div style={{ opacity: t, translate: `${(1 - t) * -60}px 0px` }}>
                <Icon name="file" size={44} color={C.neon} />
              </div>
              <Icon name="user" size={64} color={t > 0.9 ? C.neon : C.gray} />
            </div>
          );
        })}
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, opacity: handout }}>students</div>
      </div>
    </AbsoluteFill>
  );
};

/** The one subscribe beat, then the hand-off to the AND. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 90 }}>
      <SubscribeCard delay={r(208.1)} pressAt={r(211.2)} />
      <YesAndMark slotsAt={r(212.4)} yesAt={r(212.4)} andAt={r(212.4)} lockAt={r(212.4)} dimYesAt={r(212.4)} openAt={r(212.6)} size={70} />
    </AbsoluteFill>
  );
};
