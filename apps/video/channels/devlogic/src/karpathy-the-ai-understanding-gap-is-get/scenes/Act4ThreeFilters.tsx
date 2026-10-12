import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Funnel } from "../../shared/Funnel";
import { GateSequence } from "../../shared/GateSequence";
import { Icon, type IconName } from "../../shared/Icons";
import { JaggedProfile, type ProfileColumn } from "../../shared/JaggedProfile";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex } from "../../shared/theme";
import { FUNNEL, LAYER_COLORS, layerBands } from "../components/layers";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The film's one subscribe beat, pressed on the word. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(224.4)} pressAt={r(227.8)} style={{ transform: "scale(1.35)" }} />
    </AbsoluteFill>
  );
};

/** A sieve: a mesh slab with a number, narrower the deeper it sits. */
const Sieve: React.FC<{ at: number; width: number; index: string; label?: string; labelAt?: number; color: string }> = ({
  at,
  width,
  index,
  label,
  labelAt = 0,
  color,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const l = interpolate(frame, [labelAt, labelAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: e, translate: `0px ${(1 - e) * 18}px` }}>
      <div style={{ width: 90, fontFamily: F.bold, fontSize: 50, color, textAlign: "right" }}>{index}</div>
      <div
        style={{
          width,
          height: 70,
          borderRadius: 14,
          border: `2px solid ${color}`,
          background: `repeating-linear-gradient(90deg, ${color}44 0 4px, transparent 4px 22px), repeating-linear-gradient(0deg, ${color}33 0 4px, transparent 4px 18px)`,
          boxShadow: glow(color, 0.4),
          transform: `scaleX(${0.6 + 0.4 * e})`,
        }}
      />
      {label ? (
        <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, opacity: l, whiteSpace: "nowrap" }}>{label}</div>
      ) : null}
    </div>
  );
};

const ROW = [0, 1, 2, 3, 4];

/**
 * Not a line between two camps: the line is drawn, then struck, and three
 * sieves of narrowing width take its place.
 */
export const WhyFunnel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(232.9), r(233.5)], [0, 1], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(235.8)} style={{ flexDirection: "column", gap: 40 }}>
        <Reveal delay={r(230.7)}>
          <div style={{ display: "flex", gap: 24 }}>
            {ROW.map((i) => (
              <PersonGlyph key={i} size={96} color={C.neon} />
            ))}
          </div>
        </Reveal>
        <div style={{ position: "relative", width: 1300, height: 40 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 18, height: 4, background: C.white, opacity: 1 - 0.6 * strike }} />
          <div
            style={{
              position: "absolute",
              left: 520,
              top: -60,
              width: 260,
              height: 160,
              opacity: strike,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="cross" size={150} color={C.danger} strokeWidth={2.4} />
          </div>
        </div>
        <Reveal delay={r(231.2)}>
          <div style={{ display: "flex", gap: 24 }}>
            {ROW.map((i) => (
              <PersonGlyph key={i} size={96} color={C.gray} fill={0.4} />
            ))}
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(235.8)} to={r(237.86) + 12} style={{ flexDirection: "column", gap: 44, alignItems: "flex-start", paddingLeft: 340 }}>
        <Sieve at={r(235.9)} width={1100} index="1" color={LAYER_COLORS[1]} />
        <Sieve at={r(236.2)} width={760} index="2" color={C.teal} />
        <Sieve at={r(236.5)} width={420} index="3" color={C.neon} />
      </Phase>
    </AbsoluteFill>
  );
};

const BACKLOG = ["migrate the monolith", "prove the lemma", "rebuild the compiler", "untangle the infra"];

/** How hard the system is being pushed, as a vertical gauge. */
const Load: React.FC<{ at: number; to: number; color: string }> = ({ at, to, color }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [at, at + 40], [0, to], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ position: "relative", width: 90, height: 380, borderRadius: 16, background: `${C.panel}cc`, border: `1.5px solid ${C.gray}44` }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: `${v * 100}%`,
            borderRadius: 16,
            background: `linear-gradient(0deg, ${C.teal}, ${color})`,
            boxShadow: v > 0.5 ? glow(color, v) : "none",
          }}
        />
      </div>
      <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>LOAD</span>
    </div>
  );
};

/**
 * Filter one. Impact against problem size as a curve, then the two inputs
 * side by side — a one-paragraph ask that barely moves the gauge, a backlog
 * of hard problems that fills it — then the split it produces.
 */
export const Ambition: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const struck = interpolate(frame, [r(253.9), r(254.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(244.48)} style={{ flexDirection: "column", gap: 34 }}>
        <Kicker delay={r(238.0)}>filter 1 · ambition</Kicker>
        <FunctionPlot
          curves={[{ color: C.neon, f: (x) => Math.pow(x, 2.3) }]}
          xRange={[0, 1]}
          yRange={[0, 1]}
          xLabel="size of the problem × how long it runs"
          yLabel="impact"
          width={1300}
          height={640}
          delay={r(239.7)}
          drawDuration={45}
        />
      </Phase>

      <Phase from={r(244.48)} to={r(253.86)} style={{ flexDirection: "row", gap: 140 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 40 }}>
          <Reveal delay={r(244.6)}>
            <div
              style={{
                width: 460,
                padding: "26px 30px",
                borderRadius: 18,
                border: `1.5px solid ${C.gray}88`,
                background: "rgba(26, 30, 35, 0.92)",
                fontFamily: F.mono,
                fontSize: 28,
                color: C.white,
              }}
            >
              <span style={{ color: C.gray }}>› </span>polish this paragraph
            </div>
          </Reveal>
          <Load at={r(245.2)} to={0.06} color={C.gray} />
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {BACKLOG.map((b, i) => (
              <Reveal key={b} delay={r(248.4) + i * 6}>
                <div
                  style={{
                    width: 500,
                    padding: "22px 28px",
                    borderRadius: 18,
                    border: `1.5px solid ${C.neon}`,
                    background: `${C.neon}12`,
                    boxShadow: glow(C.neon, 0.35),
                    fontFamily: F.mono,
                    fontSize: 27,
                    color: C.white,
                  }}
                >
                  <span style={{ color: C.neon }}>› </span>
                  {b}
                </div>
              </Reveal>
            ))}
          </div>
          <Load at={r(249.6)} to={0.96} color={C.neon} />
        </div>
      </Phase>

      <Phase from={r(253.86)} to={r(257.3) + 12} style={{ flexDirection: "column", gap: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {ROW.map((i) => (
            <PersonGlyph key={i} size={86} color={LAYER_COLORS[1]} fill={0.6} />
          ))}
          <span style={{ marginLeft: 30, fontFamily: F.bold, fontSize: 44, color: C.gray }}>casual</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div
            style={{
              width: 1100,
              height: 26,
              borderRadius: 13,
              border: `2px solid ${C.teal}`,
              background: `repeating-linear-gradient(90deg, ${C.teal}66 0 4px, transparent 4px 20px)`,
              transform: `scaleX(${0.4 + 0.6 * struck})`,
            }}
          />
          <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.teal, opacity: struck }}>AMBITION</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {ROW.slice(0, 2).map((i) => (
            <PersonGlyph key={i} size={86} color={C.teal} />
          ))}
          <span style={{ marginLeft: 30, fontFamily: F.bold, fontSize: 44, color: C.white }}>professional</span>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const FIELDS: ProfileColumn[] = [
  { label: "writing", value: 0.36 },
  { label: "law", value: 0.3 },
  { label: "medicine", value: 0.33 },
  { label: "design", value: 0.24 },
  { label: "math", value: 0.9, peak: true },
  { label: "code", value: 0.97, peak: true },
  { label: "sales", value: 0.2 },
  { label: "teaching", value: 0.27 },
];

/**
 * Filter two. Skill across fields as a skyline against the level an evenly
 * smart system would sit at — then the three properties the peaks share,
 * one chip per word.
 */
export const Jagged: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Kicker delay={r(257.4)}>filter 2 · jaggedness</Kicker>
      <JaggedProfile
        columns={FIELDS}
        width={1500}
        height={460}
        growAt={r(257.8)}
        growOver={24}
        even={0.5}
        evenLabel="evenly smart"
        evenAt={r(259.5)}
        peakAt={r(261.8)}
      />
      <div style={{ display: "flex", gap: 20 }}>
        <Chip delay={r(262.6)} size={30}>digital</Chip>
        <Chip delay={r(263.4)} size={30}>verifiable</Chip>
        <Chip delay={r(264.3)} size={30}>worth money</Chip>
      </div>
    </AbsoluteFill>
  );
};

const MIX: { label: string; w: number; c: string }[] = [
  { label: "code", w: 30, c: C.neon },
  { label: "math", w: 20, c: mixHex(C.neon, C.teal, 0.4) },
  { label: "finance", w: 16, c: C.teal },
  { label: "data", w: 13, c: mixHex(C.teal, C.gray, 0.4) },
  { label: "science", w: 10, c: mixHex(C.teal, C.gray, 0.6) },
  { label: "…", w: 11, c: mixHex(C.panel, C.gray, 0.4) },
];

/** A verdict that flips between two states only: pass or fail, nothing in between. */
const Checker: React.FC<{ at: number; icon: IconName; title: string; pass: string; fail: string }> = ({
  at,
  icon,
  title,
  pass,
  fail,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const ok = frame < at + 22 || Math.floor((frame - at - 22) / 22) % 2 === 1;
  const color = ok ? C.neon : C.danger;
  return (
    <div
      style={{
        width: 700,
        padding: "40px 46px",
        borderRadius: 28,
        background: "rgba(26, 30, 35, 0.92)",
        border: `2px solid ${color}`,
        boxShadow: glow(color, 0.6),
        opacity: e,
        translate: `0px ${(1 - e) * 24}px`,
        display: "flex",
        flexDirection: "column",
        gap: 34,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Icon name={icon} size={50} color={C.white} strokeWidth={1.7} />
        <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{title}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Icon name={ok ? "check" : "cross"} size={84} color={color} strokeWidth={2.4} />
        <span style={{ fontFamily: F.mono, fontSize: 44, letterSpacing: 2, color }}>{ok ? pass : fail}</span>
      </div>
    </div>
  );
};

/**
 * Why the peaks: the training loop with an automatic checker in it, fed a
 * mix of environments weighted by what they are worth — then the two binary
 * checks the narration names, and the skyline again with the peaks named as
 * the narrow end.
 */
export const Verifiable: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const mixE = interpolate(frame, [r(271.6), r(272.8)], [0, 1], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(275.5)} style={{ flexDirection: "column", gap: 90 }}>
        <FlowChain
          nodes={[
            { label: "model", sub: "tries" },
            { label: "checker", sub: "automatic" },
            { label: "reward", sub: "verifiable" },
            { label: "update", sub: "repeat" },
          ]}
          delay={r(268.0)}
          stagger={10}
          nodeWidth={300}
        />
        <div style={{ width: 1500, opacity: mixE }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, marginBottom: 18 }}>
            TRAINING MIX · CHOSEN BY REVENUE POTENTIAL
          </div>
          <div style={{ display: "flex", gap: 8, height: 92, transform: `scaleX(${mixE})`, transformOrigin: "left center" }}>
            {MIX.map((m) => (
              <div
                key={m.label}
                style={{
                  flex: m.w,
                  borderRadius: 12,
                  background: `${m.c}44`,
                  border: `2px solid ${m.c}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 28,
                  color: C.white,
                }}
              >
                {m.label}
              </div>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(275.5)} to={r(279.88)} style={{ flexDirection: "row", gap: 60 }}>
        <Checker at={r(275.6)} icon="terminal" title="code" pass="RUNS" fail="CRASHES" />
        <Checker at={r(277.8)} icon="file" title="proof" pass="HOLDS" fail="BREAKS" />
      </Phase>

      <Phase from={r(279.88)} to={r(285.54) + 12}>
        <JaggedProfile
          columns={FIELDS}
          width={1500}
          height={520}
          growAt={r(279.9)}
          growOver={6}
          peakAt={r(280.6)}
          peakLabel="narrow end"
          even={0.34}
          evenLabel="a flatter curve"
          evenAt={r(282.4)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const BETTER = ["AI", "AI+", "AI++", "AI+++"];
const DIFFERENT: { icon: IconName; label: string }[] = [
  { icon: "file", label: "a headline" },
  { icon: "chat", label: "a chatbot" },
  { icon: "code", label: "a coworker" },
  { icon: "users", label: "a swarm" },
];

/**
 * Filter three, the bluntest: a crowd walking through three doors and
 * piling up in front of the second. Then all three filters stacked on the
 * funnel — and the labels per layer are not better versions of one thing,
 * they are different things.
 */
export const Access: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swap = interpolate(frame, [r(299.1), r(299.6)], [0, 1], { ...clamp, easing: EASE });
  const bh = (FUNNEL.height - 12 * 3) / 4;
  const centre = (i: number) => i * (bh + 12) + bh / 2;
  const labelX = FUNNEL.gutter + FUNNEL.width + 40;
  const filters = [
    { label: "ambition", color: LAYER_COLORS[1] },
    { label: "jaggedness", color: C.teal },
    { label: "access", color: C.neon },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(294.72)} style={{ flexDirection: "column", gap: 30 }}>
        <Kicker delay={r(285.7)}>filter 3 · access</Kicker>
        <GateSequence
          gates={[
            { label: "free", icon: "unlock", pass: 1, accent: LAYER_COLORS[1], at: r(288.2) },
            { label: "paid", icon: "dollar", pass: 0.15, accent: C.teal, at: r(288.9) },
            { label: "internal", icon: "lock", pass: 0.1, accent: C.neon, at: r(289.6) },
          ]}
          crowd={90}
          flowAt={r(288.4)}
          every={2}
          travel={42}
          width={1640}
          height={520}
          delay={r(287.7)}
        />
      </Phase>

      <Phase from={r(294.72)} to={r(300.84) + 12}>
        <div style={{ position: "relative", width: FUNNEL.gutter + FUNNEL.width + FUNNEL.labelWidth, height: FUNNEL.height }}>
          <Funnel bands={layerBands()} {...FUNNEL} delay={r(294.8)} stagger={3} showLabels={false} />
          {filters.map((f, i) => (
            <div
              key={f.label}
              style={{
                position: "absolute",
                right: FUNNEL.width + FUNNEL.labelWidth + 40,
                top: (i + 1) * (bh + 12) - 6,
                transform: "translateY(-50%)",
              }}
            >
              <Chip delay={r(295.0) + i * 8} size={26} accent={f.color}>
                {`${i + 1} · ${f.label}`}
              </Chip>
            </div>
          ))}
          {BETTER.map((b, i) => {
            const at = r(296.4) + i * 5;
            const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={b}
                style={{
                  position: "absolute",
                  left: labelX,
                  top: centre(i),
                  transform: "translateY(-50%)",
                  opacity: e * (1 - 0.75 * swap),
                  fontFamily: F.bold,
                  fontSize: 44,
                  color: C.gray,
                  textDecoration: swap > 0 ? "line-through" : "none",
                  textDecorationColor: C.danger,
                }}
              >
                {b}
              </div>
            );
          })}
          {DIFFERENT.map((d, i) => {
            const at = r(299.1) + i * 4;
            const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={d.label}
                style={{
                  position: "absolute",
                  left: labelX + 200,
                  top: centre(i),
                  transform: `translateY(calc(-50% + ${(1 - e) * 12}px))`,
                  opacity: e,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <Icon name={d.icon} size={40} color={LAYER_COLORS[i]} strokeWidth={1.8} />
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, whiteSpace: "nowrap" }}>{d.label}</span>
              </div>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
