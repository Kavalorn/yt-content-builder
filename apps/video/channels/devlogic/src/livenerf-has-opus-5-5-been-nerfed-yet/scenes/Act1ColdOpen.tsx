import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { DailyRuns } from "../../shared/DailyRuns";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { DailyTrace, noisy } from "../components/DailyTrace";
import { FrozenCard } from "../components/FrozenCard";
import { ModelTag, OPUS5, OPUS55, RES } from "../components/ModelTag";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ── 0:00 · two and a half days after launch, 78 questions ───────── */

const COLS = 13;
const ROWS = 6;

export const ColdOpen: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const railE = interpolate(frame, [r(0.9), r(2.3)], [0, 1], { ...clamp, easing: EASE });
  const flowE = interpolate(frame, [r(4.6), r(5.2)], [0, 1], clamp);
  const tilesAt = r(6.2);

  // Rail from the model (launch) to the question block (first run).
  const railL = 470;
  const railR = 1390;

  return (
    <AbsoluteFill>
      {/* launch → first run */}
      <div style={{ position: "absolute", left: railL, top: 190, width: railR - railL, height: 4 }}>
        <div
          style={{
            height: 4,
            background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
            borderRadius: 2,
            scale: `${railE} 1`,
            transformOrigin: "left center",
            boxShadow: glow(C.neon, 0.5),
          }}
        />
        {[0, 1].map((side) => {
          const on = side === 0 ? railE > 0 : railE > 0.98;
          return (
            <div
              key={side}
              style={{
                position: "absolute",
                left: side === 0 ? -12 : railR - railL - 12,
                top: -10,
                width: 24,
                height: 24,
                borderRadius: 12,
                background: on ? C.neon : C.panel,
                boxShadow: on ? glow(C.neon, 1) : "none",
                opacity: interpolate(frame, [r(0.7), r(1.1)], [0, 1], clamp),
              }}
            />
          );
        })}
        <div
          style={{
            position: "absolute",
            left: -12,
            top: 30,
            translate: "-30% 0px",
            fontFamily: F.mono,
            fontSize: 24,
            color: C.gray,
            letterSpacing: 3,
            opacity: interpolate(frame, [r(0.8), r(1.3)], [0, 1], clamp),
          }}
        >
          LAUNCH
        </div>
        <div
          style={{
            position: "absolute",
            left: railR - railL,
            top: 30,
            translate: "-50% 0px",
            fontFamily: F.mono,
            fontSize: 24,
            color: C.neon,
            letterSpacing: 3,
            opacity: interpolate(frame, [r(2.2), r(2.6)], [0, 1], clamp),
          }}
        >
          RUN 1
        </div>
        <div
          style={{
            position: "absolute",
            left: (railR - railL) / 2,
            top: -84,
            translate: "-50% 0px",
            fontFamily: F.display,
            fontSize: 64,
            color: C.white,
            whiteSpace: "nowrap",
            textShadow: textGlow(C.neon, 0.6),
            opacity: interpolate(frame, [r(0.76), r(1.1)], [0, 1], clamp),
          }}
        >
          +<CountUp to={2.5} decimals={1} delay={r(0.76)} duration={42} />
          <span style={{ fontSize: 40, color: C.gray, marginLeft: 14 }}>days</span>
        </div>
      </div>

      {/* the model */}
      <div style={{ position: "absolute", left: 150, top: 440 }}>
        <ModelTag name="Opus 5.5" sub="Anthropic" size={92} delay={r(2.4)} color={OPUS55} />
      </div>

      {/* the script, asking */}
      <div
        style={{
          position: "absolute",
          left: 860,
          top: 524,
          width: 120,
          height: 4,
          background: `repeating-linear-gradient(90deg, ${C.neon} 0 10px, transparent 10px 20px)`,
          backgroundPositionX: -frame * 2,
          opacity: flowE,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 920,
          top: 440,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 18px",
          borderRadius: 12,
          border: `2px solid ${C.teal}`,
          background: C.bgDeep,
          fontFamily: F.mono,
          fontSize: 24,
          color: C.white,
          opacity: flowE,
          translate: `-50% ${interpolate(flowE, [0, 1], [10, 0])}px`,
        }}
      >
        <Icon name="repeat" size={26} color={C.neon} />
        script
      </div>

      {/* 78 questions */}
      <div
        style={{
          position: "absolute",
          left: 1010,
          top: 350,
          display: "grid",
          gridTemplateColumns: `repeat(${COLS}, 52px)`,
          gap: 8,
        }}
      >
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const at = tilesAt + (i % COLS) * 1.2 + Math.floor(i / COLS) * 3;
          const e = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE });
          const ping = interpolate((frame - at - 30 - (i % 7) * 11) % 90, [0, 12, 30], [0, 1, 0], clamp);
          return (
            <div
              key={i}
              style={{
                width: 52,
                height: 52,
                borderRadius: 10,
                border: `2px solid ${e > 0.5 ? C.neon : `${C.teal}55`}`,
                background: e > 0.5 ? `${C.neon}${ping > 0.3 ? "55" : "22"}` : `${C.panel}88`,
                opacity: interpolate(frame, [r(5.4), r(5.9)], [0, 1], clamp),
                scale: `${interpolate(e, [0, 1], [0.8, 1])}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 20,
                color: e > 0.5 ? C.white : "transparent",
              }}
            >
              ?
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: 1010,
          top: 740,
          display: "flex",
          alignItems: "baseline",
          gap: 18,
          opacity: interpolate(frame, [tilesAt, tilesAt + 10], [0, 1], clamp),
        }}
      >
        <span style={{ fontFamily: F.display, fontSize: 120, color: C.neon, textShadow: textGlow(C.neon, 1) }}>
          <CountUp to={78} delay={tilesAt} duration={36} />
        </span>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>hard questions</span>
      </div>
    </AbsoluteFill>
  );
};

/* ── 0:08 · every day for thirty days, everything held still ─────── */

export const EveryDay: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 150, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <Kicker delay={r(8.7)}>1 run · 30 days</Kicker>
        <DailyRuns
          days={30}
          filled={30}
          fillFrom={r(9.0)}
          fillTo={r(10.9)}
          startLabel="day 1"
          endLabel="day 30"
          width={1620}
          cellHeight={80}
          delay={r(8.6)}
        />
      </div>
      <div style={{ position: "absolute", top: 520, display: "flex", gap: 56 }}>
        <FrozenCard icon="file" title="Prompt" sub="identical text" delay={r(11.1)} />
        <FrozenCard
          glyph={<Logo name="claude" dir={RES} size={86} delay={r(12.2)} />}
          title="Claude Code"
          sub="pinned version"
          delay={r(12.2)}
        />
        <FrozenCard icon="check" title="Grader" sub="same code" delay={r(14.2)} />
        <FrozenCard icon="database" title="Raw answers" sub="kept forever" delay={r(15.3)} />
      </div>
    </AbsoluteFill>
  );
};

/* ── 0:17 · the project, and the one fight ───────────────────────── */

export const LiveNerf: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = interpolate(frame, [r(17.3), r(17.9)], [0, 1], { ...clamp, easing: EASE });
  const q = interpolate(frame, [r(21.4), r(22.0)], [0, 1], { ...clamp, easing: EASE });
  const draw = interpolate(frame, [r(21.6), r(23.2)], [0, 1], { ...clamp, easing: EASE });
  const blink = Math.floor(frame / 18) % 2 === 0 ? 1 : 0.35;

  const W = 1200;
  const H = 260;
  const forkX = 420;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 190,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Kicker delay={r(17.2)}>the project</Kicker>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 34,
            opacity: e,
            translate: `0px ${interpolate(e, [0, 1], [30, 0])}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "12px 22px",
              borderRadius: 14,
              border: `3px solid ${C.danger}`,
              fontFamily: F.bold,
              fontSize: 40,
              color: C.danger,
              letterSpacing: 4,
            }}
          >
            <div style={{ width: 22, height: 22, borderRadius: 11, background: C.danger, opacity: blink }} />
            LIVE
          </div>
          <div style={{ fontFamily: F.display, fontSize: 190, color: C.white, lineHeight: 1 }}>
            Live<span style={{ color: C.neon, textShadow: textGlow(C.neon, 1.2) }}>Nerf</span>
          </div>
        </div>
      </div>

      {/* does it get quietly worse after launch? */}
      <div style={{ position: "absolute", left: (1920 - W) / 2, top: 600, width: W, height: H, opacity: q }}>
        <svg width={W} height={H} style={{ overflow: "visible" }}>
          <defs>
            <clipPath id="ln-fork-reveal">
              <rect x={0} y={-40} width={forkX + (W - forkX) * draw} height={H + 80} />
            </clipPath>
          </defs>
          <line x1={0} x2={W} y1={H} y2={H} stroke={`${C.gray}55`} strokeWidth={2} />
          <line x1={0} x2={forkX} y1={60} y2={60} stroke={C.neon} strokeWidth={6} strokeLinecap="round" />
          <circle cx={0} cy={60} r={12} fill={C.neon} />
          <g clipPath="url(#ln-fork-reveal)">
            <line x1={forkX} x2={W} y1={60} y2={60} stroke={`${C.neon}88`} strokeWidth={5} strokeDasharray="14 12" />
            <path
              d={`M ${forkX} 60 C ${forkX + 300} 60, ${W - 350} ${H - 40}, ${W} ${H - 40}`}
              fill="none"
              stroke={C.danger}
              strokeWidth={5}
              strokeDasharray="14 12"
            />
          </g>
        </svg>
        <div style={{ position: "absolute", left: -10, top: H + 16, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
          launch
        </div>
        <div
          style={{
            position: "absolute",
            right: 0,
            top: H + 16,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
          }}
        >
          weeks later
        </div>
        <div
          style={{
            position: "absolute",
            left: W + 30,
            top: H - 110,
            fontFamily: F.display,
            fontSize: 130,
            color: C.danger,
            opacity: draw,
            textShadow: textGlow(C.danger, 0.8),
          }}
        >
          ?
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 0:24 · the threads and the usual suspects ───────────────────── */

const THREADS = [
  { votes: "2.1k", title: "Opus 5.5 feels lazier this week", time: "3h", comments: 640 },
  { votes: "846", title: "Anyone else getting shorter answers?", time: "5h", comments: 312 },
  { votes: "1.4k", title: "They quantized it. Change my mind.", time: "9h", comments: 457 },
];

const ThreadCard: React.FC<{
  votes: string;
  title: string;
  time: string;
  comments: number;
  delay: number;
  offset: number;
}> = ({ votes, title, time, comments, delay, offset }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 860,
        marginLeft: offset,
        display: "flex",
        gap: 26,
        padding: "24px 28px",
        borderRadius: 18,
        background: `${C.panel}ee`,
        border: `1px solid ${C.gray}33`,
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [30, 0])}px`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 70 }}>
        <div style={{ fontSize: 28, color: C.danger }}>▲</div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.white, fontWeight: 700 }}>{votes}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 30, height: 30, borderRadius: 15, background: `${C.gray}55` }} />
          <div style={{ width: 150, height: 14, borderRadius: 7, background: `${C.gray}44` }} />
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>· {time}</div>
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, lineHeight: 1.15 }}>{title}</div>
        <div style={{ display: "flex", gap: 18, fontFamily: F.mono, fontSize: 20, color: C.gray }}>
          <Icon name="chat" size={22} color={C.gray} />
          <span>{comments} comments</span>
        </div>
      </div>
    </div>
  );
};

const SUSPECTS: { icon: IconName; text: string; at: number }[] = [
  { icon: "layers", text: "Quantization", at: 28.9 },
  { icon: "box", text: "Cheaper model, same name", at: 29.9 },
  { icon: "clock", text: "Less thinking effort", at: 31.6 },
  { icon: "branch", text: "Sneaky routing", at: 32.8 },
];

export const Threads: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 190, display: "flex", flexDirection: "column", gap: 26 }}>
        {THREADS.map((t, i) => (
          <ThreadCard key={i} {...t} delay={r(24.2 + i * 0.5)} offset={i * 40} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 1150, top: 250, display: "flex", flexDirection: "column", gap: 34 }}>
        <Kicker delay={r(28.1)} accent={C.danger}>
          the usual suspects
        </Kicker>
        <BulletList
          items={SUSPECTS.map((s) => ({ text: s.text, icon: <Icon name={s.icon} size={34} color={C.danger} /> }))}
          delays={SUSPECTS.map((s) => r(s.at))}
          accent={C.danger}
          size={38}
          gap={34}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ── 0:34 · noise, and vibes against vibes ───────────────────────── */

const NOISE = noisy(30, 0.58, 0.14, "ln-noise");

const VibeBubble: React.FC<{ word: string; sub: string; delay: number; flip?: boolean }> = ({
  word,
  sub,
  delay,
  flip,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 520,
        padding: "34px 40px",
        borderRadius: flip ? "34px 34px 6px 34px" : "34px 34px 34px 6px",
        background: `${C.panel}ee`,
        border: `2px solid ${C.gray}55`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [24, 0])}px`,
      }}
    >
      <div style={{ fontFamily: F.display, fontSize: 96, color: C.gray, letterSpacing: 4 }}>{word}</div>
      <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{sub}</div>
    </div>
  );
};

export const Noise: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(38.08);
  const box = interpolate(frame, [r(38.3), r(38.9)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <div style={{ position: "absolute", left: 200, top: 290 }}>
          <DailyTrace
            values={NOISE}
            width={1340}
            height={440}
            color={C.gray}
            drawAt={r(34.4)}
            drawDuration={26}
            label="daily score"
            labelColor={C.gray}
            lines={[
              { value: 0.58, color: C.neon, at: r(35.0), label: "no change" },
              { value: 0.74, valueTo: 0.46, from: 3, to: 11, color: C.danger, dashed: true, at: r(36.3) },
              { value: 0.46, valueTo: 0.72, from: 17, to: 24, color: C.danger, dashed: true, at: r(36.9) },
            ]}
          />
        </div>
      </Phase>

      <Phase from={split} to={r(43.78) + 10}>
        <div
          style={{
            position: "absolute",
            top: 170,
            width: "100%",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 760,
              height: 170,
              borderRadius: 20,
              border: `3px dashed ${C.gray}88`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 24,
              opacity: box,
              translate: `0px ${interpolate(box, [0, 1], [20, 0])}px`,
            }}
          >
            <Icon name="cross" size={54} color={C.danger} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Launch-week baseline</div>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>no clean record</div>
            </div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: 480,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 70,
          }}
        >
          <VibeBubble word="VIBES" sub="“it got worse”" delay={r(41.2)} />
          <div
            style={{
              fontFamily: F.display,
              fontSize: 64,
              color: C.danger,
              opacity: interpolate(frame, [r(41.9), r(42.2)], [0, 1], clamp),
            }}
          >
            vs
          </div>
          <VibeBubble word="VIBES" sub="“it's the same”" delay={r(42.3)} flip />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── 0:43 · has it been nerfed? nobody knows — yet ───────────────── */

const Witness: React.FC<{ icon: IconName; label: string; delay: number; accent?: string }> = ({
  icon,
  label,
  delay,
  accent = C.gray,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "20px 30px",
        borderRadius: 16,
        background: `${C.panel}cc`,
        border: `2px solid ${accent}55`,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [20, 0])}px`,
      }}
    >
      <Icon name={icon} size={40} color={accent} />
      <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{label}</div>
      <div
        style={{
          marginLeft: 8,
          width: 46,
          height: 46,
          borderRadius: 23,
          border: `2px solid ${C.gray}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.display,
          fontSize: 28,
          color: C.gray,
        }}
      >
        ?
      </div>
    </div>
  );
};

export const NobodyKnows: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(53.94);
  const panel = interpolate(frame, [r(44.3), r(44.9)], [0, 1], { ...clamp, easing: EASE });
  const stamp = interpolate(frame, [r(47.1), r(47.5)], [0, 1], { ...clamp, easing: EASE });
  const yet = interpolate(frame, [r(52.95), r(53.3)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <div
          style={{
            position: "absolute",
            top: 150,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
          }}
        >
          <ModelTag name="Opus 5.5" size={72} delay={r(44.0)} color={OPUS55} />
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "30px 44px",
              borderRadius: 24,
              background: `${C.bgDeep}ee`,
              border: `2px solid ${C.teal}`,
              opacity: panel,
              translate: `0px ${interpolate(panel, [0, 1], [20, 0])}px`,
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 70, color: C.white, marginRight: 20 }}>Nerfed?</div>
            {["YES", "NO"].map((w) => (
              <div
                key={w}
                style={{
                  width: 200,
                  padding: "18px 0",
                  textAlign: "center",
                  borderRadius: 14,
                  border: `2px solid ${C.gray}44`,
                  fontFamily: F.bold,
                  fontSize: 44,
                  color: `${C.gray}66`,
                }}
              >
                {w}
              </div>
            ))}
            <div
              style={{
                position: "absolute",
                right: -40,
                top: -34,
                rotate: "-7deg",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "10px 24px",
                borderRadius: 10,
                border: `4px solid ${C.white}`,
                background: C.bgDeep,
                fontFamily: F.display,
                fontSize: 48,
                color: C.white,
                letterSpacing: 3,
                opacity: stamp,
                scale: `${interpolate(stamp, [0, 1], [1.4, 1])}`,
              }}
            >
              UNKNOWN
              <span
                style={{
                  color: C.neon,
                  textShadow: textGlow(C.neon, 1),
                  opacity: yet,
                  fontSize: 44,
                }}
              >
                · YET
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 34, marginTop: 30 }}>
            <Witness icon="chat" label="Angry threads" delay={r(49.4)} accent={C.danger} />
            <Witness icon="shield" label="Defenders" delay={r(50.5)} />
            <Witness icon="chart" label="This benchmark" delay={r(51.6)} accent={C.neon} />
          </div>
        </div>
      </Phase>

      <Phase from={split} to={r(57.48) + 10}>
        <div style={{ position: "absolute", top: 260, width: "100%", display: "flex", justifyContent: "center" }}>
          <DailyRuns
            days={30}
            startLabel="Sep 24"
            endLabel="Oct 23"
            width={1600}
            cellHeight={84}
            delay={split}
            stagger={0.6}
            pins={[{ day: 32, label: "Earliest verdict", sub: "≈ Oct 24", color: C.neon, at: r(55.3) }]}
            phases={[{ from: 1, to: 30, label: "30 daily runs", color: C.teal, at: split + 12 }]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── 0:57 · what setup turned up instead ─────────────────────────── */

const Bar: React.FC<{ label: string; from: number; to: number; at: number; readout: string; color: string }> = ({
  label,
  from,
  to,
  at,
  readout,
  color,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 30], [0, 1], { ...clamp, easing: EASE });
  const v = from + (to - from) * e;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <div style={{ width: 230, fontFamily: F.bold, fontSize: 30, color: C.white }}>{label}</div>
      <div style={{ position: "relative", width: 560, height: 34, borderRadius: 8, background: `${C.panel}` }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: 34,
            width: `${v}%`,
            borderRadius: 8,
            background: color,
            boxShadow: glow(color, 0.5),
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${to}%`,
            top: 0,
            height: 34,
            width: `${from - to}%`,
            borderRadius: 8,
            border: `2px dashed ${color}88`,
            opacity: e,
          }}
        />
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 32, fontWeight: 700, color, opacity: e, width: 150 }}>{readout}</div>
    </div>
  );
};

export const Teaser: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const win = interpolate(frame, [r(57.6), r(58.2)], [0, 1], { ...clamp, easing: EASE });
  const one = interpolate(frame, [r(61.7), r(62.2)], [0, 1], { ...clamp, easing: EASE });
  const two = interpolate(frame, [r(67.9), r(68.4)], [0, 1], { ...clamp, easing: EASE });
  const verdict = interpolate(frame, [r(71.5), r(71.9)], [0, 1], { ...clamp, easing: EASE });

  const rowStyle = (e: number): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: 50,
    padding: "34px 44px",
    borderRadius: 20,
    background: `${C.panel}aa`,
    border: `2px solid ${C.teal}66`,
    opacity: e,
    translate: `0px ${interpolate(e, [0, 1], [24, 0])}px`,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          width: 1560,
          borderRadius: 26,
          background: `${C.bgDeep}f0`,
          border: `2px solid ${C.teal}`,
          boxShadow: glow(C.teal, 0.6),
          opacity: win,
          translate: `0px ${interpolate(win, [0, 1], [30, 0])}px`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "20px 30px",
            borderBottom: `1px solid ${C.teal}66`,
            background: `${C.panel}88`,
          }}
        >
          {[C.danger, C.qwen, C.neon].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c, opacity: 0.8 }} />
          ))}
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginLeft: 14 }}>
            livenerf / setup-notes
          </div>
        </div>
        <div style={{ padding: 44, display: "flex", flexDirection: "column", gap: 34 }}>
          <div style={rowStyle(one)}>
            <div style={{ width: 340 }}>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>#1</div>
              <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>Planted nerf</div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>deliberately lazier</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <Bar label="Answer length" from={100} to={38} at={r(64.2)} readout="−62%" color={C.neon} />
              <Bar label="Score" from={62} to={54} at={r(66.2)} readout="−8 pts" color={C.gray} />
            </div>
          </div>
          <div style={rowStyle(two)}>
            <div style={{ width: 340 }}>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>#2</div>
              <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>Swap test</div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>older model</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
              <ModelTag name="Opus 5.5" size={48} stack delay={r(69.0)} color={OPUS55} />
              <div
                style={{
                  fontFamily: F.display,
                  fontSize: 90,
                  color: C.white,
                  opacity: interpolate(frame, [r(70.6), r(71.0)], [0, 1], clamp),
                }}
              >
                ≈
              </div>
              <ModelTag name="Opus 5" size={48} stack delay={r(71.0)} color={OPUS5} />
              <div
                style={{
                  marginLeft: 20,
                  padding: "12px 24px",
                  borderRadius: 12,
                  border: `2px solid ${C.danger}`,
                  background: `${C.danger}18`,
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.danger,
                  opacity: verdict,
                  scale: `${interpolate(verdict, [0, 1], [1.2, 1])}`,
                }}
              >
                can't tell apart
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
