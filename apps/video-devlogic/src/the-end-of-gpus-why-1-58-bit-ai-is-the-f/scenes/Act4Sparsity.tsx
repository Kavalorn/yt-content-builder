import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BitWidth } from "../../shared/BitWidth";
import { Chip } from "../../shared/Chip";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Beat } from "../../shared/Scene";
import { Slider } from "../../shared/Slider";
import { TernaryGrid } from "../../shared/TernaryGrid";
import { TileField } from "../../shared/TileField";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { ActivationBars } from "../components/ActivationBars";
import { BitBlock } from "../components/BitBlock";
import { rel, type SceneComponent } from "../timeline";

const stack: React.CSSProperties = {
  flexDirection: "column",
  justifyContent: "center",
};

const gelu = (x: number) =>
  0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)));
const silu = (x: number) => x / (1 + Math.exp(-x));
const relu2 = (x: number) => (x > 0 ? x * x : 0);

/** The weights are done. Everything that follows is about what flows through. */
export const DenseByDefault: SceneComponent = ({ start }) => {
  const at = rel(start);
  const bt = rel(319.18);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(319.18)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 34 }}>
          <Kicker delay={at(310.0)} accent={C.minimax}>
            the other half of every layer
          </Kicker>
          <BitBlock delay={at(310.4)} swapAt={0} only="ffn" />
          <Chip delay={at(314.2)} accent={C.minimax} size={26}>
            activations, not weights
          </Chip>
        </div>
      </Beat>

      <Beat from={at(319.18)} duration={at(330.66) - at(319.18)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <FunctionPlot
            curves={[
              {
                label: "GELU",
                color: C.qwen,
                f: gelu,
                delay: bt(320.0),
              },
              {
                label: "SiLU — SwiGLU's gate",
                color: C.minimax,
                f: silu,
                delay: bt(322.6),
              },
            ]}
            xRange={[-3, 3]}
            yRange={[-0.6, 3]}
            xLabel="input"
            yLabel="output"
            width={740}
            height={470}
            delay={bt(319.6)}
          />
          <ActivationBars
            mode="raw"
            label="one activation vector — almost nothing is zero"
            width={600}
            height={330}
            delay={bt(325.0)}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** Change the non-linearity and the vector changes shape. */
export const SquaredRelu: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 90 }}>
      <Kicker delay={at(331.0)}>ReLU², in the feed-forward network</Kicker>
      <div style={{ height: 30 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <FunctionPlot
          curves={[
            {
              label: "GELU",
              color: C.qwen,
              f: gelu,
              dashed: true,
              delay: at(331.6),
            },
            {
              label: "ReLU²",
              color: C.neon,
              f: relu2,
              delay: at(333.4),
              width: 4,
            },
          ]}
          xRange={[-2, 2]}
          yRange={[-0.6, 4]}
          xLabel="input"
          yLabel="output"
          width={720}
          height={440}
          delay={at(331.4)}
        />
        <ActivationBars
          mode="squared"
          transformAt={at(339.4)}
          zeroBelow={0.32}
          label="the same vector, after ReLU²"
          note="weak signals are not small — they are gone"
          noteAt={at(343.0)}
          width={600}
          height={320}
          delay={at(334.2)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Zero on either side of the multiply means the same thing: no work. */
export const TopKSparse: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 100 }}>
      <Kicker delay={at(348.0)}>both sides of the operation</Kicker>
      <div style={{ height: 34 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 22 }}>
          <TernaryGrid
            rows={6}
            cols={10}
            zeros={0.34}
            cell={48}
            gap={8}
            holes
            holesAt={at(349.4)}
            label="weights"
            delay={at(348.4)}
            stagger={0.7}
          />
          <Reveal delay={at(350.2)} y={12}>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>
              w = 0 → skip
            </span>
          </Reveal>
        </div>

        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 22 }}>
          <ActivationBars
            mode="topk"
            keep={7}
            transformAt={at(355.6)}
            label="activations · top-K"
            width={620}
            height={300}
            delay={at(353.0)}
          />
          <Reveal delay={at(357.4)} y={12}>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.minimax }}>
              a = 0 → skip
            </span>
          </Reveal>
        </div>
      </div>

      <div style={{ height: 40 }} />
      <Chip delay={at(353.4)} size={26}>
        Q-Sparse
      </Chip>
    </AbsoluteFill>
  );
};

/** The one number in the act that moves. */
export const TheThreshold: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 120 }}>
      <Kicker delay={at(363.3)}>scaling-law experiments</Kicker>
      <div style={{ height: 66 }} />
      <Slider
        label="optimal sparsity %"
        fromValue={45.58}
        toValue={61.25}
        min={0}
        max={100}
        decimals={2}
        delay={at(364.0)}
        moveAt={at(372.4)}
        moveDuration={46}
        fromLabel="full precision"
        toLabel="1.58-bit"
        width={1180}
      />
      <div style={{ height: 60 }} />
      <Reveal delay={at(376.6)} y={16}>
        <span style={{ fontFamily: F.regular, fontSize: 34, color: C.gray }}>
          the cheaper each weight gets, the more of them you can{" "}
          <span style={{ color: C.white }}>ignore</span>
        </span>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What 80 % looks like when you draw all of it. */
export const EightyPercentSkipped: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 100 }}>
      <Kicker delay={at(380.9)}>inputs to the down-projection</Kicker>
      <div style={{ height: 34 }} />
      <div style={{ width: 1440 }}>
        <TileField
          cols={48}
          rows={15}
          ratio={0.8}
          from={at(381.6)}
          to={at(385.2)}
          failColor={C.teal}
          passColor={C.minimax}
          gap={5}
        />
      </div>
      <div style={{ height: 28 }} />
      <div style={{ display: "flex", gap: 44 }}>
        <Key color={C.minimax} text="computed" delay={at(385.4)} />
        <Key color={C.teal} text="zero — never read, never written" delay={at(386.0)} />
      </div>

      <div style={{ height: 44 }} />
      <div style={{ display: "flex", gap: 60 }}>
        <TrafficBar label="memory reads" delay={at(387.8)} shrinkAt={at(389.6)} />
        <TrafficBar label="memory writes" delay={at(388.6)} shrinkAt={at(390.4)} />
      </div>
    </AbsoluteFill>
  );
};

const Key: React.FC<{ color: string; text: string; delay: number }> = ({
  color,
  text,
  delay,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{ width: 18, height: 18, borderRadius: 3, background: color }}
      />
      <span style={{ fontFamily: F.regular, fontSize: 24, color: C.gray }}>
        {text}
      </span>
    </div>
  );
};

const TrafficBar: React.FC<{
  label: string;
  delay: number;
  shrinkAt: number;
}> = ({ label, delay, shrinkAt }) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const w = interpolate(frame, [shrinkAt, shrinkAt + 24], [1, 0.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ width: 560, opacity: appear }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
          marginBottom: 12,
        }}
      >
        {label}
      </div>
      <div
        style={{
          height: 26,
          borderRadius: 6,
          background: `${C.panel}`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${w * 100}%`,
            background: `linear-gradient(90deg, ${C.neon}, ${C.neon}66)`,
            boxShadow: glow(C.neon, 0.5),
          }}
        />
      </div>
    </div>
  );
};

/** Not every channel behaves; the ones that do not keep their bits. */
export const HybridA48: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 90 }}>
      <Kicker delay={at(396.0)}>BitNet a4.8</Kicker>
      <div style={{ height: 26 }} />
      <RouteSplit
        source={{ label: "intermediate states", sub: "activations" }}
        branches={[
          {
            label: "smooth channels",
            sub: "well-behaved",
            share: 0.9,
            shareLabel: "almost all of them",
            accent: C.neon,
          },
          {
            label: "outlier channels",
            sub: "long tail",
            share: 0.1,
            shareLabel: "the few that spike",
            accent: C.qwen,
          },
        ]}
        delay={at(396.6)}
        width={1460}
        height={420}
      />
      <div style={{ height: 26 }} />
      <BitWidth
        label="smooth"
        accent={C.neon}
        fields={[{ bits: 4 }]}
        delay={at(408.6)}
        cell={26}
        labelWidth={200}
      />
      <div style={{ height: 22 }} />
      <BitWidth
        label="outlier"
        accent={C.qwen}
        fields={[{ bits: 8 }]}
        delay={at(410.0)}
        cell={26}
        labelWidth={200}
      />
    </AbsoluteFill>
  );
};
