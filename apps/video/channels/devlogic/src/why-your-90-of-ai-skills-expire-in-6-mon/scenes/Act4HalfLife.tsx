import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { Icon } from "../../shared/Icons";
import { LindyMirror } from "../../shared/LindyMirror";
import { Reveal } from "../../shared/Reveal";
import { RunInPlace } from "../../shared/RunInPlace";
import { Phase } from "../../shared/Scene";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BUCKETS, Buckets } from "../components/Buckets";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Stagnation on one pan, burnout on the other; the beam levels on the
 * question. */
export const Balance: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BalanceScale
        delay={r(224.3)}
        from={-0.55}
        tilt={0}
        tiltAt={r(230.4)}
        left={{ label: "Ignore everything", icon: "eye", accent: C.gray, weights: ["Stagnation"], at: r(225.6) }}
        right={{ label: "Chase everything", icon: "bolt", accent: C.danger, weights: ["Burnout"], at: r(228.4) }}
        verdict="Balance"
        verdictAt={r(231.0)}
        width={1400}
        height={680}
      />
    </AbsoluteFill>
  );
};

/** A half-life curve, drawn small, next to its name. */
const HalfLifeMark: React.FC<{ t: number }> = ({ t }) => {
  const d = Array.from({ length: 40 }, (_, i) => {
    const x = i / 39;
    return `${i === 0 ? "M" : "L"} ${6 + x * 108} ${8 + (1 - Math.pow(0.5, x * 4)) * 50}`;
  }).join(" ");
  return (
    <svg width={120} height={66}>
      <path d={d} fill="none" stroke={C.teal} strokeWidth={4} pathLength={1} strokeDasharray={`${t} 1`} strokeLinecap="round" />
    </svg>
  );
};

/**
 * The two ideas named, then the Lindy effect drawn as its rule: every row's
 * future the same length as its past.
 */
export const Lindy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const curve = interpolate(frame, [r(234.2), r(235.4)], [0, 1], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", gap: 40 }}>
        <Reveal delay={r(234.0)}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "16px 30px", borderRadius: 18, border: `2px solid ${C.teal}`, background: C.bgDeep }}>
            <HalfLifeMark t={curve} />
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Knowledge half-life</span>
          </div>
        </Reveal>
        <Reveal delay={r(235.8)}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "16px 30px", borderRadius: 18, border: `2px solid ${C.neon}`, background: `${C.neon}10`, boxShadow: glow(C.neon, 0.6), height: "100%" }}>
            <Icon name="clock" size={50} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Lindy effect</span>
          </div>
        </Reveal>
      </div>
      <LindyMirror
        delay={r(237.6)}
        stagger={12}
        futureAt={r(243.4)}
        width={1640}
        items={[
          { label: "Last month's AI wrapper", age: 0.08, pastLabel: "1 month", futureLabel: "~1 more month", accent: C.danger, at: r(238.6) },
          { label: "React", sub: "2013", age: 13, pastLabel: "since 2013", futureLabel: "~13 more years", at: r(239.4) },
          { label: "Python", sub: "1991", age: 35, pastLabel: "since 1991", futureLabel: "~35 more", at: r(240.2) },
          { label: "SQL", sub: "1974", age: 52, pastLabel: "since 1974", futureLabel: "~50 more", at: r(241.0) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The three buckets arrive with their lids on; only the first comes off. */
export const ThreeBuckets: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Buckets
        revealAt={r(249.9)}
        stagger={9}
        active={0}
        buckets={BUCKETS.map((b, i) => (i === 0 ? { ...b, openAt: r(252.6) } : b))}
        style={{ marginTop: 40 }}
      />
    </AbsoluteFill>
  );
};

const BX = 180;
const BY = 250;
const BW = 520;
const MOUTH = { x: BX + BW / 2, y: BY + 70 };
const ITEM = { left: 980, top: 330, width: 760 };

/** An item that sits on the right until `dropAt`, then arcs into the bucket. */
const Ephemera: React.FC<{ at: number; dropAt: number; children: React.ReactNode }> = ({ at, dropAt, children }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [dropAt, dropAt + 20], [0, 1], { ...clamp, easing: EASE_IO });
  const dx = MOUTH.x - (ITEM.left + ITEM.width / 2);
  const dy = MOUTH.y - ITEM.top;
  return (
    <Reveal delay={at} style={{ position: "absolute", left: ITEM.left, top: ITEM.top, width: ITEM.width }}>
      <div
        style={{
          translate: `${dx * t}px ${dy * t - 160 * Math.sin(Math.PI * t)}px`,
          opacity: 1 - interpolate(t, [0.7, 1], [0, 1], clamp),
          display: "flex",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </Reveal>
  );
};

const VERSIONS = ["v1", "v2", "v3", "v4", "v5"];

/**
 * Bucket one, labelled skippable, and the three kinds of ephemera the
 * narration lists, each dropped into it once named.
 */
export const SafeToIgnore: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ver = VERSIONS[Math.min(VERSIONS.length - 1, Math.max(0, Math.floor((frame - r(268.0)) / 12)))];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: BX, top: BY }}>
        <Buckets buckets={[BUCKETS[0]]} opened={[0]} active={0} bucketWidth={BW} />
      </div>
      <Reveal delay={r(256.6)} style={{ position: "absolute", left: BX, width: BW, top: BY - 90, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 24px", borderRadius: 12, border: `2px solid ${C.gray}`, fontFamily: F.mono, fontSize: 28, letterSpacing: 4, color: C.white }}>
          <Icon name="cross" size={30} color={C.gray} /> IGNORE
        </div>
      </Reveal>

      <Ephemera at={r(259.0)} dropAt={r(263.6)}>
        <div style={{ width: 660, padding: 34, borderRadius: 22, background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`, border: `2px solid ${C.danger}88` }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.danger }}>BREAKING</div>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 14 }}>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, lineHeight: 1.1 }}>
              Model X beats
              <br />
              Model Y
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 110, color: C.qwen, lineHeight: 1 }}>+2%</div>
          </div>
          <div style={{ marginTop: 12, fontFamily: F.mono, fontSize: 22, color: C.gray }}>synthetic benchmark</div>
        </div>
      </Ephemera>

      <Ephemera at={r(265.2)} dropAt={r(267.5)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 96px)", gap: 14 }}>
            {Array.from({ length: 18 }, (_, i) => (
              <Reveal key={i} delay={r(265.2) + i * 1.5} y={10}>
                <div style={{ height: 96, borderRadius: 16, background: C.panel, border: `1px solid ${C.gray}44`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 54, height: 30, borderRadius: 15, background: C.teal, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon name="sparkle" size={20} color={C.bgDeep} strokeWidth={2.2} />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>one-button wrappers × hundreds</div>
        </div>
      </Ephemera>

      <Ephemera at={r(267.8)} dropAt={r(270.6)}>
        <div style={{ width: 560, padding: 34, borderRadius: 22, background: C.bgDeep, border: `2px solid ${C.teal}88`, fontFamily: F.mono }}>
          <div style={{ fontSize: 24, color: C.gray }}>trendy-lib</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20, marginTop: 10 }}>
            <span style={{ fontFamily: F.bold, fontSize: 96, color: C.white, lineHeight: 1 }}>{ver}</span>
            <span style={{ fontSize: 24, color: C.danger }}>core rewritten</span>
          </div>
          <div style={{ marginTop: 10, fontSize: 22, color: C.gray }}>every month</div>
        </div>
      </Ephemera>
    </AbsoluteFill>
  );
};

const FACTS: { label: string; value: number; bad?: boolean; at: number }[] = [
  { label: "Novelty", value: 1, at: 281.9 },
  { label: "Dopamine", value: 1, at: 282.5 },
  { label: "Feels productive", value: 1, at: 284.6 },
  { label: "Long-term value", value: 0, bad: true, at: 286.4 },
];

/**
 * Chasing the ephemera, shown as the Red Queen's treadmill from Act 1, then
 * the nutrition label of what it feeds you.
 */
export const FastFood: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(281.52)} style={{ flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 30 }}>
          {[
            { t: "New version dropped", at: 274.0 },
            { t: "Hyped utility", at: 277.4 },
          ].map((c) => (
            <Reveal key={c.t} delay={r(c.at)}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 24px", borderRadius: 30, border: `2px solid ${C.qwen}`, background: `${C.qwen}12`, fontFamily: F.bold, fontSize: 30, color: C.white }}>
                <Icon name="bell" size={30} color={C.qwen} /> {c.t}
              </div>
            </Reveal>
          ))}
        </div>
        <RunInPlace delay={r(272.0)} belt="treadmill" distanceLabel="Long-term gain" width={1620} height={600} />
      </Phase>

      <Phase from={r(281.52)} to={r(288.51) + 10}>
        <div
          style={{
            width: 900,
            padding: "40px 50px",
            borderRadius: 18,
            background: C.bgDeep,
            border: `3px solid ${C.white}`,
            fontFamily: F.bold,
            color: C.white,
          }}
        >
          <Reveal delay={r(281.6)}>
            <div style={{ fontSize: 70, lineHeight: 1 }}>Nutrition Facts</div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 10 }}>Serving: one hype cycle</div>
            <div style={{ height: 12, background: C.white, margin: "22px 0 10px" }} />
          </Reveal>
          {FACTS.map((f) => {
            const fill = interpolate(frame, [r(f.at), r(f.at) + 16], [0, f.value], { ...clamp, easing: EASE });
            const col = f.bad ? C.danger : C.qwen;
            return (
              <Reveal key={f.label} delay={r(f.at)} y={8}>
                <div style={{ display: "flex", alignItems: "center", gap: 30, padding: "18px 0", borderBottom: `2px solid ${C.gray}55` }}>
                  <div style={{ width: 330, fontSize: 36, color: f.bad ? C.danger : C.white }}>{f.label}</div>
                  <div style={{ flex: 1, height: 22, borderRadius: 11, background: C.panel, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${fill * 100}%`, background: col, boxShadow: glow(col, 0.6) }} />
                  </div>
                  <div style={{ width: 110, textAlign: "right", fontSize: 40, color: f.bad ? C.danger : C.white, textShadow: f.bad ? textGlow(C.danger, 0.8) : undefined }}>
                    {Math.round(fill * 100)}%
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
