import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BreakEven } from "../../shared/BreakEven";
import { ChapterCard } from "../../shared/ChapterCard";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { TokenMeter } from "../../shared/TokenMeter";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { ScenarioTracker } from "../components/ScenarioTracker";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const ChapterBatch: SceneComponent = () => (
  <ChapterCard index="03" kicker="Scenario" title="Volume" subtitle="when the tokens never stop" />
);

/**
 * Per-token billing as the pipe it is. A trickle of questions costs pennies;
 * the same pipe carrying a document backlog, then agents that never sleep,
 * turns the counter into a monthly invoice in the thousands.
 */
export const Metered: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(399.0)}>Cloud API</Kicker>
      <div style={{ height: 80 }} />
      <TokenMeter
        delay={at(399.2)}
        source={{ label: "Your workload", icon: "layers" }}
        meterLabel="billed per token"
        phases={[
          { at: at(400.0), rate: 0.8, bill: 0.6, caption: "a few questions a day" },
          { at: at(411.6), rate: 5, bill: 420, caption: "20,000 documents" },
          { at: at(416.4), rate: 16, bill: 4200, caption: "agents, around the clock" },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * The same buy-against-rent chart as act 2, at a workload where the lines
 * actually meet — then the pipe from the last scene again, flooded, with the
 * meter taken out.
 */
export const MathFlips: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(444.65)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 90 }}>
          <Kicker delay={at(430.0)}>Cumulative cost · heavy workload</Kicker>
          <BreakEven
            periods={6}
            xTicks={["today", "1", "2", "3", "4", "5", "6 months"]}
            max={27000}
            yTicks={[0, 10000, 20000]}
            width={1640}
            height={640}
            delay={at(430.2)}
            drawDuration={40}
            paths={[
              { label: "Cloud API", sub: "$4,200 / month", upfront: 0, perPeriod: 4200, color: C.white, at: at(430.6) },
              { label: "Local server", sub: "power only · $120 / mo", upfront: 10000, perPeriod: 120, color: C.neon, at: at(434.9) },
            ]}
            cross={{ a: 0, b: 1, label: "break-even · week 11", at: at(441.4), shade: true }}
          />
        </div>
      </Phase>

      <Phase from={at(444.65)} to={at(450.77) + 20}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 80 }}>
          <Kicker delay={at(444.8)}>Local server</Kicker>
          <TokenMeter
            delay={at(444.8)}
            source={{ label: "Your workload", icon: "layers" }}
            flatLabel="no meter"
            phases={[{ at: at(444.8), rate: 16, bill: 120, caption: "power, all month", metered: false }]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const MONTHS = 12;
const PAYBACK = 3;
/** Shapes for the variable bill: a busy workload's cloud invoice is not flat. */
const VARIABLE = [0.55, 0.7, 0.62, 0.9, 0.78, 1, 0.66, 0.84, 0.95, 0.72, 0.88, 0.8];

/**
 * A year of the server, month by month: three cells of paying it off, then
 * nine of tokens that cost nothing extra. Then the same year as two invoices
 * side by side — one that moves every month, one that does not.
 */
export const ThreeMonths: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const pay = interpolate(frame, [at(451.6), at(454.6)], [0, PAYBACK], clamp);
  const free = interpolate(frame, [at(458.4), at(461.4)], [0, MONTHS - PAYBACK], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(464.21)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={at(451.0)}>Year one of the server</Kicker>
          <div style={{ height: 30 }} />
          <div style={{ display: "flex", gap: 14 }}>
            {Array.from({ length: MONTHS }).map((_, i) => {
              const payFill = interpolate(pay, [i, i + 1], [0, 1], clamp);
              const freeFill = interpolate(free, [i - PAYBACK, i - PAYBACK + 1], [0, 1], clamp);
              const isPay = i < PAYBACK;
              const fill = isPay ? payFill : freeFill;
              const color = isPay ? C.qwen : C.neon;
              return (
                <Reveal key={i} delay={at(450.9) + i * 2} y={20}>
                  <div
                    style={{
                      width: 116,
                      height: 170,
                      borderRadius: 14,
                      border: `1.5px solid ${fill > 0.5 ? color : C.panel}`,
                      background: `${C.panel}88`,
                      position: "relative",
                      overflow: "hidden",
                      boxShadow: fill > 0.5 ? glow(color, 0.35) : undefined,
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: `${fill * 100}%`,
                        background: `${color}44`,
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "flex-end",
                        justifyContent: "center",
                        paddingBottom: 14,
                        fontFamily: F.mono,
                        fontSize: 24,
                        color: fill > 0.5 ? C.white : C.gray,
                      }}
                    >
                      M{i + 1}
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 14, width: MONTHS * 116 + (MONTHS - 1) * 14 }}>
            <Reveal delay={at(454.6)} style={{ width: PAYBACK * 116 + (PAYBACK - 1) * 14 }}>
              <div style={{ borderTop: `3px solid ${C.qwen}`, paddingTop: 14, textAlign: "center" }}>
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.qwen }}>paid off</span>
              </div>
            </Reveal>
            <Reveal delay={at(461.4)} style={{ flex: 1 }}>
              <div style={{ borderTop: `3px solid ${C.neon}`, paddingTop: 14, textAlign: "center" }}>
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>$0 per extra token</span>
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={at(464.21)} to={at(470.59) + 20}>
        <div style={{ display: "flex", gap: 100 }}>
          {[
            { label: "Variable cost", sub: "cloud invoice", color: C.qwen, values: VARIABLE, d: 464.4 },
            { label: "Fixed asset", sub: "local server", color: C.neon, values: VARIABLE.map(() => 0.32), d: 466.2 },
          ].map((p) => (
            <Reveal key={p.label} delay={at(p.d)} y={30}>
              <div
                style={{
                  width: 700,
                  padding: "40px 46px",
                  borderRadius: 26,
                  background: `${C.panel}aa`,
                  border: `1.5px solid ${p.color}77`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 30,
                }}
              >
                <div>
                  <div style={{ fontFamily: F.bold, fontSize: 48, color: p.color }}>{p.label}</div>
                  <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 6 }}>{p.sub}</div>
                </div>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 300 }}>
                  {p.values.map((v, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${v * 100}%`,
                        borderRadius: 6,
                        background: `${p.color}88`,
                        scale: `1 ${interpolate(frame, [at(p.d) + 6 + i * 2, at(p.d) + 20 + i * 2], [0, 1], {
                          ...clamp,
                          easing: EASE,
                        })}`,
                        transformOrigin: "bottom",
                      }}
                    />
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** All three cards open. */
export const Reckless: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ScenarioTracker delay={0} stagger={0} open={2} openAt={at(471.0)} />
    </AbsoluteFill>
  );
};
