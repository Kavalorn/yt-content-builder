import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { ForecastFan } from "../../shared/ForecastFan";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Boards } from "../components/Boards";
import { Crown } from "../components/Crown";
import { Mark } from "../components/Mark";
import { Pump } from "../components/Pump";
import { makeSeries, rand, smooth, splitAt } from "../components/series";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const mono: React.CSSProperties = {
  fontFamily: F.mono,
  fontSize: 22,
  letterSpacing: 2,
  color: C.gray,
  textTransform: "uppercase",
  whiteSpace: "nowrap",
};

const chip = (color: string): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  padding: "8px 18px",
  borderRadius: 999,
  border: `1.5px solid ${color}`,
  background: `${color}1c`,
  fontFamily: F.mono,
  fontSize: 22,
  letterSpacing: 1,
  color: C.white,
  whiteSpace: "nowrap",
});

// ── TwentyOneQuantiles ──────────────────────────────────────────

const Q_SERIES = makeSeries({ n: 70, seed: 17, trend: 0.2, season: 0.2, period: 12, noise: 0.07 });
const Q = splitAt(Q_SERIES, 45);

/** One line, then the same forecast as 21 quantiles opening into a band. */
export const TwentyOneQuantiles: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Kicker delay={r(290.5)}>what comes out</Kicker>
          <Reveal delay={r(294.2)} y={10}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <span style={{ fontFamily: F.bold, fontSize: 84, color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>
                <CountUp from={1} to={21} delay={r(294.2)} duration={24} />
              </span>
              <span style={{ ...mono, fontSize: 24 }}>quantiles</span>
            </div>
          </Reveal>
        </div>
        <ForecastFan
          history={Q.history}
          forecast={smooth(Q.future, 3)}
          quantiles={21}
          spread={0.2}
          width={1600}
          height={620}
          delay={r(290.4)}
          drawAt={r(290.5)}
          drawOver={28}
          forecastAt={r(291.6)}
          forecastOver={26}
          fanAt={r(293.6)}
          strokeWidth={4}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── PumpSensors ─────────────────────────────────────────────────

const BASE = makeSeries({ n: 60, seed: 50, trend: 0.15, season: 0.3, period: 13, noise: 0.03, lo: 0, hi: 1 });
const correlated = (gain: number, offset: number, lag: number, seed: number) =>
  BASE.map((_, i) => offset + gain * BASE[Math.max(0, i - lag)] + 0.04 * (rand(seed * 100 + i) - 0.5));
const SENSORS: { label: string; icon: IconName; color: string; values: number[]; t: number }[] = [
  { label: "vibration", icon: "bolt", color: C.neon, values: correlated(0.55, 0.2, 0, 1), t: 301.5 },
  { label: "temperature", icon: "alert", color: C.qwen, values: correlated(0.5, 0.24, 2, 2), t: 302.2 },
  { label: "pressure", icon: "sliders", color: C.white, values: correlated(0.5, 0.22, 1, 3), t: 302.9 },
];

/** One pump among thousands of sensors; three of its signals move together and are forecast together. */
export const PumpSensors: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const joint = interpolate(frame, [r(304.8), r(305.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <Pump
            at={r(298.3)}
            fieldAt={r(299.0)}
            sensors={[
              { label: "vibration", x: 150, y: 168, color: C.neon, at: r(301.5) },
              { label: "temperature", x: 350, y: 166, color: C.qwen, at: r(302.2) },
              { label: "pressure", x: 470, y: 70, color: C.white, at: r(302.9) },
            ]}
          />
          <Reveal delay={r(299.2)} y={8}>
            <span style={{ ...mono, fontSize: 20 }}>one pump · thousands of sensors</span>
          </Reveal>
        </div>

        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 18 }}>
          {SENSORS.map((s) => {
            const { history, future } = splitAt(s.values, 41);
            return (
              <Panel key={s.label} delay={r(s.t)} padding={20} accent={s.color}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: -30 }}>
                  <Icon name={s.icon} size={26} color={s.color} />
                  <span style={{ ...mono, color: s.color, fontSize: 20 }}>{s.label}</span>
                </div>
                <ForecastFan
                  history={history}
                  forecast={smooth(future, 2)}
                  quantiles={9}
                  spread={0.16}
                  width={940}
                  height={210}
                  delay={r(s.t)}
                  drawAt={r(s.t) + 4}
                  drawOver={22}
                  forecastAt={r(305.0)}
                  forecastOver={24}
                  fanAt={r(308.1)}
                  nowLabel=""
                  color={s.color}
                  accent={C.neon}
                  strokeWidth={3}
                  threshold={{ value: 0.86, follow: 0.05, at: r(310.6), color: C.danger }}
                />
              </Panel>
            );
          })}
          {/* one bracket over all three forecasts: they are made together */}
          <div
            style={{
              position: "absolute",
              right: -44,
              top: 40,
              bottom: 40,
              width: 24,
              borderTop: `2px solid ${C.neon}`,
              borderRight: `2px solid ${C.neon}`,
              borderBottom: `2px solid ${C.neon}`,
              borderRadius: "0 10px 10px 0",
              opacity: joint,
            }}
          />
          <div
            style={{
              position: "absolute",
              right: -96,
              top: "50%",
              translate: "0 -50%",
              writingMode: "vertical-rl",
              ...mono,
              fontSize: 20,
              color: C.neon,
              opacity: joint,
            }}
          >
            joint forecast
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── DiagnosisNotAlarm ───────────────────────────────────────────

const LOAD_H = makeSeries({ n: 44, seed: 71, trend: 0.04, season: 0.12, period: 9, noise: 0.06, lo: 0.3, hi: 0.5 });
const bump = (k: number, c: number, a: number, w = 3) => a * Math.exp(-(((k - c) / w) ** 2));
const LOAD_MEDIAN = Array.from({ length: 24 }, (_, k) => 0.4 + 0.04 * Math.sin(k / 2) + bump(k, 11, 0.22));
const LOAD_ACTUAL = LOAD_MEDIAN.map((m, k) => m + 0.05 * (rand(500 + k) - 0.5));
const ANOM_MEDIAN = Array.from({ length: 24 }, (_, k) => 0.4 + 0.04 * Math.sin(k / 2));
const ANOM_ACTUAL = ANOM_MEDIAN.map((m, k) => m + 0.04 * (rand(700 + k) - 0.5) + bump(k, 9, 0.42, 1.4));

const SOURCES: { label: string; icon: IconName; t: number }[] = [
  { label: "similar past failures", icon: "database", t: 322.8 },
  { label: "maintenance logs", icon: "file", t: 324.4 },
  { label: "manuals", icon: "folder", t: 325.1 },
];

/** An expected load bump stays inside the band; a real anomaly leaves it, and becomes a diagnosis instead of a siren. */
export const DiagnosisNotAlarm: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const alarmStrike = interpolate(frame, [r(329.0), r(329.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(317.75)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Kicker delay={r(313.1)}>pump load</Kicker>
            <Reveal delay={r(316.0)} y={10}>
              <span style={{ ...chip(C.neon), fontSize: 26 }}>
                <Icon name="check" size={28} color={C.neon} strokeWidth={2.6} />
                expected · no alert
              </span>
            </Reveal>
          </div>
          <div style={{ position: "relative" }}>
            <ForecastFan
              history={LOAD_H}
              forecast={LOAD_MEDIAN}
              actual={LOAD_ACTUAL}
              quantiles={9}
              spread={0.12}
              width={1560}
              height={560}
              delay={r(313.0)}
              drawAt={r(313.0)}
              drawOver={16}
              forecastAt={r(313.4)}
              forecastOver={20}
              fanAt={r(313.4)}
              actualAt={r(315.4)}
              actualOver={30}
              threshold={{ value: 0.62, follow: 0.06, at: r(313.6), color: C.danger, label: "alert line" }}
              accent={C.neon}
            />
            <Reveal delay={r(314.3)} y={10} style={{ position: "absolute", left: 1040, top: 40 }}>
              <span style={{ ...chip(C.teal), fontSize: 22 }}>
                <Icon name="clock" size={24} color={C.neon} />
                production schedule · load ↑
              </span>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={r(317.7)} to={r(330.3)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark name="mistralai" size={44} delay={r(317.9)} />
            <Kicker delay={r(318.0)}>Mistral&apos;s plant scenario</Kicker>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
            {/* the anomaly */}
            <Panel delay={r(318.0)} padding={22} accent={C.danger}>
              <ForecastFan
                history={LOAD_H}
                forecast={ANOM_MEDIAN}
                actual={ANOM_ACTUAL}
                quantiles={9}
                spread={0.12}
                width={600}
                height={330}
                delay={r(318.0)}
                drawAt={r(318.0)}
                drawOver={14}
                forecastAt={r(318.3)}
                forecastOver={16}
                actualAt={r(319.4)}
                actualOver={30}
                threshold={{ value: 0.62, follow: 0.06, at: r(318.3), color: C.danger }}
                marks={[{ index: LOAD_H.length + 9, label: "anomaly", at: r(320.4) }]}
                nowLabel=""
                strokeWidth={3}
              />
            </Panel>

            <svg width={40} height={20}>
              <path d="M 2 10 L 34 10 M 24 2 L 36 10 L 24 18" stroke={C.gray} strokeWidth={3} fill="none" opacity={interpolate(frame, [r(321.7), r(322.0)], [0, 1], clamp)} />
            </svg>

            {/* the agent and what it pulls */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, width: 420 }}>
              <Reveal delay={r(321.8)} y={10}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "14px 28px",
                    borderRadius: 18,
                    border: `2px solid ${C.neon}`,
                    background: `${C.neon}16`,
                    boxShadow: glow(C.neon, 0.6),
                    fontFamily: F.bold,
                    fontSize: 34,
                    color: C.white,
                  }}
                >
                  <Icon name="sparkle" size={36} color={C.neon} />
                  agent
                </div>
              </Reveal>
              {SOURCES.map((s) => (
                <Reveal key={s.label} delay={r(s.t)} x={-30} y={0}>
                  <div
                    style={{
                      width: 400,
                      display: "flex",
                      alignItems: "center",
                      gap: 16,
                      padding: "14px 22px",
                      borderRadius: 14,
                      background: C.panelSoft,
                      border: `1px solid ${C.teal}88`,
                      fontFamily: F.regular,
                      fontSize: 28,
                      color: C.white,
                    }}
                  >
                    <Icon name={s.icon} size={30} color={C.teal} />
                    {s.label}
                  </div>
                </Reveal>
              ))}
            </div>

            <svg width={40} height={20}>
              <path d="M 2 10 L 34 10 M 24 2 L 36 10 L 24 18" stroke={C.gray} strokeWidth={3} fill="none" opacity={interpolate(frame, [r(326.3), r(326.6)], [0, 1], clamp)} />
            </svg>

            {/* what the plant manager gets */}
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <Panel delay={r(326.6)} width={460} padding={30} accent={C.neon} active>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                  <Icon name="user" size={34} color={C.neon} />
                  <span style={{ ...mono, fontSize: 20, color: C.white }}>plant manager</span>
                </div>
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Diagnosis + plan</span>
                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
                  {[0.92, 0.78, 0.85, 0.6].map((w, k) => (
                    <div
                      key={k}
                      style={{
                        height: 12,
                        width: `${w * 100}%`,
                        borderRadius: 6,
                        background: k === 0 ? `${C.neon}88` : `${C.gray}44`,
                      }}
                    />
                  ))}
                </div>
                <span style={{ ...mono, fontSize: 18, marginTop: 20, color: C.teal }}>backed by sensor data</span>
              </Panel>
              <Reveal delay={r(328.6)} y={8}>
                <div style={{ position: "relative", alignSelf: "flex-start", display: "inline-flex" }}>
                  <span style={{ ...chip(C.danger), color: C.gray }}>
                    <Icon name="bell" size={24} color={C.danger} />
                    bare alarm
                  </span>
                  <div
                    style={{
                      position: "absolute",
                      left: -8,
                      right: -8,
                      top: "50%",
                      height: 4,
                      borderRadius: 2,
                      background: C.danger,
                      transformOrigin: "left center",
                      scale: `${alarmStrike} 1`,
                    }}
                  />
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── HonestPart ──────────────────────────────────────────────────

const STATUS: { label: string; state: string; icon: IconName; color: string; t: number }[] = [
  { label: "GIFT-Eval leaderboard", state: "submitted", icon: "clock", color: C.qwen, t: 336.3 },
  { label: "TIME leaderboard", state: "submitted", icon: "clock", color: C.qwen, t: 336.9 },
  { label: "Technical report", state: "not out yet", icon: "file", color: C.gray, t: 338.4 },
];

const OUTSIDE = ["fine-tuned models", "ensembles", "per-dataset models", "classic statistics"];

/** Self-reported, pending, and scoped: what "first" means here. */
export const HonestPart: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const outer = interpolate(frame, [r(344.9), r(345.5)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(340.85)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <Kicker delay={r(330.4)} accent={C.qwen}>
            the fine print
          </Kicker>
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <Mark name="mistralai" size={52} delay={r(331.8)} style={{ alignItems: "flex-start" }} />
              <ClaimCard
                width={760}
                size={50}
                delay={r(331.9)}
                source="Mistral · Timestral announcement"
                headline={
                  <>
                    #1 on GIFT-Eval, TIME <br />
                    and fev-bench
                  </>
                }
                status="reported"
                statusLabel="self-reported"
                statusAt={r(332.9)}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {STATUS.map((s) => (
                <Panel key={s.label} delay={r(s.t)} width={620} padding={24} accent={s.color}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{s.label}</span>
                    <span style={{ ...chip(s.color), fontSize: 20, color: s.color }}>
                      <Icon name={s.icon} size={22} color={s.color} />
                      {s.state}
                    </span>
                  </div>
                </Panel>
              ))}
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(340.8)} to={r(347.0)}>
        <div
          style={{
            position: "relative",
            width: 1500,
            height: 680,
            borderRadius: 28,
            border: `2px dashed ${C.gray}`,
            opacity: outer,
          }}
        >
          <div style={{ position: "absolute", left: 40, top: 30, ...mono, fontSize: 24 }}>every forecasting system</div>
          <div style={{ position: "absolute", right: 50, top: 120, display: "flex", flexDirection: "column", gap: 22, alignItems: "flex-end" }}>
            {OUTSIDE.map((o) => (
              <span key={o} style={{ ...chip(C.gray), color: C.gray, background: "transparent" }}>
                {o} · not ranked
              </span>
            ))}
          </div>
        </div>
        <div style={{ position: "absolute", left: 300, top: 290 }}>
          <Panel delay={r(341.6)} width={720} padding={44} accent={C.neon} active>
            <span style={{ ...mono, color: C.neon }}>pre-trained · zero-shot</span>
            <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 30 }}>
              <Crown size={84} at={r(342.6)} />
              <span style={{ fontFamily: F.bold, fontSize: 60, color: C.white }}>
                Timestral <span style={{ color: C.neon }}>#1</span>
              </span>
            </div>
            <span style={{ ...mono, fontSize: 20, marginTop: 26 }}>83 · 35 · 37 entries</span>
          </Panel>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── RunItYourself ───────────────────────────────────────────────

const OptionCard: React.FC<{ at: number; mark: React.ReactNode; title: string; children?: React.ReactNode }> = ({
  at,
  mark,
  title,
  children,
}) => (
  <Panel delay={at} width={500} padding={38} accent={C.neon}>
    <div style={{ height: 80, display: "flex", alignItems: "center" }}>{mark}</div>
    <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, marginTop: 18 }}>{title}</span>
    <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 24, alignItems: "flex-start" }}>
      {children}
    </div>
  </Panel>
);

/** Where to get it, under what licence, and how to run it on private data. */
export const RunItYourself: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <Kicker delay={r(347.0)}>run it yourself</Kicker>
        <div style={{ display: "flex", gap: 44, alignItems: "stretch" }}>
          <OptionCard at={r(347.6)} title="GitHub repository" mark={<Mark name="github" size={72} delay={r(347.6)} />}>
            <Reveal delay={r(348.9)} y={8}>
              <span style={chip(C.teal)}>
                <Icon name="database" size={22} color={C.neon} />
                your own data
              </span>
            </Reveal>
          </OptionCard>
          <OptionCard
            at={r(350.5)}
            title="Licence"
            mark={
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 16,
                  border: `1.5px solid ${C.neon}88`,
                  background: `${C.neon}14`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="file" size={42} color={C.neon} />
              </div>
            }
          >
            <Reveal delay={r(351.5)} y={8}>
              <span style={{ ...chip(C.neon), fontSize: 26 }}>Modified MIT</span>
            </Reveal>
          </OptionCard>
          <OptionCard at={r(352.6)} title="Mistral Forge" mark={<Mark name="mistralai" size={72} delay={r(352.6)} />}>
            <Reveal delay={r(353.8)} y={8}>
              <span style={chip(C.teal)}>
                <Icon name="sliders" size={22} color={C.neon} />
                fine-tune · private data
              </span>
            </Reveal>
            <Reveal delay={r(355.5)} y={8}>
              <span style={chip(C.neon)}>
                <Icon name="lock" size={22} color={C.neon} />
                air-gapped
              </span>
            </Reveal>
          </OptionCard>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── TopOfAllThree ───────────────────────────────────────────────

/** The close: the smallest entry on top of all three boards, crowns back on. */
export const TopOfAllThree: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
        <Reveal delay={r(357.5)} y={14}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 120,
              lineHeight: 1,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
            }}
          >
            209M
          </div>
        </Reveal>
        <Boards delay={r(357.6)} stagger={4} leadAt={r(357.0)} leadStagger={0} crownAt={r(360.4)} />
      </div>
    </AbsoluteFill>
  );
};
