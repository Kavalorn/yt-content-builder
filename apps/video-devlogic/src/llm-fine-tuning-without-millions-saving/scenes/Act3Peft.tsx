import React from "react";
import { AbsoluteFill } from "remotion";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FlowChain } from "../../shared/FlowChain";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow, useEnter } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The memory wall forces a different strategy: freeze most, train a little. */
export const MemoryWallToPeft: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <Kicker delay={off(0.2)}>Parameter-Efficient Fine-Tuning</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={48} align="left">
      Freeze almost everything. Train a <Highlight delay={off(1.8)}>fraction</Highlight>.
    </Title>
    <div style={{ height: 56 }} />
    <ExpertGrid
      delay={off(4.4)}
      stagger={0.5}
      cols={18}
      rows={7}
      mode="moe"
      active={12}
      accent={C.neon}
      cell={26}
      label="PEFT"
      sub="the rest of the network never moves"
    />
  </AbsoluteFill>
);

/** LoRA, named, with its founding hypothesis. */
export const LoraCornerstone: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>The cornerstone</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.9)} size={68} align="left">
      Low-Rank Adaptation
    </Title>
    <div style={{ height: 20 }} />
    <Reveal delay={off(1.6)}>
      <span style={{ fontFamily: F.mono, fontSize: 34, color: C.neon }}>LoRA</span>
    </Reveal>
    <div style={{ height: 70 }} />
    <Reveal delay={off(3.4)}>
      <Sub size={36} color={C.gray}>
        The weight updates needed for a task have a{" "}
        <span style={{ color: C.white }}>low intrinsic rank</span> — far simpler than the
        matrix they live in.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The mechanism: a frozen matrix plus two tiny trainable ones, and the payoff. */
export const LoraMechanism: SceneComponent = () => {
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
      <MatrixDiagram />
      <div style={{ height: 54 }} />
      <Reveal delay={off(10.6)}>
        <StatCard
          value="> 99%"
          label="fewer trainable parameters, at rank 16 on a 4096×4096 matrix"
          accent={C.neon}
        />
      </Reveal>
    </AbsoluteFill>
  );
};

const MatrixDiagram: React.FC = () => {
  const frozenIn = useEnter(off(1.4), 14);
  const abIn = useEnter(off(5.8), 14);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
      <div
        style={{
          width: 220,
          height: 220,
          borderRadius: 12,
          background: `${C.gray}18`,
          border: `1px solid ${C.gray}55`,
          opacity: frozenIn,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>W</span>
        <span style={{ fontFamily: F.regular, fontSize: 18, color: C.gray }}>frozen · 4096×4096</span>
      </div>

      <span style={{ fontFamily: F.regular, fontSize: 38, color: C.gray, opacity: abIn }}>+</span>

      <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: abIn }}>
        <div
          style={{
            width: 46,
            height: 220,
            borderRadius: 10,
            background: `${C.neon}33`,
            border: `1px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.6),
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 12,
          }}
        >
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              color: C.neon,
              writingMode: "vertical-rl",
              textShadow: textGlow(C.neon, 0.6),
            }}
          >
            B
          </span>
        </div>
        <div
          style={{
            width: 220,
            height: 46,
            borderRadius: 10,
            background: `${C.neon}33`,
            border: `1px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.6),
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingRight: 14,
          }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.neon }}>A · rank 16</span>
        </div>
      </div>
    </div>
  );
};

/** From billions of trainable values to a package small enough to email. */
export const TrainableFootprint: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <div style={{ display: "flex", gap: 70 }}>
      <StatCard value="13–40M" label="trainable params for an 8B model" accent={C.neon} delay={off(0.4)} />
      <StatCard value="20–40 MB" label="the resulting adapter file" accent={C.teal} delay={off(3.2)} />
    </div>
  </AbsoluteFill>
);

/** Merge the adapter back in, and the trade becomes free at inference time. */
export const MergeZeroLatency: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <FlowChain
      delay={off(0.3)}
      stagger={10}
      accent={C.neon}
      nodeWidth={280}
      nodes={[
        { label: "LoRA adapter", sub: "20–40 MB" },
        { label: "Frozen base weights" },
        { label: "Merged model", sub: "zero extra latency" },
      ]}
    />
  </AbsoluteFill>
);
