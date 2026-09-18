import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { LineChart } from "../../shared/LineChart";
import { MemoryStack } from "../../shared/MemoryStack";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { AttentionMatrix } from "../components/AttentionMatrix";
import { rel, type SceneComponent } from "../timeline";

/** K/V pairs travelling from the compute side into a held region of memory. */
const IntoCache: React.FC<{ delay: number; pairs?: number; stagger?: number }> = ({
  delay,
  pairs = 5,
  stagger = 10,
}) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Mono delay={delay} size={22} color={C.gray}>
          computed once
        </Mono>
        {Array.from({ length: pairs }, (_, i) => {
          const at = delay + 8 + i * stagger;
          const move = interpolate(frame, [at + 18, at + 40], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const born = interpolate(frame, [at, at + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 10,
                opacity: born * (1 - move * 0.85),
                transform: `translateX(${move * 300}px)`,
              }}
            >
              {["K", "V"].map((t) => (
                <div
                  key={t}
                  style={{
                    width: 78,
                    height: 52,
                    borderRadius: 8,
                    border: `1px solid ${C.neon}88`,
                    background: `${C.neon}1C`,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: C.white,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <Panel delay={delay + 6} width={520} padding={30} accent={C.teal}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="gpu" size={30} color={C.teal} />
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>
            GPU MEMORY
          </span>
        </div>
        <div style={{ height: 20 }} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {Array.from({ length: pairs * 2 }, (_, i) => {
            const at = delay + 8 + Math.floor(i / 2) * stagger + 34;
            const p = interpolate(frame, [at, at + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            return (
              <div
                key={i}
                style={{
                  width: 78,
                  height: 52,
                  borderRadius: 8,
                  border: `1px solid ${C.teal}`,
                  background: `${C.teal}33`,
                  opacity: p,
                  transform: `scale(${0.8 + p * 0.2})`,
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: C.white,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {i % 2 === 0 ? "K" : "V"}
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
};

/** The move itself: compute once, keep the result. */
export const WhyNotSaveThem: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 110px" }}>
      <Reveal delay={r(159.6)} y={18}>
        <Kicker delay={0}>The trade</Kicker>
      </Reveal>
      <div style={{ height: 34 }} />
      <IntoCache delay={r(163)} />
    </AbsoluteFill>
  );
};

/** Prefill: the prompt goes through in one parallel pass. */
export const PrefillPhase: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const flash = interpolate(frame, [r(174.6), r(175.4), r(177.2)], [0, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 130px" }}>
      <StageRail
        stages={[
          { label: "Prefill", sub: "the prompt" },
          { label: "Decode", sub: "one token at a time" },
        ]}
        delay={r(172.2)}
        stagger={14}
        active={0}
        activeAt={r(173.6)}
        width={1120}
        size={40}
      />

      <div style={{ height: 50 }} />

      <Reveal delay={r(173.8)} y={16}>
        <Mono delay={0} size={22} color={C.gray}>
          all prompt tokens · one pass
        </Mono>
      </Reveal>

      <div style={{ height: 20 }} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, maxWidth: 1500 }}>
        {Array.from({ length: 28 }, (_, i) => (
          <div
            key={i}
            style={{
              width: 88,
              height: 46,
              borderRadius: 8,
              border: `1px solid ${C.neon}${flash > 0.3 ? "" : "55"}`,
              background: `${C.neon}${Math.round(0x14 + flash * 0x3c).toString(16)}`,
              boxShadow: flash > 0.3 ? glow(C.neon, flash * 0.5) : "none",
              opacity: interpolate(frame, [r(174.2), r(174.9)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          />
        ))}
      </div>

      <div style={{ height: 44 }} />

      <Reveal delay={r(183)} y={18}>
        <ChipRow items={["parallel", "one matmul", "no waiting on itself"]} delay={0} stagger={8} justify="flex-start" />
      </Reveal>
    </AbsoluteFill>
  );
};

/** Where the result lands, and what the reserved region is called. */
export const IntoVram: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <MemoryStack
        segments={[
          { label: "Model weights", gb: 15, accent: C.teal },
          { label: "KV cache", gb: 3, accent: C.neon, display: "grows with the prompt" },
        ]}
        capacity={24}
        capacityLabel="24 GB card"
        delay={r(186.4)}
        stagger={18}
        width={1400}
        schematic="proportions illustrative"
      />

      <div style={{ height: 50 }} />

      <Reveal delay={r(191.9)} y={20}>
        <Title size={56}>A reserved region of VRAM</Title>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Decode: one new row of the grid, everything above it already in memory. */
export const DecodeStep: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 100px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <AttentionMatrix
          n={6}
          label="one decode step"
          delay={r(195)}
          cachedRows={5}
          litRow={5}
          litAt={r(196.2)}
          cell={68}
          stagger={0.8}
        />

        <div style={{ width: 640 }}>
          <BulletList
            items={[
              { text: "one token · one Q, K, V", icon: <Icon name="bolt" size={26} color={C.neon} /> },
              { text: "scored against what is already stored", icon: <Icon name="server" size={26} color={C.neon} /> },
              { text: "its own K and V appended", icon: <Icon name="download" size={26} color={C.neon} /> },
            ]}
            delays={[r(195.2), r(203.1), r(209.1)]}
            size={34}
            gap={34}
          />
          <div style={{ height: 34 }} />
          <Reveal delay={r(209.3)} y={16}>
            <Mono delay={0} size={24} color={C.teal}>
              teal rows = read from cache
            </Mono>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The payoff of the trade, as the shape of the two cost curves. */
export const QuadraticToLinear: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(213.1)} y={18}>
        <Sub delay={0} size={30} color={C.gray}>
          Work done to reach step N
        </Sub>
      </Reveal>

      <div style={{ height: 26 }} />

      <LineChart
        series={[
          { label: "no cache", color: C.danger, values: [1, 4, 9, 16, 25, 36, 49, 64] },
          { label: "KV cache", color: C.neon, values: [1, 2, 3, 4, 5, 6, 7, 8] },
        ]}
        xLabels={["1", "2", "3", "4", "5", "6", "7", "8"]}
        max={64}
        width={1180}
        height={400}
        delay={r(213.4)}
        drawDuration={110}
        suffix=""
      />

      <div style={{ height: 34 }} />

      <Reveal delay={r(222.7)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: F.bold,
            fontSize: 42,
            color: C.white,
            textShadow: textGlow(C.neon, 0.7),
          }}
        >
          <Icon name="check" size={38} color={C.neon} />
          quadratic → linear
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
