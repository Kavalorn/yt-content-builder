import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BitWidth } from "../../shared/BitWidth";
import { ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { MemoryWall } from "../../shared/MemoryWall";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { StepLadder } from "../../shared/StepLadder";
import { TernaryGrid } from "../../shared/TernaryGrid";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CostTile } from "../components/CostCurve";
import { rel, type SceneComponent } from "../timeline";

const stack: React.CSSProperties = {
  flexDirection: "column",
  justifyContent: "center",
};

/**
 * The staircase the whole industry has been climbing. The treads are public
 * milestones, so the ladder is a record and not a forecast — `openTop` leaves
 * the last one running out of frame because nobody has drawn the ceiling.
 */
export const Growth: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, padding: 120 }}>
      <Kicker delay={at(0.5)}>parameter count</Kicker>
      <div style={{ height: 30 }} />
      <Title delay={at(1.0)} size={58} align="left">
        Every year the answer was the same:{" "}
        <Highlight delay={at(3.2)}>add weights</Highlight>
      </Title>

      <div style={{ height: 46 }} />

      <StepLadder
        steps={[
          { label: "117M", sub: "2018" },
          { label: "1.5B", sub: "2019" },
          { label: "175B", sub: "2020" },
          { label: "1T+", sub: "today" },
        ]}
        delays={[at(2.4), at(3.8), at(5.2), at(6.6)]}
        width={1400}
        height={330}
        openTop
      />

      <div style={{ height: 40 }} />

      <ChipRow
        items={["natural language", "logical inference", "code generation"]}
        delay={at(11.4)}
        stagger={34}
        size={26}
        justify="flex-start"
      />
    </AbsoluteFill>
  );
};

/** Three costs, one shape. No axis labels — the film never sources a curve. */
export const TheBill: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, padding: 120 }}>
      <Kicker delay={at(19.6)} accent={C.danger}>
        what that costs
      </Kicker>
      <div style={{ height: 44 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <CostTile
          title="compute"
          unit="FLOPs per token"
          icon={<Icon name="cpu" size={34} color={C.danger} />}
          delay={at(20.4)}
        />
        <CostTile
          title="bandwidth"
          unit="bytes moved per token"
          icon={<Icon name="layers" size={34} color={C.danger} />}
          delay={at(22.6)}
        />
        <CostTile
          title="energy"
          unit="joules per token"
          icon={<Icon name="bolt" size={34} color={C.danger} />}
          delay={at(24.8)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The two formats every weight has lived in, counted out bit by bit. */
export const Precision: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, padding: 120 }}>
      <Kicker delay={at(29.7)}>one number, as stored today</Kicker>
      <div style={{ height: 52 }} />
      <BitWidth
        label="FP32"
        accent={C.qwen}
        fields={[
          { label: "sign", bits: 1 },
          { label: "exponent", bits: 8 },
          { label: "mantissa", bits: 23 },
        ]}
        delay={at(30.4)}
        cell={26}
      />
      <div style={{ height: 56 }} />
      <BitWidth
        label="FP16"
        accent={C.qwen}
        fields={[
          { label: "sign", bits: 1 },
          { label: "exponent", bits: 5 },
          { label: "mantissa", bits: 10 },
        ]}
        note="one weight — and there are billions of them"
        delay={at(37.2)}
        cell={26}
      />
    </AbsoluteFill>
  );
};

/** The bottleneck the format exists to attack: the bus, not the ALU. */
export const TheMemoryWall: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, padding: 110 }}>
      <Kicker delay={at(42.1)} accent={C.danger}>
        the memory wall
      </Kicker>
      <div style={{ height: 34 }} />
      <MemoryWall
        computeLabel="compute cores"
        computeSub="the arithmetic"
        memoryLabel="memory"
        memorySub="where the weights live"
        payload="16-bit weight"
        trafficAt={at(48.4)}
        travel={44}
        moveCost={1}
        computeCost={0.09}
        moveLabel="fetching the operand"
        computeCostLabel="the operation itself"
        costsAt={at(53.6)}
        delay={at(42.6)}
        width={1440}
      />
    </AbsoluteFill>
  );
};

const STATES = [
  { glyph: "−1", tone: C.teal },
  { glyph: "0", tone: C.gray },
  { glyph: "+1", tone: C.neon },
];

/** The name lands first, the alphabet second. */
export const BitNetArrives: SceneComponent = ({ start }) => {
  const at = rel(start);
  const bt = rel(71.24);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(71.24)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 26 }}>
          <Kicker delay={at(60.4)}>Microsoft Research · academic partners</Kicker>
          <Title delay={at(61.6)} size={132} accent={C.neon}>
            BitNet b1.58
          </Title>
          <Rule delay={at(63.0)} />
          <Reveal delay={at(64.4)} y={14}>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 28,
                letterSpacing: 6,
                color: C.gray,
              }}
            >
              2024
            </span>
          </Reveal>
        </div>
      </Beat>

      <Beat from={at(71.24)} duration={at(82.44) - at(71.24)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 54 }}>
          <div style={{ display: "flex", gap: 34 }}>
            {STATES.map((s, i) => (
              <Reveal key={s.glyph} delay={bt(72.4 + i * 1.1)} y={18}>
                <div
                  style={{
                    width: 250,
                    height: 190,
                    borderRadius: 20,
                    background: `${s.tone}12`,
                    border: `1px solid ${s.tone}88`,
                    boxShadow: glow(s.tone, 0.5),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 96,
                    color: s.tone,
                    textShadow: textGlow(s.tone, 0.9),
                  }}
                >
                  {s.glyph}
                </div>
              </Reveal>
            ))}
          </div>

          <TernaryGrid
            rows={5}
            cols={18}
            zeros={0.32}
            cell={42}
            gap={7}
            delay={bt(77.6)}
            stagger={0.5}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

const Rule: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        height: 2,
        width: interpolate(frame, [delay, delay + 26], [0, 560], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        }),
        background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
        boxShadow: glow(C.neon, 1),
      }}
    />
  );
};

/** Where the number in the name comes from, and what it buys. */
export const WhyOnePointFiveEight: SceneComponent = ({ start }) => {
  const at = rel(start);
  const ct = rel(90.96);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(90.96)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 38 }}>
          <div style={{ display: "flex", gap: 22 }}>
            {STATES.map((s, i) => (
              <Reveal key={s.glyph} delay={at(83.2 + i * 0.45)} y={14}>
                <div
                  style={{
                    width: 168,
                    padding: "18px 0",
                    borderRadius: 14,
                    border: `1px solid ${s.tone}66`,
                    background: `${s.tone}10`,
                    display: "flex",
                    ...stack,
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span style={{ fontFamily: F.mono, fontSize: 40, color: s.tone }}>
                    {s.glyph}
                  </span>
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>
                    p = 1/3
                  </span>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={at(85.4)} y={18}>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 62,
                color: C.white,
                textShadow: textGlow(C.neon, 0.9),
              }}
            >
              log₂ 3 = 1.5849…
            </div>
          </Reveal>

          <BitWidth
            label="FP16"
            accent={C.qwen}
            dim
            fields={[{ bits: 16 }]}
            delay={at(87.0)}
            cell={26}
            labelWidth={170}
          />
          <BitWidth
            label="ternary"
            accent={C.neon}
            fields={[{ bits: 1.58 }]}
            total="1.58 bits"
            delay={at(88.2)}
            cell={26}
            labelWidth={170}
          />
        </div>
      </Beat>

      <Beat from={at(90.96)} duration={at(107.87) - at(90.96)}>
        <SplitCompare
          delay={ct(91.6)}
          centerGlyph="→"
          left={
            <OpCard
              expr="Σ wᵢ · xᵢ"
              caption="floating-point multiply–accumulate"
              tone={C.danger}
              struck
              delay={ct(91.8)}
              strikeAt={ct(94.4)}
            />
          }
          right={
            <OpCard
              expr="Σ ± xᵢ"
              caption="add and subtract"
              tone={C.neon}
              delay={ct(97.6)}
            />
          }
        />
      </Beat>
    </AbsoluteFill>
  );
};

const OpCard: React.FC<{
  expr: string;
  caption: string;
  tone: string;
  struck?: boolean;
  strikeAt?: number;
  delay: number;
}> = ({ expr, caption, tone, struck = false, strikeAt = 0, delay }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const cut = struck
    ? interpolate(frame, [strikeAt, strikeAt + 12], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      })
    : 0;

  return (
    <div
      style={{
        width: 560,
        height: 300,
        borderRadius: 22,
        border: `1px solid ${tone}${struck ? "55" : "99"}`,
        background: `${tone}0E`,
        boxShadow: struck ? "none" : glow(tone, 0.6),
        display: "flex",
        ...stack,
        alignItems: "center",
        gap: 26,
        opacity: p,
        translate: `0px ${(1 - p) * 20}px`,
      }}
    >
      <div style={{ position: "relative" }}>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 72,
            color: struck ? C.gray : C.white,
            textShadow: struck ? "none" : textGlow(tone, 1),
          }}
        >
          {expr}
        </span>
        <div
          style={{
            position: "absolute",
            left: -10,
            right: -10,
            top: "52%",
            height: 4,
            borderRadius: 2,
            background: C.danger,
            boxShadow: glow(C.danger, 0.8),
            transformOrigin: "left center",
            scale: `${cut} 1`,
          }}
        />
      </div>
      <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
        {caption}
      </span>
    </div>
  );
};
