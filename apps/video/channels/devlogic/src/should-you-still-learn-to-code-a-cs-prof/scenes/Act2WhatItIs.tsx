import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ComplexityShell } from "../../shared/ComplexityShell";
import { Icon, type IconName } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { RepeatRuns, type RunShape } from "../../shared/RepeatRuns";
import { Reveal } from "../../shared/Reveal";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GEN = C.qwen;

const Pillar: React.FC<{
  icon: IconName;
  title: string;
  sub: string;
  at: number;
  valueAt: number;
}> = ({ icon, title, sub, at, valueAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 16);
  const value = interpolate(frame, [valueAt, valueAt + 20], [0, 1], { ...clamp, easing: EASE });
  const future = interpolate(frame, [valueAt + 14, valueAt + 40], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 680,
        padding: "44px 48px",
        boxSizing: "border-box",
        borderRadius: 22,
        background: C.panelSoft,
        border: `1px solid ${C.neon}66`,
        boxShadow: glow(C.neon, 0.35),
        display: "flex",
        flexDirection: "column",
        gap: 18,
        opacity: enter,
        translate: `0px ${(1 - enter) * 30}px`,
      }}
    >
      <Icon name={icon} size={76} color={C.neon} />
      <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white, lineHeight: 1.1 }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>{sub}</div>
      <div style={{ height: 18 }} />
      {[
        { label: "today", t: value, dashed: false },
        { label: "future", t: future, dashed: true },
      ].map((b) => (
        <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 18, opacity: b.t > 0 ? 1 : 0 }}>
          <span style={{ width: 110, fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>{b.label}</span>
          <div
            style={{
              height: 22,
              width: 420 * b.t,
              borderRadius: 6,
              background: b.dashed ? "transparent" : `${C.teal}`,
              border: b.dashed ? `2px dashed ${C.neon}` : "none",
            }}
          />
          {b.dashed ? (
            <span style={{ fontFamily: F.bold, fontSize: 30, color: C.neon, opacity: b.t }}>≥</span>
          ) : null}
        </div>
      ))}
    </div>
  );
};

/**
 * Programming as an equation with two terms. The value strips under each term
 * carry "hard to imagine either being worth less": the future bar is drawn
 * no shorter than today's.
 */
export const TwoThings: SceneComponent = ({ start }) => {
  const r = rel(start);
  const verdict = useEnter(r(83.5), 16);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Reveal delay={r(69.5)} y={14}>
        <div style={{ fontFamily: F.mono, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>programming =</div>
      </Reveal>
      <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
        <Pillar icon="target" title="Solving problems" sub="with computers" at={r(72.47)} valueAt={r(78.6)} />
        <Reveal delay={r(74.4)} y={0}>
          <div style={{ fontFamily: F.display, fontSize: 90, color: C.teal }}>+</div>
        </Reveal>
        <Pillar icon="layers" title="Controlling complexity" sub="while you solve them" at={r(74.55)} valueAt={r(79.4)} />
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          opacity: verdict,
          translate: `0px ${(1 - verdict) * 18}px`,
        }}
      >
        <div
          style={{
            padding: "14px 30px",
            borderRadius: 14,
            background: C.neon,
            color: C.bgDeep,
            fontFamily: F.display,
            fontSize: 44,
            boxShadow: glow(C.neon, 1),
          }}
        >
          YES
        </div>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>a viable career</span>
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 20px",
            borderRadius: 999,
            border: `1px solid ${GEN}88`,
            background: `${GEN}14`,
            fontFamily: F.mono,
            fontSize: 24,
            color: GEN,
          }}
        >
          <Icon name="sparkle" size={26} color={GEN} />
          AI tools included
        </span>
      </div>
    </AbsoluteFill>
  );
};

const RUNGS = [
  { label: "Assembly", code: ["mov  ecx, 0", "loop: inc ecx", "cmp  ecx, 10", "jl   loop"], y: 810 },
  { label: "High-level language", code: ["for i in range(10):"], y: 560 },
  { label: "Plain English", code: ["“count from zero to nine”"], y: 310 },
];
const RAIL_L = 470;
const RAIL_R = 1450;

/**
 * The other side's ladder. Three rungs, a climber, and on "why learn to write
 * code?" the dashed bypass that skips the middle rung — the argument drawn as
 * the shortcut it proposes.
 */
export const Ladder: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const rails = useEnter(r(91.0), 16);
  const climbs = [r(93.9), r(95.7), r(97.5)];
  const level = climbs.reduce(
    (acc, t) => acc + interpolate(frame, [t, t + 14], [0, 1], { ...clamp, easing: EASE }),
    0,
  );
  const climberY = level <= 1 ? RUNGS[0].y : interpolate(level, [1, 2, 3], [RUNGS[0].y, RUNGS[1].y, RUNGS[2].y]);
  const climber = interpolate(frame, [climbs[0] - 6, climbs[0] + 6], [0, 1], clamp);
  const skip = interpolate(frame, [r(99.2), r(100.2)], [0, 1], { ...clamp, easing: EASE });
  const skipLen = 760;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Kicker delay={r(88.5)} accent={GEN}>
          The other side
        </Kicker>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: rails }}>
        {[RAIL_L - 26, RAIL_R + 26].map((x) => (
          <line key={x} x1={x} x2={x} y1={200} y2={930} stroke={`${C.gray}55`} strokeWidth={6} strokeLinecap="round" />
        ))}
        <path
          d={`M ${RAIL_L - 40} ${RUNGS[0].y} C ${RAIL_L - 300} ${RUNGS[0].y - 120}, ${RAIL_L - 300} ${RUNGS[2].y + 120}, ${RAIL_L - 40} ${RUNGS[2].y}`}
          fill="none"
          stroke={GEN}
          strokeWidth={4}
          strokeDasharray={`${skipLen * skip} ${skipLen}`}
          style={{ filter: `drop-shadow(0 0 8px ${GEN})` }}
        />
      </svg>
      {RUNGS.map((g, i) => {
        const top = i === 2;
        const lit = interpolate(level, [i + 0.4, i + 1], [0, 1], clamp);
        const dimmed = i === 1 ? skip : 0;
        return (
          <Reveal key={g.label} delay={r(91.2) + i * 4} y={16} style={{ position: "absolute", left: RAIL_L, top: g.y - 85 }}>
            <div
              style={{
                width: RAIL_R - RAIL_L,
                height: 170,
                boxSizing: "border-box",
                borderRadius: 16,
                padding: "0 44px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: top ? `${GEN}10` : C.panelSoft,
                border: top ? `2px dashed ${GEN}` : `1px solid ${lit > 0.5 ? C.neon : C.panel}`,
                boxShadow: lit > 0.5 ? glow(top ? GEN : C.neon, 0.5) : "none",
                opacity: 1 - dimmed * 0.7,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 40, color: top ? GEN : C.white }}>{g.label}</span>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                {g.code.map((c) => (
                  <span
                    key={c}
                    style={{
                      fontFamily: top ? F.bold : F.mono,
                      fontSize: g.code.length > 1 ? 26 : 38,
                      color: top ? C.white : C.gray,
                      whiteSpace: "pre",
                    }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: RAIL_L - 26,
          top: climberY,
          translate: "-50% -50%",
          width: 46,
          height: 46,
          borderRadius: 23,
          background: level > 2.5 ? GEN : C.neon,
          boxShadow: glow(level > 2.5 ? GEN : C.neon, 1.2),
          opacity: climber,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: RAIL_L - 330,
          top: (RUNGS[0].y + RUNGS[2].y) / 2,
          translate: "-50% -50%",
          fontFamily: F.bold,
          fontSize: 40,
          color: GEN,
          opacity: skip,
        }}
      >
        skip?
      </div>
    </AbsoluteFill>
  );
};

const ASM: RunShape = [
  [0, 0.5],
  [0, 0.42],
  [1, 0.55],
  [1, 0.35],
  [0, 0.48],
];
const VARIED: RunShape[] = [
  [
    [0, 0.7],
    [1, 0.5],
    [1, 0.8],
    [0, 0.3],
  ],
  [
    [0, 0.4],
    [0, 0.6],
    [1, 0.9],
    [2, 0.5],
    [2, 0.35],
    [0, 0.25],
  ],
  [
    [0, 0.9],
    [0, 0.55],
  ],
];

/**
 * Determinism as repetition. The same loop through a compiler three times
 * gives one silhouette three times; the same prompt through a model three
 * times gives three different ones.
 */
export const Deterministic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const note = useEnter(r(111.5), 14);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Reveal delay={r(101.9)} y={14}>
        <div style={{ fontFamily: F.mono, fontSize: 52, color: C.white }}>
          compiler <span style={{ color: C.danger, textShadow: textGlow(C.danger, 0.6) }}>≠</span> LLM
        </div>
      </Reveal>
      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <RepeatRuns
            delay={r(103.5)}
            input={<span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>for (int i = 0; i &lt; n; i++)</span>}
            inputLabel="source"
            engine="compiler"
            engineIcon="cpu"
            shapes={[ASM]}
            runAt={r(106.6)}
            runEvery={16}
            verdict="same every time"
            verdictAt={r(109.6)}
            width={820}
          />
          <div
            style={{
              marginTop: 18,
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              letterSpacing: 1,
              opacity: note,
            }}
          >
            mostly · same machine · before optimization
          </div>
        </div>
        <RepeatRuns
          delay={r(115.6)}
          input={<span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>“sort users by signup date”</span>}
          inputLabel="prompt"
          engine="LLM"
          engineIcon="sparkle"
          shapes={VARIED}
          varied
          runAt={r(116.8)}
          runEvery={14}
          verdict="different every run"
          verdictAt={r(119.4)}
          accent={GEN}
          width={820}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The second problem, as two builds of the same core. On the left the
 * high-level language sheds the machine's clutter until only the problem's own
 * complexity is left; on the right generated code grows clutter back around it.
 */
export const Accidental: SceneComponent = ({ start }) => {
  const r = rel(start);
  const legend = useEnter(r(126.5), 14);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", left: 120, top: 110 }}>
        <Kicker delay={r(121.3)}>Problem two</Kicker>
      </div>
      <div style={{ display: "flex", gap: 80, marginTop: 20 }}>
        <ComplexityShell
          delay={r(122.9)}
          title="High-level language"
          titleAccent={C.white}
          core="the problem"
          coreSub="essential"
          clutter={["registers", "jumps", "memory moves", "stack frames", "call conventions"]}
          mode="shed"
          at={r(125.0)}
          every={14}
          coreAt={r(131.53)}
          width={780}
          height={600}
        />
        <ComplexityShell
          delay={r(123.6)}
          title="Generated code"
          titleAccent={GEN}
          core="the problem"
          coreSub="essential"
          clutter={["wrong approach", "shortcut", "duplicate helper", "dead branch", "extra layer", "copy-paste"]}
          mode="grow"
          at={r(135.3)}
          every={13}
          width={780}
          height={600}
        />
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 110,
          display: "flex",
          gap: 50,
          fontFamily: F.mono,
          fontSize: 24,
          color: C.gray,
          opacity: legend,
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ width: 34, height: 22, borderRadius: 4, background: `${C.neon}55`, border: `2px solid ${C.neon}` }} />
          essential complexity
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span
            style={{
              width: 34,
              height: 22,
              borderRadius: 4,
              border: `1px solid ${C.gray}`,
              background: `repeating-linear-gradient(45deg, ${C.gray}55 0 4px, transparent 4px 8px)`,
            }}
          />
          accidental complexity
        </span>
      </div>
    </AbsoluteFill>
  );
};

const WALL_ROWS = 24;

/** Generated code too dense to judge, and the question that ends act 2. */
export const HowWouldYouTell: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const scrim = interpolate(frame, [r(143.3), r(143.9)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", inset: "90px 140px", display: "flex", flexDirection: "column", gap: 13 }}>
        {Array.from({ length: WALL_ROWS }).map((_, i) => {
          const at = r(141.0) + i;
          const o = interpolate(frame, [at, at + 6], [0, 1], clamp);
          const segs = 3 + (i % 4);
          return (
            <div key={i} style={{ display: "flex", gap: 12, marginLeft: ((i * 7) % 5) * 40, opacity: o * (0.55 - scrim * 0.3) }}>
              {Array.from({ length: segs }).map((__, j) => (
                <div
                  key={j}
                  style={{
                    height: 18,
                    width: 50 + Math.abs(Math.sin(i * 12.9898 + j * 78.233)) * 220,
                    borderRadius: 4,
                    background: (i + j) % 5 === 0 ? C.danger : GEN,
                    opacity: 0.35 + ((i + j) % 3) * 0.15,
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at center, ${C.bgDeep}F2 0%, ${C.bgDeep}CC 45%, transparent 80%)`,
          opacity: scrim,
        }}
      />
      <QuoteBlock delay={r(143.6)} source="Carson Gross" size={74} maxWidth={1500}>
        If you can't read the code, how can you tell?
      </QuoteBlock>
    </AbsoluteFill>
  );
};
