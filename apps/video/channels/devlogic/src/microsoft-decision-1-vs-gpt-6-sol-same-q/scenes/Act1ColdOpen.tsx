import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { DecisionCard } from "../../shared/DecisionCard";
import { Icon, type IconName } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SortBins } from "../../shared/SortBins";
import { CountUp } from "../../shared/Stat";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker, Mono, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Arrow } from "../components/Arrow";
import { Mark } from "../components/Brand";
import { FeedbackWall } from "../components/FeedbackWall";
import { StreamText } from "../components/StreamText";
import { StrikeChip } from "../components/StrikeChip";
import { THEMES } from "../components/themes";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The unsorted pile, drawn as a stack of cards with a running tally. */
const Pile: React.FC<{ delay: number; sorted?: React.ReactNode }> = ({ delay, sorted = "0" }) => (
  <Reveal delay={delay} y={-16}>
    <div style={{ position: "relative", width: 700, height: 200 }}>
      {[2, 1].map((k) => (
        <div
          key={k}
          style={{
            position: "absolute",
            inset: 0,
            translate: `${k * 14}px ${k * -12}px`,
            borderRadius: 20,
            background: "rgba(42,50,58,0.55)",
            border: `1px solid ${C.gray}33`,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 20,
          background: "rgba(42,50,58,0.95)",
          border: `1px solid ${C.neon}55`,
          boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: F.display, fontSize: 84, color: C.white, lineHeight: 1 }}>
            10,000+
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
              marginTop: 10,
            }}
          >
            pieces of feedback
          </div>
        </div>
        <div style={{ width: 1, height: 120, background: `${C.gray}44` }} />
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: F.display, fontSize: 84, color: C.neon, lineHeight: 1 }}>
            {sorted}
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
              marginTop: 10,
            }}
          >
            sorted
          </div>
        </div>
      </div>
    </div>
  </Reveal>
);

// ─────────────────────────────────────────────────────────────────────────────
// 0.00 — Ten thousand pieces of player feedback … sorted into fixed themes.
// ─────────────────────────────────────────────────────────────────────────────
export const FeedbackFlood: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sortPhase = r(9.04);
  const wallDim = interpolate(frame, [sortPhase, sortPhase + 18], [1, 0.14], clamp);

  return (
    <AbsoluteFill>
      <FeedbackWall
        delay={2}
        spread={64}
        dim={wallDim}
        focus={[
          { src: "steam", at: r(3.2) },
          { src: "survey", at: r(4.3) },
          { src: "x", at: r(5.4) },
        ]}
      />

      <Phase from={0} to={sortPhase + 6}>
        <Reveal delay={4} y={24}>
          <div
            style={{
              padding: "52px 90px 48px",
              borderRadius: 30,
              background: "rgba(14,17,21,0.9)",
              border: `1px solid ${C.neon}66`,
              boxShadow: `0 30px 80px rgba(0,0,0,0.6), ${glow(C.neon, 0.7)}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 22,
            }}
          >
            <div
              style={{
                fontFamily: F.display,
                fontSize: 210,
                lineHeight: 1,
                color: C.white,
                textShadow: textGlow(C.neon, 1.2),
              }}
            >
              <CountUp to={10000} delay={6} duration={54} group />
            </div>
            <Mono size={24} delay={10} style={{ letterSpacing: 6, textTransform: "uppercase" }}>
              player feedback
            </Mono>
            <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
              <Chip delay={r(3.2)} size={26}>Steam reviews</Chip>
              <Chip delay={r(4.3)} size={26}>Survey answers</Chip>
              <Chip delay={r(5.4)} size={26}>Posts on X</Chip>
            </div>
            <div style={{ display: "flex", gap: 16 }}>
              <Chip delay={r(7.0)} size={24} accent={C.teal}>games</Chip>
              <Chip delay={r(7.6)} size={24} accent={C.teal}>launches</Chip>
              <Chip delay={r(8.2)} size={24} accent={C.teal}>streams</Chip>
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={sortPhase} to={r(14.76)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
          <Kicker delay={sortPhase + 4}>Xbox Research</Kicker>
          <div style={{ position: "relative", width: 1560, height: 650 }}>
            <SortBins
              bins={THEMES}
              items={[]}
              binsAt={r(11.3)}
              locked
              lockAt={r(13.1)}
              height={650}
            />
            <div style={{ position: "absolute", left: 1560 / 2 - 350, top: 30 }}>
              <Pile delay={sortPhase + 8} />
            </div>
          </div>
          <Mono size={18} delay={r(11.8)}>example themes · fixed in advance</Mono>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 14.76 — The obvious move: a big language model, a prompt per review, a bill.
// ─────────────────────────────────────────────────────────────────────────────
const PARAGRAPH =
  "Sure! After carefully reading this review, the player seems frustrated by how long it takes to find a match. This most closely fits the matchmaking side of connectivity, although it could also point to server performance, so I would lean towards…";

export const ObviousMove: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const promptAt = r(18.62);
  const pending = 0.5 + 0.5 * Math.abs(Math.sin(frame / 7));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        {/* left slot: the pile, then the prompt it becomes */}
        <div style={{ position: "relative", width: 500, height: 420 }}>
          <Phase from={0} to={promptAt + 4} fade={6}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              {[0, 1, 2].map((k) => (
                <Reveal key={k} delay={4 + k * 4} y={16}>
                  <div
                    style={{
                      width: 420,
                      padding: "18px 24px",
                      borderRadius: 16,
                      background: "rgba(42,50,58,0.85)",
                      border: `1px solid ${C.gray}33`,
                      fontFamily: F.regular,
                      fontSize: 24,
                      color: C.white,
                    }}
                  >
                    {["“Matchmaking takes forever.”", "“Loved the new map.”", "“Menus are confusing.”"][k]}
                  </div>
                </Reveal>
              ))}
              <Mono size={20} delay={16}>× 10,000</Mono>
            </div>
          </Phase>
          <Phase from={promptAt} to={r(25.42)} fade={6}>
            <Panel width={500} accent={C.qwen} padding={30} delay={promptAt}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 2,
                  color: C.gray,
                  textTransform: "uppercase",
                }}
              >
                <span>prompt</span>
                <span style={{ color: C.qwen }}>
                  #<CountUp from={1} to={10000} delay={promptAt + 10} duration={r(25.42) - promptAt - 10} group />
                </span>
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 22, lineHeight: 1.5, color: C.white, marginTop: 14 }}>
                Read this player review and tell me which theme it belongs to. Explain your reasoning.
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 22, lineHeight: 1.5, color: C.qwen, marginTop: 12 }}>
                Review: “Matchmaking takes forever.”
              </div>
            </Panel>
          </Phase>
        </div>

        <Arrow delay={8} color={C.qwen} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
          <VoiceOrb accent={C.qwen} size={260} delay={2} speed={0.7} />
          <Title size={44} delay={8}>Big LLM</Title>
        </div>

        <Arrow delay={r(20.3)} color={C.qwen} />

        <div style={{ position: "relative", width: 560, height: 420 }}>
          <Reveal delay={r(20.3)} y={20}>
            <Panel width={560} accent={C.qwen} padding={30}>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 2,
                  color: C.gray,
                  textTransform: "uppercase",
                }}
              >
                response
              </div>
              <div style={{ marginTop: 12 }}>
                <StreamText
                  text={PARAGRAPH}
                  at={r(20.7)}
                  every={2}
                  size={24}
                  meter={(w) => (
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <Icon name="dollar" size={26} color={C.qwen} />
                      <span style={{ fontFamily: F.mono, fontSize: 22, color: C.qwen }}>
                        {Math.round(w * 1.35)} output tokens billed
                      </span>
                    </div>
                  )}
                />
              </div>
            </Panel>
          </Reveal>
        </div>
      </div>

      {/* the invoice nobody has seen yet */}
      <div style={{ position: "absolute", right: 150, bottom: 70 }}>
        <Reveal delay={r(23.2)} y={30}>
          <div
            style={{
              width: 420,
              padding: "22px 28px",
              borderRadius: 18,
              background: "#F4F6F8",
              boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
              display: "flex",
              alignItems: "center",
              gap: 20,
              rotate: "-2deg",
            }}
          >
            <Icon name="file" size={46} color={C.bg} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: "#55606A" }}>
                INVOICE · AMOUNT DUE
              </div>
              <div
                style={{
                  marginTop: 10,
                  height: 26,
                  width: "80%",
                  borderRadius: 6,
                  background: C.bg,
                  opacity: pending,
                }}
              />
            </div>
            <Icon name="clock" size={36} color={C.bg} />
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 25.42 — They tried something else: Microsoft-Decision-1.
// ─────────────────────────────────────────────────────────────────────────────
export const SomethingElse: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const reveal = r(26.94);
  const fadeBig = interpolate(frame, [r(25.7), r(26.6)], [1, 0.25], clamp);
  const slot = interpolate(frame, [r(25.8), r(26.2), reveal, reveal + 6], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 150 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 22,
            opacity: fadeBig,
          }}
        >
          <VoiceOrb accent={C.qwen} size={300} speed={0.5} />
          <Title size={44}>Big LLM</Title>
        </div>

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 30,
            width: 960,
          }}
        >
          <div style={{ position: "relative", width: 170, height: 170 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 999,
                border: `3px dashed ${C.gray}88`,
                opacity: slot,
              }}
            />
            <div style={{ position: "absolute", inset: 10 }}>
              <VoiceOrb accent={C.neon} size={150} delay={reveal} speed={1.4} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Mark name="microsoft" size={72} delay={reveal + 4} />
            <Title size={74} delay={reveal + 6} accent={C.neon}>
              Microsoft-Decision-1
            </Title>
          </div>
          <Mono size={24} delay={r(28.9)} style={{ letterSpacing: 4, textTransform: "uppercase" }}>
            new model · Microsoft
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 31.52 — The result: competitive quality, 14× faster, 200× cheaper.
// ─────────────────────────────────────────────────────────────────────────────
const ResultCard: React.FC<{
  delay: number;
  icon: IconName;
  title: string;
  value: React.ReactNode;
  valueSize?: number;
  sub: string;
  mark?: React.ReactNode;
}> = ({ delay, icon, title, value, valueSize = 120, sub, mark }) => (
  <Panel width={500} height={430} delay={delay} padding={44} style={{ gap: 18 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <Icon name={icon} size={42} color={C.neon} />
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        {title}
      </span>
    </div>
    <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 18 }}>
      {mark}
      <div
        style={{
          fontFamily: F.display,
          fontSize: valueSize,
          lineHeight: 1,
          color: C.neon,
          textShadow: textGlow(C.neon, 1.1),
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </div>
    </div>
    <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{sub}</div>
  </Panel>
);

export const TheResult: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Kicker delay={2}>Xbox Research · internal test</Kicker>
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <ResultCard
          delay={r(32.1)}
          icon="target"
          title="Quality"
          value="GPT-6 Sol"
          valueSize={66}
          mark={<Mark name="openai" size={62} delay={r(32.1) + 6} />}
          sub="competitive"
        />
        <ResultCard
          delay={r(34.6)}
          icon="bolt"
          title="Speed"
          value={<CountUp from={1} to={14} prefix=">" suffix="×" delay={r(34.6) + 4} duration={20} />}
          sub="faster"
        />
        <ResultCard
          delay={r(36.26)}
          icon="dollar"
          title="Cost"
          value={<CountUp from={1} to={200} suffix="×" delay={r(36.26) + 4} duration={18} />}
          sub="cheaper"
        />
      </div>
      <Mono size={20} delay={r(32.6)}>Reported by Microsoft · Oct 9, 2026</Mono>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 38.02 — Not 20% off. Two hundred times. And what that unlocks.
// ─────────────────────────────────────────────────────────────────────────────
const CostCells: React.FC<{
  n: number;
  cols: number;
  cell: number;
  color: string;
  at: number;
  over: number;
}> = ({ n, cols, cell, color, at, over }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gap: 6 }}>
      {Array.from({ length: n }, (_, i) => {
        const t = at + (n > 1 ? (i / (n - 1)) * over : 0);
        const lit = interpolate(frame, [t, t + 4], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              width: cell,
              height: cell,
              borderRadius: 5,
              background: color,
              opacity: 0.1 + lit * 0.9,
              boxShadow: lit > 0.5 && n === 1 ? glow(color, 1) : "none",
            }}
          />
        );
      })}
    </div>
  );
};

export const TwoHundred: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(38.6), r(38.6) + 8], [0, 1], { ...clamp, easing: EASE });
  const grid = r(39.14);
  const daily = r(44.0);
  const runs = Math.round(interpolate(frame, [daily, daily + 24], [1, 90], clamp));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 90, alignItems: "center" }}>
        {/* left: the cost itself */}
        <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 820 }}>
          <Reveal delay={2} y={16}>
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div
                style={{
                  position: "relative",
                  padding: "10px 28px",
                  borderRadius: 12,
                  border: `2px dashed ${C.gray}`,
                  fontFamily: F.display,
                  fontSize: 56,
                  color: C.gray,
                  opacity: 1 - strike * 0.5,
                }}
              >
                −20%
                <div
                  style={{
                    position: "absolute",
                    left: -10,
                    right: -10,
                    top: "50%",
                    height: 5,
                    background: C.danger,
                    scale: `${strike} 1`,
                    transformOrigin: "left center",
                  }}
                />
              </div>
              <Mono size={22} delay={r(38.6)} color={C.danger}>
                not a discount
              </Mono>
            </div>
          </Reveal>

          <Reveal delay={grid} y={20}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <Mark name="openai" size={44} />
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>GPT-6 Sol</span>
                <span style={{ fontFamily: F.mono, fontSize: 22, color: C.qwen, marginLeft: "auto" }}>
                  200 units
                </span>
              </div>
              <CostCells n={200} cols={20} cell={34} color={C.qwen} at={grid + 4} over={16} />
            </div>
          </Reveal>

          <Reveal delay={grid + 8} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Mark name="microsoft" size={44} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Decision-1</span>
              <div style={{ marginLeft: 20 }}>
                <CostCells n={1} cols={1} cell={34} color={C.neon} at={grid + 14} over={0} />
              </div>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon, marginLeft: "auto" }}>
                1 unit
              </span>
            </div>
          </Reveal>
        </div>

        {/* right: what that unlocks */}
        <div style={{ display: "flex", flexDirection: "column", gap: 36, width: 760 }}>
          <Panel width={760} delay={r(40.48)} padding={36}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 3,
                  color: C.gray,
                  textTransform: "uppercase",
                }}
              >
                batch job · one quarter
              </span>
              <span style={{ fontFamily: F.bold, fontSize: 34, color: frame >= daily ? C.neon : C.white }}>
                {runs} {runs === 1 ? "run" : "runs"}
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(15, 1fr)",
                gap: 8,
                marginTop: 22,
              }}
            >
              {Array.from({ length: 90 }, (_, i) => {
                const on = i === 0 ? frame >= r(41.4) : frame >= daily + (i / 89) * 24;
                return (
                  <div
                    key={i}
                    style={{
                      height: 30,
                      borderRadius: 5,
                      background: on ? C.neon : `${C.gray}22`,
                      boxShadow: on && i === 0 ? glow(C.neon, 0.7) : "none",
                    }}
                  />
                );
              })}
            </div>
          </Panel>

          <ToggleRow
            label="AI feature"
            sub="shelved: cost per call"
            icon="sparkle"
            on={false}
            flipAt={r(48.1)}
            onColor={C.neon}
            width={760}
            delay={r(45.3)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 50.00 — It doesn't win by being bigger. It wins by doing less.
// ─────────────────────────────────────────────────────────────────────────────
const NotPanel: React.FC<{
  at: number;
  icon: IconName;
  label: string;
  children: React.ReactNode;
}> = ({ at, icon, label, children }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [at + 10, at + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={at} y={24}>
      <div
        style={{
          position: "relative",
          width: 470,
          height: 300,
          boxSizing: "border-box",
          padding: 32,
          borderRadius: 22,
          background: "rgba(42,50,58,0.75)",
          border: `1px solid ${C.gray}33`,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name={icon} size={34} color={C.gray} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{label}</span>
        </div>
        <div style={{ opacity: 1 - s * 0.7 }}>{children}</div>
        <div
          style={{
            position: "absolute",
            left: 24,
            right: 24,
            top: "54%",
            height: 6,
            borderRadius: 4,
            background: C.danger,
            boxShadow: glow(C.danger, 0.5),
            scale: `${s} 1`,
            transformOrigin: "left center",
          }}
        />
      </div>
    </Reveal>
  );
};

export const DoingLess: SceneComponent = ({ start }) => {
  const r = rel(start);
  const monoLine = (t: string, c: string = C.gray) => (
    <div style={{ fontFamily: F.mono, fontSize: 22, color: c, lineHeight: 1.6 }}>{t}</div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <StrikeChip icon="layers" label="Bigger" at={r(51.9)} strikeAt={r(53.0)} />
        <StrikeChip icon="sparkle" label="Smarter" at={r(52.6)} strikeAt={r(53.6)} />
        <Arrow delay={r(54.54)} color={C.neon} width={110} />
        <Reveal delay={r(54.9)} y={16}>
          <div
            style={{
              padding: "18px 40px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}18`,
              boxShadow: glow(C.neon, 0.9),
              fontFamily: F.bold,
              fontSize: 46,
              color: C.neon,
            }}
          >
            Does less
          </div>
        </Reveal>
      </div>

      <div style={{ display: "flex", gap: 36 }}>
        <NotPanel at={r(56.12)} icon="file" label="Writes">
          {[100, 92, 97, 84, 58].map((w, i) => (
            <div
              key={i}
              style={{
                width: `${w}%`,
                height: 12,
                borderRadius: 6,
                background: `${C.gray}55`,
                marginBottom: 14,
              }}
            />
          ))}
        </NotPanel>
        <NotPanel at={r(56.94)} icon="chat" label="Explains itself">
          {monoLine("because the player…")}
          {monoLine("which suggests that…")}
          {monoLine("in summary, I think…")}
        </NotPanel>
        <NotPanel at={r(58.34)} icon="sparkle" label="Thinks out loud">
          {monoLine("<think>", C.qwen)}
          {monoLine("step 1: consider…")}
          {monoLine("wait, actually…")}
        </NotPanel>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 59.96 — It reads your question, looks at the allowed answers, picks one.
// ─────────────────────────────────────────────────────────────────────────────
export const PicksOne: SceneComponent = ({ start }) => {
  const r = rel(start);
  const story = r(64.68);
  return (
    <AbsoluteFill>
      <Phase from={0} to={story + 6}>
        <DecisionCard
          width={1080}
          requestLabel="player review"
          kind="pick one"
          request="“Lag spikes every match since the patch.”"
          options={[
            { label: "Performance", p: 0.07 },
            { label: "Connectivity", p: 0.86 },
            { label: "Gameplay", p: 0.03 },
            { label: "Pricing", p: 0.01 },
            { label: "Bugs", p: 0.03 },
          ]}
          delay={2}
          optionsAt={r(61.5)}
          scoreAt={r(62.8)}
          pickAt={r(63.5)}
          note="returned: one label + one probability"
          noteAt={r(63.9)}
        />
      </Phase>

      <Phase from={story} to={r(70.75)}>
        <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
          <LayerStack
            label="your stack"
            width={1000}
            height={560}
            delay={story + 4}
            stagger={5}
            layers={[
              { label: "Product UI" },
              { label: "Agent workflow" },
              { label: "Decision calls", sub: "pick one · score it", accent: C.neon },
              { label: "Big LLM", sub: "writes, reasons", accent: C.qwen },
              { label: "Data & tools" },
            ]}
            highlight={[2]}
            highlightAt={r(68.3)}
            note="it fits here"
            noteAt={r(68.6)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
