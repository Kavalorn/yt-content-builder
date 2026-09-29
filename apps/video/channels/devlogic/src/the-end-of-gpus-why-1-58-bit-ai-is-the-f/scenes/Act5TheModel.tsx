import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const stack: React.CSSProperties = {
  flexDirection: "column",
  justifyContent: "center",
};

/** The paper becomes a file you can download. */
export const TwoBFourT: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <Kicker delay={at(414.2)}>from paper to weights</Kicker>
      <div style={{ height: 34 }} />
      <Title delay={at(414.7)} size={106} accent={C.neon}>
        BitNet b1.58 2B4T
      </Title>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", gap: 36 }}>
        <FeatureCard
          icon={<Icon name="cpu" size={38} color={C.neon} />}
          title="parameters"
          value="2B"
          sub="Microsoft Research"
          delay={at(423.4)}
          width={420}
        />
        <FeatureCard
          icon={<Icon name="sparkle" size={38} color={C.neon} />}
          title="precision"
          value="1.58-bit"
          sub="native — trained this way, not converted"
          delay={at(425.4)}
          width={420}
        />
        <FeatureCard
          icon={<Icon name="unlock" size={38} color={C.neon} />}
          title="weights"
          value="open"
          sub="first at this scale"
          delay={at(427.6)}
          width={420}
        />
      </div>
    </AbsoluteFill>
  );
};

/** What the second half of the name means. */
export const FourTrillionTokens: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 120 }}>
      <Reveal delay={at(432.0)} y={16}>
        <div style={{ display: "flex", gap: 20, fontFamily: F.mono, fontSize: 34 }}>
          <span style={{ color: C.gray }}>2B = parameters</span>
          <span style={{ color: `${C.gray}55` }}>·</span>
          <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>
            4T = tokens
          </span>
        </div>
      </Reveal>

      <div style={{ height: 44 }} />

      <StatCard
        value={<CountUp to={4} delay={at(433.0)} duration={34} suffix="T" />}
        label="tokens of pre-training"
        delay={at(432.8)}
        size={200}
      />

      <div style={{ height: 54 }} />

      <ChipRow
        items={["web crawl", "educational data", "synthetic math"]}
        delay={at(435.8)}
        stagger={36}
        size={28}
      />
    </AbsoluteFill>
  );
};

/** The assumption, then the scoreboard that broke it. */
export const Benchmarks: SceneComponent = ({ start }) => {
  const at = rel(start);
  const bt = rel(448.03);
  const frame = useCurrentFrame();

  const cut = interpolate(frame, [at(444.6), at(445.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(448.03)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 46 }}>
          <Kicker delay={at(441.2)} accent={C.danger}>
            the assumption everyone shipped with
          </Kicker>
          <div style={{ position: "relative" }}>
            <Reveal delay={at(441.6)} y={18}>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 62,
                  color: C.white,
                  whiteSpace: "nowrap",
                }}
              >
                high precision → high reasoning
              </span>
            </Reveal>
            <div
              style={{
                position: "absolute",
                left: -14,
                right: -14,
                top: "52%",
                height: 5,
                borderRadius: 3,
                background: C.danger,
                boxShadow: glow(C.danger, 0.9),
                transformOrigin: "left center",
                scale: `${cut} 1`,
              }}
            />
          </div>
        </div>
      </Beat>

      <Beat from={at(448.03)} duration={at(463.97) - at(448.03)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 46 }}>
          <ChipRow
            items={["logical analysis", "common sense"]}
            delay={bt(448.6)}
            stagger={30}
            size={27}
          />
          <div style={{ display: "flex", gap: 36 }}>
            {[
              { name: "ARC-Challenge", at: 457.2 },
              { name: "PIQA", at: 458.8 },
              { name: "WinoGrande", at: 460.4 },
            ].map((b) => (
              <FeatureCard
                key={b.name}
                icon={<Icon name="target" size={36} color={C.neon} />}
                title={b.name}
                value="#1"
                sub="among models up to 3B parameters"
                delay={bt(b.at)}
                width={400}
                active
              />
            ))}
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** One benchmark where the gap is a number, and two names under it. */
export const Gsm8k: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <Kicker delay={at(464.3)}>GSM8K · grade-school maths</Kicker>
      <div style={{ height: 30 }} />
      <StatCard
        value={
          <CountUp to={58.38} delay={at(464.8)} duration={40} decimals={2} suffix="%" />
        }
        label="BitNet b1.58 2B4T"
        delay={at(464.6)}
        size={168}
      />

      <div style={{ height: 56 }} />

      {[
        { name: "SmolLM2 1.7B", at: 470.8 },
        { name: "MiniCPM 2B", at: 472.2 },
      ].map((m) => (
        <Reveal
          key={m.name}
          delay={at(m.at)}
          y={0}
          x={-30}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            marginBottom: 20,
          }}
        >
          <svg width={26} height={26} viewBox="0 0 24 24" fill="none">
            <path
              d="M12 4 v14 M6 13 l6 6 6-6"
              stroke={C.gray}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span style={{ fontFamily: F.regular, fontSize: 40, color: C.gray }}>
            {m.name}
          </span>
        </Reveal>
      ))}

      <div style={{ height: 14 }} />
      <Chip delay={at(474.0)} accent={C.qwen} size={25}>
        larger · denser · full precision
      </Chip>
    </AbsoluteFill>
  );
};

/** Two columns: the one that did not move, and the one that fell through. */
export const NoDegradation: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 90 }}>
        <Reveal delay={at(477.2)} y={20}>
          <div style={{ ...card(C.neon), width: 620 }}>
            <Icon name="check" size={54} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
              cognition
            </span>
            <div
              style={{
                width: 420,
                height: 4,
                borderRadius: 2,
                background: C.neon,
                boxShadow: glow(C.neon, 0.7),
              }}
            />
            <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
              flat, against dense models its own size
            </span>
          </div>
        </Reveal>

        <Reveal delay={at(481.6)} y={20}>
          <div style={{ ...card(C.neon), width: 620 }}>
            <div style={{ display: "flex", gap: 30 }}>
              <Falling label="memory" />
              <Falling label="energy" />
            </div>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
              deployment
            </span>
            <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
              every physical cost, at once
            </span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const card = (tone: string): React.CSSProperties => ({
  padding: 46,
  borderRadius: 24,
  border: `1px solid ${tone}55`,
  background: `${tone}0A`,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 26,
});

const Falling: React.FC<{ label: string }> = ({ label }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 10,
    }}
  >
    <svg width={54} height={54} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3 v15 M5 12 l7 7 7-7"
        stroke={C.neon}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
    <span style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>
      {label}
    </span>
  </div>
);

/** The two numbers that decide where a model can run. */
export const DeploymentCost: SceneComponent = ({ start }) => {
  const at = rel(start);
  const ct = rel(499.29);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(499.29)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 44 }}>
          <Kicker delay={at(487.2)}>weights in memory · embeddings excluded</Kicker>
          <BarCompare
            items={[
              {
                label: "BitNet b1.58 2B4T",
                value: 0.4,
                display: "0.4 GB",
                accent: C.neon,
              },
              {
                label: "MiniCPM 2B",
                value: 4.8,
                display: "4.8 GB",
                accent: C.qwen,
              },
            ]}
            max={4.8}
            delays={[at(487.8), at(494.6)]}
            width={1180}
            barHeight={72}
          />
          <Reveal delay={at(496.8)} y={14}>
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 54,
                color: C.neon,
                textShadow: textGlow(C.neon, 1),
              }}
            >
              12 ×
            </span>
          </Reveal>
        </div>
      </Beat>

      <Beat from={at(499.29)} duration={at(512.26) - at(499.29)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 54 }}>
          <StatCard
            value={
              <CountUp
                to={0.028}
                delay={ct(500.2)}
                duration={34}
                decimals={3}
                suffix=" J"
              />
            }
            label="to generate one token"
            delay={ct(500.0)}
            size={168}
          />
          <RangeBand delay={ct(506.6)} />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 10× to 20×: a span, drawn as a span, because the source gives a span. */
const RangeBand: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();
  const width = 1080;
  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const grow = interpolate(frame, [delay + 8, delay + 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const max = 25;
  const x = (v: number) => (v / max) * width;

  return (
    <div style={{ width, opacity: appear }}>
      <div
        style={{
          position: "relative",
          height: 34,
          borderRadius: 8,
          background: C.panel,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: x(10),
            width: (x(20) - x(10)) * grow,
            top: 0,
            bottom: 0,
            background: `linear-gradient(90deg, ${C.neon}cc, ${C.neon}66)`,
            boxShadow: glow(C.neon, 0.6),
          }}
        />
      </div>
      <div
        style={{
          position: "relative",
          height: 40,
          marginTop: 12,
          fontFamily: F.mono,
          fontSize: 26,
          color: C.neon,
        }}
      >
        <span style={{ position: "absolute", left: x(10) - 20 }}>10 ×</span>
        <span style={{ position: "absolute", left: x(20) - 20 }}>20 ×</span>
      </div>
      <div
        style={{
          fontFamily: F.regular,
          fontSize: 26,
          color: C.gray,
          marginTop: 6,
        }}
      >
        less energy than the same job on a standard model
      </div>
    </div>
  );
};
