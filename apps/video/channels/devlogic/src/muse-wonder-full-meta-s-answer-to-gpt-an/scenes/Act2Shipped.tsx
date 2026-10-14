import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AccessMap } from "../../shared/AccessMap";
import { AppWindow } from "../../shared/AppWindow";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { MetaLogo, MuseName } from "../components/Marks";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Meta mark + kicker, the header every "Meta says" diagram in this act wears. */
const MetaKicker: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
    <MetaLogo size={52} delay={at} />
    <Kicker delay={at}>{children}</Kicker>
  </div>
);

/** Small fill-in pill used for the "fuel" under a ladder rung. */
const Pill: React.FC<{ children: React.ReactNode; at: number; color?: string }> = ({ children, at, color = C.neon }) => (
  <Reveal delay={at} y={14}>
    <div
      style={{
        padding: "10px 24px",
        borderRadius: 999,
        border: `1px solid ${color}88`,
        background: `${color}14`,
        fontFamily: F.mono,
        fontSize: 26,
        letterSpacing: 1,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  </Reveal>
);

// ── 71.39 · Two models, two doors ───────────────────────────────
export const WhatShipped: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 50 }}>
      <Kicker delay={r(72.3)}>What actually shipped</Kicker>
      <AccessMap
        width={1600}
        height={600}
        nodeWidth={560}
        nodeHeight={150}
        models={[
          { label: <MuseName name="Muse Wonder" size={42} delay={r(74.0)} />, at: r(74.0) },
          { label: <MuseName name="Muse Wonder Full" size={42} delay={r(74.4)} />, at: r(74.4) },
        ]}
        routes={[
          { label: "Model API", sub: "META", icon: "server", at: r(76.4) },
          { label: "Muse Code", icon: "file", at: r(77.8) },
        ]}
        links={[
          { from: 0, to: 0, at: r(76.6) },
          { from: 0, to: 1, at: r(78.0) },
          { from: 1, to: 1, at: r(80.4), label: "subscription", locked: true },
        ]}
        focus={1}
        focusAt={r(84.2)}
        focusLabel="META'S OWN PRODUCT"
      />
    </AbsoluteFill>
  );
};

// ── 87.61 · Built on Muse Spark: the scaling ladder ─────────────
export const ScalingLadder: SceneComponent = ({ start }) => {
  const r = rel(start);
  const WIDTH = 1200;

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
      <MetaKicker at={r(87.8)}>Scaling ladder</MetaKicker>

      <StepLadder
        width={WIDTH}
        height={440}
        delays={[r(88.0), r(97.0)]}
        steps={[
          { label: "Muse Spark", sub: "EARLIER RELEASE", accent: C.teal },
          { label: "Muse Wonder", sub: "NEXT RUNG" },
        ]}
      />

      <div style={{ width: WIDTH, display: "flex", gap: 16 }}>
        <div style={{ flex: 1, display: "flex", justifyContent: "center", gap: 14 }}>
          <Pill at={r(91.6)} color={C.teal}>
            predictable
          </Pill>
          <Pill at={r(92.4)} color={C.teal}>
            rigorous
          </Pill>
        </div>
        <div style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center", gap: 14 }}>
          <Pill at={r(95.6)}>pretraining</Pill>
          <Reveal delay={r(96.4)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 34, color: C.neon }}>+</span>
          </Reveal>
          <Pill at={r(96.8)}>RL</Pill>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const AREAS: { icon: IconName; title: string; sub?: string; at: number }[] = [
  { icon: "users", title: "Agents", sub: "personal & professional", at: 105.4 },
  { icon: "layers", title: "Memory", at: 107.6 },
  { icon: "cpu", title: "Coding", at: 108.4 },
];

const SUITE_COLS = ["Muse Wonder", "Muse Wonder Full", "Other frontier models"];

// ── 101.11 · State of the art, in three areas ───────────────────
export const SotaClaim: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const END = r(114.21) + 30;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(109.37)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <MetaKicker at={r(101.3)}>Claimed: state of the art</MetaKicker>
          <div style={{ display: "flex", gap: 40 }}>
            {AREAS.map((a) => (
              <FeatureCard
                key={a.title}
                delay={r(a.at)}
                width={470}
                height={330}
                icon={<Icon name={a.icon} size={64} color={C.neon} />}
                title={a.title}
                value="SOTA"
                sub={a.sub}
              />
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(109.37)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <Kicker delay={r(109.5)}>Broad evaluation suite</Kicker>
          <div style={{ display: "flex", gap: 36 }}>
            {SUITE_COLS.map((col, c) => {
              const other = c === 2;
              return (
                <div key={col} style={{ width: 470, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
                  <div style={{ height: 70, display: "flex", alignItems: "center" }}>
                    {other ? (
                      <Reveal delay={r(110.6)} y={10}>
                        <span style={{ fontFamily: F.bold, fontSize: 32, color: C.gray }}>{col}</span>
                      </Reveal>
                    ) : (
                      <MuseName name={col} size={32} delay={r(109.7 + c * 0.3)} />
                    )}
                  </div>
                  {Array.from({ length: 7 }).map((_, row) => {
                    const at = r(110.2) + row * 4 + c * 2;
                    const p = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
                    const color = other ? C.gray : c === 1 ? C.neon : C.teal;
                    return (
                      <div
                        key={row}
                        style={{
                          width: "100%",
                          height: 50,
                          borderRadius: 10,
                          border: `1px solid ${color}55`,
                          background: `repeating-linear-gradient(135deg, ${color}26 0 10px, transparent 10px 20px)`,
                          opacity: p,
                          scale: `${p} 1`,
                          transformOrigin: "left center",
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const PILLARS: { icon: IconName; title: string; sub?: string; at: number }[] = [
  { icon: "file", title: "Domain expertise", sub: "Harvey · Legal Agent Benchmark", at: 120.9 },
  { icon: "layers", title: "Active Memory", at: 124.8 },
  { icon: "target", title: "Active Focus", at: 126.1 },
];

// ── 114.21 · Not standalone: four pillars, one meeting point ────
export const FourPillars: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const END = r(132.27) + 30;
  const merge = interpolate(frame, [r(127.4), r(128.6)], [0, 1], { ...clamp, easing: EASE });
  const strike = interpolate(frame, [r(116.6), r(117.0)], [0, 1], { ...clamp, easing: EASE });
  const W = 1560;
  const cardW = 480;
  const gap = (W - cardW * 3) / 2;
  const xs = [cardW / 2, cardW * 1.5 + gap, cardW * 2.5 + gap * 2];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(118.55)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <Reveal delay={r(114.4)} y={20}>
            <div
              style={{
                width: 520,
                padding: "50px 0",
                borderRadius: 24,
                border: `2px dashed ${C.gray}88`,
                background: `${C.panel}88`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 18,
              }}
            >
              <Icon name="cpu" size={80} color={C.white} />
              <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>Coding</span>
            </div>
          </Reveal>
          <Reveal delay={r(116.0)} y={10}>
            <div style={{ position: "relative", fontFamily: F.mono, fontSize: 30, letterSpacing: 5, color: C.gray }}>
              STANDALONE SKILL
              <div
                style={{
                  position: "absolute",
                  left: -8,
                  right: -8,
                  top: "50%",
                  height: 4,
                  background: C.danger,
                  scale: `${strike} 1`,
                  transformOrigin: "left center",
                }}
              />
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(118.55)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <MetaKicker at={r(118.7)}>Four pillars</MetaKicker>

          <div style={{ width: W, display: "flex", justifyContent: "space-between" }}>
            {PILLARS.map((p) => (
              <FeatureCard
                key={p.title}
                delay={r(p.at)}
                width={cardW}
                height={200}
                accent={C.teal}
                icon={<Icon name={p.icon} size={50} color={C.teal} />}
                title={p.title}
                sub={p.sub}
              />
            ))}
          </div>

          <svg width={W} height={120} style={{ overflow: "visible" }}>
            {xs.map((x, i) => (
              <path
                key={i}
                d={`M ${x} 0 C ${x} 70, ${W / 2} 40, ${W / 2} 120`}
                fill="none"
                stroke={C.neon}
                strokeWidth={4}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - merge}
                style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
              />
            ))}
          </svg>

          <Reveal delay={r(127.4)} y={20}>
            <div
              style={{
                width: 620,
                padding: "30px 0",
                borderRadius: 24,
                border: `2px solid ${C.neon}`,
                background: `linear-gradient(180deg, ${C.neon}26, ${C.bg}F0)`,
                boxShadow: glow(C.neon, merge),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
              }}
            >
              <Icon name="cpu" size={64} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 58, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>Coding</span>
            </div>
          </Reveal>

          <Reveal delay={r(129.0)} y={14}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 10 }}>
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>“Coding brings these capabilities together.”</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>— META</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
/** Relative session load per day, 0 = rest. Shape only, no distances. */
const PLAN = [
  [0.4, 0, 0.6, 0, 0.4, 1, 0],
  [0.5, 0, 0.7, 0, 0.4, 0.9, 0],
  [0.4, 0.3, 0.8, 0, 0.5, 1, 0],
  [0.3, 0, 0.5, 0, 0.3, 0.6, 0],
];

/** Guests per seat by group; four round tables, six seats each. */
const TABLES = [
  [0, 0, 1, 1, 0, 1],
  [2, 2, 2, 3, 3, 2],
  [1, 0, 1, 0, 1, 0],
  [3, 3, 2, 3, 2, 3],
];
const GROUP = [C.neon, C.teal, C.white, C.qwen];

const FRONTS = ["personal agents", "professional agents", "memory", "coding"];

// ── 132.27 · Most demos aren't code ─────────────────────────────
export const NotCode: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const END = r(148.12) + 30;
  const grow = interpolate(frame, [r(144.3), r(145.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(144.03)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <MetaKicker at={r(132.4)}>Showcase demos</MetaKicker>

          <div style={{ display: "flex", gap: 50 }}>
            <AppWindow url="muse · running plan" delay={r(135.8)} width={780} height={500}>
              <div style={{ padding: 36, display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 12 }}>
                  {DAYS.map((d, i) => (
                    <span key={i} style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, textAlign: "center" }}>
                      {d}
                    </span>
                  ))}
                </div>
                {PLAN.map((week, w) => (
                  <div key={w} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 12 }}>
                    {week.map((v, d) => {
                      const at = r(136.2) + w * 5 + d * 1.5;
                      const p = interpolate(frame, [at, at + 8], [0, 1], clamp);
                      return (
                        <div
                          key={d}
                          style={{
                            height: 64,
                            borderRadius: 10,
                            background: v === 0 ? `${C.panel}AA` : `${C.neon}${Math.round(40 + v * 180).toString(16)}`,
                            border: `1px solid ${C.gray}33`,
                            opacity: p,
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </AppWindow>

            <AppWindow url="muse · seating chart" delay={r(138.1)} width={780} height={500}>
              <div style={{ padding: 30, display: "flex", gap: 26, height: "100%" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, flex: 1 }}>
                  {TABLES.map((seats, t) => (
                    <div key={t} style={{ position: "relative", height: 170 }}>
                      <div
                        style={{
                          position: "absolute",
                          left: "50%",
                          top: "50%",
                          width: 80,
                          height: 80,
                          marginLeft: -40,
                          marginTop: -40,
                          borderRadius: 40,
                          border: `2px solid ${C.gray}66`,
                          background: `${C.panel}CC`,
                        }}
                      />
                      {seats.map((g, s) => {
                        const a = (s / seats.length) * Math.PI * 2;
                        const at = r(138.6) + t * 6 + s * 2;
                        const p = interpolate(frame, [at, at + 8], [0, 1], clamp);
                        return (
                          <div
                            key={s}
                            style={{
                              position: "absolute",
                              left: `calc(50% + ${Math.cos(a) * 66}px - 13px)`,
                              top: `calc(50% + ${Math.sin(a) * 66}px - 13px)`,
                              width: 26,
                              height: 26,
                              borderRadius: 13,
                              background: GROUP[g],
                              opacity: p,
                            }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14, justifyContent: "center" }}>
                  {["A ≠ B", "C + D", "E ↔ F", "kids · T2"].map((rule, i) => (
                    <Reveal key={rule} delay={r(139.2) + i * 8} x={16} y={0}>
                      <div
                        style={{
                          padding: "8px 16px",
                          borderRadius: 10,
                          border: `1px solid ${C.gray}55`,
                          fontFamily: F.mono,
                          fontSize: 22,
                          color: C.white,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {rule}
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </AppWindow>
          </div>

          <div style={{ display: "flex", gap: 18 }}>
            {FRONTS.map((f, i) => {
              const code = f === "coding";
              return (
                <Reveal key={f} delay={r(141.4) + i * 4} y={14}>
                  <div
                    style={{
                      padding: "12px 28px",
                      borderRadius: 999,
                      fontFamily: F.mono,
                      fontSize: 26,
                      color: code ? C.bg : C.gray,
                      background: code ? C.neon : `${C.panel}CC`,
                      border: `1px solid ${code ? C.neon : `${C.gray}44`}`,
                      boxShadow: code ? glow(C.neon, 0.6) : "none",
                    }}
                  >
                    {f}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Phase>

      <Phase from={r(144.03)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 1100 }}>
          <Reveal delay={r(144.1)} y={-20}>
            <div
              style={{
                width: 1100,
                padding: "34px 0",
                borderRadius: 22,
                border: `2px solid ${C.neon}`,
                background: `linear-gradient(180deg, ${C.neon}22, ${C.bg}F0)`,
                boxShadow: glow(C.neon, 0.6),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
              }}
            >
              <Icon name="cpu" size={60} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>The coding claim</span>
            </div>
          </Reveal>
          <div style={{ display: "flex", justifyContent: "space-between", width: 900, height: 380, alignItems: "flex-end" }}>
            {[
              { title: "Active Memory", icon: "layers" as IconName },
              { title: "Active Focus", icon: "target" as IconName },
            ].map((p) => (
              <div
                key={p.title}
                style={{
                  width: 300,
                  height: 380 * grow,
                  borderRadius: "0 0 18px 18px",
                  border: `2px solid ${C.teal}`,
                  borderTop: "none",
                  background: `linear-gradient(180deg, ${C.teal}44, ${C.teal}10)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 18,
                  overflow: "hidden",
                }}
              >
                <Icon name={p.icon} size={64} color={C.white} />
                <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, textAlign: "center" }}>{p.title}</span>
              </div>
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
