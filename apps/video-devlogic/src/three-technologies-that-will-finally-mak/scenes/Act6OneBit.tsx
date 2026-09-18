import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BitWidth } from "../../shared/BitWidth";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Chip } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Terminal } from "../../shared/Terminal";
import { TernaryGrid } from "../../shared/TernaryGrid";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, END_2027, NOW } from "../components/calendar";
import { ShiftRail } from "../components/Shifts";
import { rel, type SceneComponent } from "../timeline";

const column: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 46,
};

/**
 * The multiply, and the moment it is taken away. The operator is drawn at
 * headline size because the entire act is an argument about one symbol.
 */
const MultiplyGlyph: React.FC<{ delay: number; struckAt?: number }> = ({
  delay,
  struckAt,
}) => {
  const frame = useCurrentFrame();
  const strike =
    struckAt === undefined
      ? 0
      : interpolate(frame, [struckAt, struckAt + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  return (
    <Reveal delay={delay} y={20}>
      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <span style={{ fontFamily: F.mono, fontSize: 120, color: C.white }}>w</span>
        <span style={{ position: "relative", display: "inline-flex" }}>
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 120,
              color: strike > 0.4 ? C.danger : C.qwen,
              textShadow: textGlow(strike > 0.4 ? C.danger : C.qwen, 1.2),
            }}
          >
            ×
          </span>
          {strike > 0 ? (
            <span
              style={{
                position: "absolute",
                left: 0,
                top: "48%",
                height: 8,
                width: `${strike * 100}%`,
                borderRadius: 4,
                background: C.danger,
                boxShadow: `0 0 18px ${C.danger}`,
              }}
            />
          ) : null}
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 120, color: C.white }}>x</span>
      </div>
    </Reveal>
  );
};

/** One arithmetic rule, written the way the hardware executes it. */
const RuleCard: React.FC<{
  weight: string;
  op: string;
  tone: string;
  delay: number;
}> = ({ weight, op, tone, delay }) => (
  <Reveal delay={delay} y={22}>
    <div
      style={{
        width: 400,
        padding: "38px 30px",
        borderRadius: 22,
        background: `${tone}0F`,
        border: `1px solid ${tone}66`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 22,
      }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 82,
          color: tone,
          textShadow: textGlow(tone, 1),
        }}
      >
        {weight}
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 34, color: C.white, letterSpacing: 2 }}>
        {op}
      </div>
    </div>
  </Reveal>
);

/** Shift three, stated as the size of one weight. */
export const OneBitArrives: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <BitWidth
          cell={46}
          gap={6}
          labelWidth={230}
          dim
          delay={at(396.8)}
          label="one weight, today"
          total="16 bits"
          fields={[{ bits: 16 }]}
        />
        <BitWidth
          cell={46}
          gap={6}
          labelWidth={230}
          delay={at(398.7)}
          label="one weight, here"
          total="1.58 bits"
          fields={[{ bits: 1.58 }]}
        />
      </div>
      <div style={{ ...column, gap: 22 }}>
        <Title delay={at(401.5)} size={84}>
          BitNet b1.58
        </Title>
        <Sub delay={at(402.6)} size={34}>
          trained this way from the start · not a compressed copy of a bigger model
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

/** What a weight normally is, and what that costs to use. */
export const FloatingPoint: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(411.27)}>
        <div style={{ ...column, alignItems: "flex-start", gap: 40 }}>
          <Kicker delay={at(406.3)}>How a weight is normally stored</Kicker>
          <BitWidth
            label="FP32"
            dim
            cell={26}
            delay={at(406.7)}
            fields={[
              { label: "sign", bits: 1 },
              { label: "exponent", bits: 8 },
              { label: "mantissa", bits: 23 },
            ]}
          />
          <BitWidth
            label="FP16"
            cell={26}
            delay={at(408.4)}
            fields={[
              { label: "sign", bits: 1 },
              { label: "exponent", bits: 5 },
              { label: "mantissa", bits: 10 },
            ]}
            note="and every one of them has to be multiplied by an activation"
          />
        </div>
      </Phase>

      <Phase from={at(411.27)} to={at(417.77)}>
        <div style={{ ...column, gap: 50 }}>
          <MultiplyGlyph delay={at(411.6)} />
          <Chip delay={at(413.4)} size={34} accent={C.danger}>
            this is the operation tensor cores exist for
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The alphabet a BitNet weight is allowed to use. */
export const TernaryWeights: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(427.83)}>
        <TernaryGrid
          rows={8}
          cols={16}
          cell={54}
          gap={9}
          zeros={0.32}
          delay={at(418.2)}
          stagger={0.5}
          label="every weight in the network"
          note="three symbols · nothing between them"
          noteAt={at(423.4)}
        />
      </Phase>

      <Phase from={at(427.83)} to={at(431.97)}>
        <div style={{ ...column, gap: 50 }}>
          <MultiplyGlyph delay={at(428.0)} struckAt={at(428.6)} />
          <Chip delay={at(429.6)} size={34}>
            no floating-point multiplier in the inner loop
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The three rules that replace it. */
export const AddSubtractSkip: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 54 }}>
      <div style={{ display: "flex", gap: 44 }}>
        <RuleCard weight="+1" op="acc += x" tone={C.neon} delay={at(432.3)} />
        <RuleCard weight="−1" op="acc −= x" tone={C.teal} delay={at(436.4)} />
        <RuleCard weight="0" op="nothing happens" tone={C.gray} delay={at(439.3)} />
      </div>
      <Sub delay={at(441.0)} size={32}>
        three integer cases · no multiplier touched in any of them
      </Sub>
    </AbsoluteFill>
  );
};

/** What the three cases are worth, in energy and then in gigabytes. */
export const SeventyTimesLess: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(448.31)}>
        <div style={column}>
          <Kicker delay={at(442.8)}>Energy per matrix operation</Kicker>
          <BarCompare
            width={1240}
            barHeight={68}
            delays={[at(443.2), at(444.8)]}
            items={[
              {
                label: "floating-point multiply–accumulate",
                value: 70,
                display: "70×",
                accent: C.danger,
              },
              { label: "integer add or subtract", value: 1, display: "1×", accent: C.neon },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(448.31)} to={at(451.61)}>
        <StatCard
          size={210}
          delay={at(448.6)}
          label="memory the same model needs"
          value="−90%"
        />
      </Phase>

      <Phase from={at(451.61)} to={at(457.75)}>
        <div style={column}>
          <Kicker delay={at(451.9)}>A 2B parameter model on disk and in memory</Kicker>
          <BarCompare
            width={1240}
            barHeight={68}
            delays={[at(452.2), at(453.8)]}
            items={[
              {
                label: "16-bit weights",
                value: 6000,
                display: "6 GB",
                accent: C.danger,
              },
              { label: "ternary weights", value: 400, display: "400 MB", accent: C.neon },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The same picture as the scrap card in act 2, at thirteen times the speed. */
export const FortyTokens: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(463.55)}>
        <div style={{ ...column, alignItems: "flex-start", width: 1480, gap: 34 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
            <Kicker delay={at(458.0)}>Single-board computer · CPU only</Kicker>
            <span style={{ fontFamily: F.mono, fontSize: 32, color: C.neon, letterSpacing: 2 }}>
              40 tok/s
            </span>
          </div>
          <TokenStream
            width={1480}
            size={32}
            emitAt={at(458.4)}
            emitEvery={2}
            tokens={[
              "The",
              "weights",
              "are",
              "three",
              "symbols",
              "wide",
              ",",
              "so",
              "a",
              "plain",
              "processor",
              "can",
              "walk",
              "the",
              "whole",
              "network",
              "with",
              "additions",
              "and",
              "keep",
              "up",
              "with",
              "how",
              "fast",
              "you",
              "can",
              "read",
              "the",
              "answer",
              ".",
            ]}
          />
          <Chip delay={at(461.0)} size={30} accent={C.gray}>
            the 2016 server card managed three
          </Chip>
        </div>
      </Phase>

      <Phase from={at(463.55)} to={at(469.05)}>
        <div style={{ ...column, gap: 30 }}>
          <StepLadder
            width={980}
            height={360}
            delays={[at(464.0), at(465.0), at(466.0)]}
            steps={[
              { label: "2B", sub: "weights you can download" },
              { label: "7B", sub: "reported" },
              { label: "70B", sub: "scaling study", accent: C.qwen },
            ]}
          />
          <Chip delay={at(467.2)} size={30} accent={C.qwen}>
            a result on paper, not a release
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Two curves arriving at the same time, and what that leaves you needing. */
export const TheConvergence: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(475.09)}>
        <div style={{ ...column, gap: 30 }}>
          <GpuBoard
            width={900}
            accent={C.gray}
            memAccent={C.gray}
            sub="a very fast floating-point multiplier, and the memory to feed it"
            struck
            struckAt={at(470.4)}
            delay={at(469.4)}
          />
          <Chip delay={at(472.6)} size={32} accent={C.danger}>
            an inner loop that never multiplies does not need this
          </Chip>
        </div>
      </Phase>

      <Phase from={at(475.09)} to={at(479.59)}>
        <div style={column}>
          <CalendarStrip
            from={CAL_FROM}
            months={CAL_MONTHS}
            width={1480}
            delay={at(475.3)}
            filled={NOW}
            spans={[
              { from: 8, to: END_2027, label: "the squeeze", color: C.danger, delay: at(475.4) },
            ]}
            marks={[
              { at: NOW, label: "now", strong: true, delay: at(475.5) },
              {
                at: END_2027,
                label: "supply catches up",
                sub: "2028",
                color: C.neon,
                below: true,
                delay: at(476.2),
              },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(479.59)} to={at(485.29)}>
        <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
          <FeatureCard
            width={520}
            delay={at(479.9)}
            icon={<Icon name="dollar" size={54} color={C.neon} />}
            title="Memory stops being scarce"
            sub="the cost floor under every card comes down"
          />
          <span style={{ fontFamily: F.bold, fontSize: 72, color: C.gray }}>+</span>
          <FeatureCard
            width={520}
            delay={at(481.6)}
            icon={<Icon name="cpu" size={54} color={C.neon} />}
            title="Weights stop needing multipliers"
            sub="a standard processor becomes enough"
          />
        </div>
      </Phase>

      <Phase from={at(485.29)} to={at(490.59)}>
        <div style={{ ...column, gap: 60 }}>
          <ShiftRail done={[0, 1, 2]} delay={at(485.6)} stagger={7} />
          <Chip delay={at(487.4)} size={34}>
            all three arrive inside the same window
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What is left to do, and the question for the comments. */
export const Close: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(495.15)}>
        <Terminal
          width={1080}
          fontSize={30}
          delay={at(490.9)}
          typeAt={at(491.3)}
          cps={26}
          title="your own machine"
          lines={[
            "serve --model 70b-ternary --ctx 32k",
            "loaded into unified memory · 40 GB",
            "ready on 127.0.0.1:8080",
          ]}
        />
      </Phase>

      <Phase from={at(495.15)} to={at(499.95)}>
        <div style={{ ...column, gap: 40 }}>
          <Icon name="users" size={92} color={C.neon} />
          <div
            style={{
              width: 1120,
              padding: "34px 40px",
              borderRadius: 18,
              background: `${C.panel}66`,
              border: `1px solid ${C.neon}55`,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <span style={{ fontFamily: F.regular, fontSize: 40, color: C.gray }}>
              the first model you would run locally…
            </span>
            <span
              style={{
                width: 3,
                height: 44,
                background: C.neon,
                boxShadow: `0 0 14px ${C.neon}`,
                opacity: 0.9,
              }}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
