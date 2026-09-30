import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CoverageGrid } from "../../shared/CoverageGrid";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { LatencyTail } from "../../shared/LatencyTail";
import { MirrorFork } from "../../shared/MirrorFork";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { Kicker } from "../../shared/Type";
import { C, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { JEV, JevMark, LAYA, LayaMark } from "../components/Marks";
import { Caps, ramp } from "../components/ui";

/** The evaluation plan, one step lit per scene. Model-neutral, so white. */
const STEPS = [
  { label: "Freeze rules" },
  { label: "Held-out set" },
  { label: "Coverage" },
  { label: "Tails & cost" },
  { label: "Shadow mode" },
];

const Plan: React.FC<{ active: number; activeAt?: number; delay?: number }> = ({ active, activeAt = 0, delay = 0 }) => (
  <StageRail
    stages={STEPS}
    active={active}
    activeAt={activeAt}
    done={Array.from({ length: active }, (_, i) => i)}
    delay={delay}
    stagger={0}
    width={1500}
    accent={C.white}
    size={22}
  />
);

const Top: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 140 }}>{children}</AbsoluteFill>
);

// ── YourTraffic ──────────────────────────────────────────────────

export const YourTraffic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const table = ramp(frame, r(300.04), 12);
  const strike = ramp(frame, r(300.7), 10);
  const away = ramp(frame, r(301.2), 14);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 150, left: 210 }}>
        <Kicker delay={r(298.1)}>How to choose</Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          top: 240,
          left: 210,
          width: 360,
          padding: 26,
          borderRadius: 18,
          border: `2px solid ${C.panel}`,
          background: "rgba(26, 30, 35, 0.9)",
          opacity: table * (1 - away * 0.6),
          translate: `0px ${(1 - table) * 14}px`,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {[0.9, 0.7, 0.8, 0.6].map((w, i) => (
          <div key={i} style={{ display: "flex", gap: 12 }}>
            <div style={{ width: "40%", height: 12, borderRadius: 6, background: C.panel }} />
            <div style={{ width: `${w * 50}%`, height: 12, borderRadius: 6, background: "rgba(160,170,178,0.35)" }} />
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: -10,
            right: -10,
            top: "50%",
            height: 5,
            background: C.danger,
            transformOrigin: "left center",
            scale: `${strike} 1`,
            rotate: "-6deg",
          }}
        />
      </div>
      <MirrorFork
        style={{ marginTop: 120 }}
        width={1500}
        height={520}
        delay={r(301.2)}
        flowAt={r(301.8)}
        source="Your traffic"
        sourceSub="real requests"
        targets={[
          { node: <JevMark size={54} delay={r(301.6)} />, y: 0.25, accent: JEV, at: r(301.4) },
          { node: <LayaMark height={52} delay={r(301.8)} />, y: 0.75, accent: LAYA, at: r(301.6) },
        ]}
      />
    </AbsoluteFill>
  );
};

// ── EvalSetup ────────────────────────────────────────────────────

const RULES = [
  { k: "schema", v: "decision.v1", t: 305.1 },
  { k: "labels", v: "[billing, technical, account, abuse]", t: 305.9 },
  { k: "tie_break", v: '"higher_risk"', t: 306.9 },
  { k: "unknown", v: '"send_to_human"', t: 307.9 },
];

const BUCKETS: { label: string; n: number; color: string; t: number }[] = [
  { label: "Routine", n: 20, color: C.gray, t: 318.0 },
  { label: "Ambiguous", n: 14, color: C.white, t: 318.9 },
  { label: "Long", n: 11, color: C.white, t: 319.7 },
  { label: "Other languages", n: 11, color: C.white, t: 320.5 },
  { label: "High-risk", n: 9, color: C.danger, t: 321.7 },
];

export const EvalSetup: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(314.68);
  const lock = ramp(frame, r(303.7), 10);
  const fate = ramp(frame, r(311.02), 16);
  const boring = ramp(frame, r(309.4), 12);

  return (
    <AbsoluteFill>
      <Phase from={0} to={b + 6}>
        <Top>
          <Plan active={0} activeAt={2} />
          <div style={{ display: "flex", alignItems: "center", gap: 50, marginTop: 70 }}>
            <Panel delay={2} width={1100} padding={48} accent={C.white}>
              <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ opacity: lock, translate: `0px ${(1 - lock) * -12}px` }}>
                    <Icon name="lock" size={40} color={C.white} strokeWidth={2} />
                  </div>
                  <Caps color={C.white} size={22}>
                    rules.yaml · frozen
                  </Caps>
                </div>
                {RULES.map((rule) => {
                  const e = ramp(frame, r(rule.t), 12);
                  const isUnknown = rule.k === "unknown";
                  const lit = isUnknown ? Math.max(boring * 0.4, fate) : 0;
                  return (
                    <div
                      key={rule.k}
                      style={{
                        display: "flex",
                        gap: 20,
                        padding: "12px 18px",
                        borderRadius: 12,
                        fontFamily: F.mono,
                        fontSize: 28,
                        opacity: e,
                        translate: `${(1 - e) * 14}px 0px`,
                        background: lit > 0 ? `rgba(255,255,255,${0.08 * lit})` : "transparent",
                        border: `2px solid ${lit > 0 ? `rgba(255,255,255,${0.6 * lit})` : "transparent"}`,
                        boxShadow: fate > 0 && isUnknown ? glow(C.white, fate * 0.5) : "none",
                      }}
                    >
                      <span style={{ color: C.gray, width: 200 }}>{rule.k}:</span>
                      <span style={{ color: C.white }}>{rule.v}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
                opacity: fate,
                translate: `${(1 - fate) * -20}px 0px`,
                marginTop: 200,
              }}
            >
              <div style={{ display: "flex", gap: 10 }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 5,
                      border: "2px dashed rgba(160,170,178,0.7)",
                      opacity: ramp(frame, r(311.4) + i * 4, 8),
                    }}
                  />
                ))}
              </div>
              <Icon name="users" size={56} color={C.white} />
              <Caps size={19} color={C.white}>
                human queue
              </Caps>
            </div>
          </div>
        </Top>
      </Phase>

      <Phase from={b} to={r(323.26)}>
        <Top>
          <Plan active={1} activeAt={b + 2} />
          <Panel delay={b + 4} width={1400} padding={50} accent={C.white} style={{ marginTop: 60 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
                <Icon name="lock" size={34} color={C.white} />
                <Caps size={22} color={C.white}>
                  held-out · never trained on
                </Caps>
                <div style={{ flex: 1 }} />
                <Caps size={22} style={{ opacity: ramp(frame, r(316.2)) }}>
                  your worst week
                </Caps>
              </div>
              {BUCKETS.map((bk) => {
                const e = ramp(frame, r(bk.t), 12);
                return (
                  <div key={bk.label} style={{ display: "flex", alignItems: "center", height: 58, opacity: 0.25 + 0.75 * e }}>
                    <div style={{ width: 380, fontFamily: F.bold, fontSize: 36, color: bk.color === C.danger ? C.danger : C.white }}>
                      {bk.label}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {Array.from({ length: bk.n }).map((_, i) => (
                        <div
                          key={i}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 6,
                            background: bk.color,
                            opacity: ramp(frame, r(bk.t) + i * 0.8, 6) * (bk.color === C.gray ? 0.55 : 0.9),
                            boxShadow: bk.color === C.danger ? `0 0 8px ${C.danger}88` : "none",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </Top>
      </Phase>
    </AbsoluteFill>
  );
};

// ── CoverageTrap ─────────────────────────────────────────────────
// First the mechanism as a seesaw — refusing more lifts accuracy — then the
// same model as a grid of questions where half the cells are simply empty.

export const CoverageTrap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(329.22);
  const k = interpolate(frame, [r(325.4), r(328.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });
  const acc = 80 + 15 * k;
  const ans = 100 - 50 * k;
  const accIn = ramp(frame, r(331.0), 14);
  const covIn = ramp(frame, r(332.6), 14);
  const pair = ramp(frame, r(336.3), 16);
  const thr = ramp(frame, r(339.6), 14);

  const seesaw = (label: string, v: number, color: string, delay: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: 36, opacity: ramp(frame, delay, 14) }}>
      <div style={{ width: 300, fontFamily: F.bold, fontSize: 44, color: C.white }}>{label}</div>
      <div style={{ width: 900, height: 44, borderRadius: 22, background: "rgba(160,170,178,0.12)" }}>
        <div
          style={{
            width: `${v}%`,
            height: 44,
            borderRadius: 22,
            background: color,
            boxShadow: glow(color, 0.6),
          }}
        />
      </div>
      <div style={{ width: 170, fontFamily: F.display, fontSize: 60, color, textAlign: "right" }}>
        {Math.round(v)}%
      </div>
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={b + 6}>
        <Top>
          <Plan active={2} activeAt={2} />
          <div style={{ display: "flex", flexDirection: "column", gap: 56, marginTop: 90 }}>
            <Kicker delay={r(323.4)} accent={C.danger}>
              The trap
            </Kicker>
            {seesaw("Accuracy", acc, C.white, r(324.6))}
            {seesaw("Answered", ans, C.danger, r(325.0))}
          </div>
        </Top>
      </Phase>

      <Phase from={b} to={r(342.68)}>
        <Top>
          <Plan active={2} activeAt={0} />
          <div style={{ display: "flex", alignItems: "center", gap: 90, marginTop: 70 }}>
            <CoverageGrid
              cols={20}
              rows={10}
              cell={34}
              gap={8}
              correct={95}
              wrong={5}
              accent={C.white}
              resolveAt={r(329.9)}
              sweep={30}
              delay={b + 2}
              seed={19}
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 34,
                padding: 34,
                borderRadius: 24,
                border: `2px solid rgba(255,255,255,${0.5 * pair})`,
                boxShadow: pair > 0 ? glow(C.white, pair * 0.4) : "none",
              }}
            >
              <div style={{ opacity: accIn, translate: `0px ${(1 - accIn) * 12}px` }}>
                <div style={{ fontFamily: F.display, fontSize: 110, lineHeight: 1, color: C.white }}>95%</div>
                <Caps size={22}>accuracy</Caps>
              </div>
              <div style={{ height: 2, background: "rgba(160,170,178,0.25)", opacity: pair }} />
              <div style={{ opacity: covIn, translate: `0px ${(1 - covIn) * 12}px` }}>
                <div
                  style={{
                    fontFamily: F.display,
                    fontSize: 110,
                    lineHeight: 1,
                    color: C.danger,
                    textShadow: textGlow(C.danger, 0.6),
                  }}
                >
                  50%
                </div>
                <Caps size={22}>coverage</Caps>
              </div>
            </div>
          </div>
          <div
            style={{
              marginTop: 40,
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "14px 28px",
              borderRadius: 999,
              border: `2px solid ${C.white}88`,
              opacity: thr,
              translate: `0px ${(1 - thr) * 12}px`,
            }}
          >
            <Icon name="sliders" size={32} color={C.white} />
            <Caps size={22} color={C.white}>
              threshold · set on production-like data
            </Caps>
          </div>
        </Top>
      </Phase>
    </AbsoluteFill>
  );
};

// ── MeasureTails ─────────────────────────────────────────────────

const COUNTS: { icon: IconName; title: string; sub: string; t: number }[] = [
  { icon: "clock", title: "Cold starts", sub: "first call after idle", t: 346.9 },
  { icon: "alert", title: "Failures", sub: "timeouts · errors", t: 347.7 },
  { icon: "file", title: "Truncated inputs", sub: "cut without a warning", t: 348.6 },
];

const SHEET = [
  { label: "Annotation", t: 351.1 },
  { label: "Hosting", t: 351.9 },
  { label: "Monitoring", t: 352.5 },
  { label: "API spend", t: 353.3 },
];

export const MeasureTails: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(346.4);
  const c = r(350.64);

  return (
    <AbsoluteFill>
      <Top>
        <Plan active={3} activeAt={2} />
      </Top>

      <Phase from={0} to={b + 6} style={{ paddingTop: 140 }}>
        <LatencyTail width={1400} height={480} delay={2} tailAt={r(343.4)} avgAt={r(345.0)} />
      </Phase>

      <Phase from={b} to={c + 6} style={{ paddingTop: 140 }}>
        <div style={{ display: "flex", gap: 40 }}>
          {COUNTS.map((cn) => (
            <FeatureCard
              key={cn.title}
              icon={<Icon name={cn.icon} size={60} color={C.white} />}
              title={cn.title}
              sub={cn.sub}
              delay={r(cn.t)}
              width={440}
              height={330}
              accent={C.white}
            />
          ))}
        </div>
      </Phase>

      <Phase from={c} to={r(355.38)} style={{ paddingTop: 140 }}>
        <Panel delay={c + 2} width={1340} padding={40} accent={C.white}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "flex-end", height: 90, paddingBottom: 14 }}>
              <Caps style={{ width: 460 }}>one sheet</Caps>
              <div style={{ width: 400, display: "flex", justifyContent: "center" }}>
                <JevMark size={46} delay={c + 6} />
              </div>
              <div style={{ width: 400, display: "flex", justifyContent: "center" }}>
                <LayaMark height={44} delay={c + 8} />
              </div>
            </div>
            {SHEET.map((row) => {
              const e = ramp(frame, r(row.t), 12);
              return (
                <div
                  key={row.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    height: 78,
                    borderTop: "1px solid rgba(160,170,178,0.2)",
                    opacity: e,
                    translate: `0px ${(1 - e) * 10}px`,
                  }}
                >
                  <div style={{ width: 460, fontFamily: F.bold, fontSize: 36, color: C.white }}>{row.label}</div>
                  {[JEV, LAYA].map((a) => (
                    <div key={a} style={{ width: 400, display: "flex", justifyContent: "center" }}>
                      <div
                        style={{
                          width: 200,
                          height: 40,
                          borderRadius: 8,
                          border: `2px dashed ${a}88`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontFamily: F.mono,
                          fontSize: 24,
                          color: C.gray,
                        }}
                      >
                        $ —
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                height: 84,
                borderTop: `2px solid ${C.white}`,
                opacity: ramp(frame, r(354.1), 12),
              }}
            >
              <div style={{ width: 460, fontFamily: F.bold, fontSize: 36, color: C.white }}>Total</div>
              <Caps size={20} style={{ width: 800, textAlign: "center" }} color={C.white}>
                same columns · same month
              </Caps>
            </div>
          </div>
        </Panel>
      </Phase>
    </AbsoluteFill>
  );
};

// ── ShadowMode ───────────────────────────────────────────────────

const Locked: React.FC<{ at: number; color: string }> = ({ at, color }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 12);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: e, translate: `0px ${(1 - e) * -8}px` }}>
      <Icon name="lock" size={30} color={color} strokeWidth={2} />
      <Caps size={18} color={color}>
        no action
      </Caps>
    </div>
  );
};

export const ShadowMode: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <Top>
      <Plan active={4} activeAt={2} />
      <MirrorFork
        style={{ marginTop: 50 }}
        width={1500}
        height={560}
        delay={r(355.5)}
        flowAt={r(356.2)}
        source="Live traffic"
        sourceSub="every request"
        accent={C.white}
        targets={[
          {
            node: (
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <Icon name="users" size={40} color={C.white} />
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>Human review</div>
              </div>
            ),
            y: 0.16,
            accent: C.white,
            at: r(357.3),
            tag: <Caps size={18} color={C.white}>acts</Caps>,
          },
          {
            node: <JevMark size={46} delay={r(355.9)} />,
            y: 0.54,
            accent: JEV,
            shadow: true,
            at: r(355.7),
            tag: <Locked at={r(359.3)} color={JEV} />,
          },
          {
            node: <LayaMark height={44} delay={r(356.1)} />,
            y: 0.88,
            accent: LAYA,
            shadow: true,
            at: r(355.9),
            tag: <Locked at={r(359.5)} color={LAYA} />,
          },
        ]}
      />
    </Top>
  );
};

// ── ShortVersion ─────────────────────────────────────────────────

const Need: React.FC<{ icon: IconName; label: string; at: number; accent: string }> = ({ icon, label, at, accent }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 12);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        height: 64,
        opacity: e,
        translate: `${(1 - e) * 16}px 0px`,
      }}
    >
      <Icon name={icon} size={36} color={accent} />
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{label}</div>
    </div>
  );
};

const Verdict: React.FC<{ icon: IconName; label: string; at: number; accent: string }> = ({ icon, label, at, accent }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        alignSelf: "flex-start",
        padding: "16px 34px",
        borderRadius: 999,
        background: accent,
        color: C.bgDeep,
        fontFamily: F.mono,
        fontSize: 28,
        letterSpacing: 4,
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
        boxShadow: glow(accent, 1),
      }}
    >
      <Icon name={icon} size={30} color={C.bgDeep} strokeWidth={2.2} />
      {label}
    </div>
  );
};

export const ShortVersion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const base = ramp(frame, r(374.3), 22);
  const lift = ramp(frame, r(374.3), 22);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 140, left: 210 }}>
        <Kicker delay={r(361.6)}>The short version</Kicker>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36, marginTop: 60 }}>
        <div style={{ display: "flex", gap: 60, translate: `0px ${lift * -8}px` }}>
          <Panel delay={r(363.0)} accent={JEV} width={720} height={560} padding={46} active>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, height: "100%" }}>
              <JevMark size={78} delay={r(363.1)} />
              <div style={{ height: 20 }} />
              <Need icon="bolt" label="Decisions today" at={r(363.4)} accent={JEV} />
              <Need icon="database" label="No labels" at={r(364.6)} accent={JEV} />
              <Need icon="gpu" label="No GPU team" at={r(365.5)} accent={JEV} />
              <div style={{ flex: 1 }} />
              <Verdict icon="bolt" label="START" at={r(366.92)} accent={JEV} />
            </div>
          </Panel>
          <Panel delay={r(368.1)} accent={LAYA} width={720} height={560} padding={46} active>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, height: "100%" }}>
              <LayaMark height={76} delay={r(368.2)} />
              <div style={{ height: 20 }} />
              <Need icon="download" label="Open weights" at={r(368.5)} accent={LAYA} />
              <Need icon="lock" label="Data residency" at={r(369.5)} accent={LAYA} />
              <Need icon="globe" label="Multilingual routing" at={r(370.4)} accent={LAYA} />
              <Need icon="sliders" label="Your own fine-tune" at={r(371.6)} accent={LAYA} />
              <div style={{ flex: 1 }} />
              <Verdict icon="flask" label="EVALUATE" at={r(372.92)} accent={LAYA} />
            </div>
          </Panel>
        </div>
        <div
          style={{
            width: 1500,
            height: 84,
            borderRadius: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            background: `linear-gradient(90deg, ${JEV}22, ${C.white}18, ${LAYA}22)`,
            border: `2px solid ${C.white}`,
            boxShadow: glow(C.white, base * 0.6),
            opacity: base,
            transformOrigin: "center",
            scale: `${0.4 + 0.6 * base} 1`,
          }}
        >
          <Icon name="database" size={40} color={C.white} />
          <Caps size={28} color={C.white} style={{ opacity: ramp(frame, r(375.0), 12) }}>
            your data · first
          </Caps>
        </div>
      </div>
    </AbsoluteFill>
  );
};
