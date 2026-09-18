import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { ForwardBackward } from "../../shared/ForwardBackward";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const stack: React.CSSProperties = {
  flexDirection: "column",
  justifyContent: "center",
};

/** Round-to-ternary, and the derivative that is either zero or nothing. */
export const TheStep: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 100 }}>
      <Kicker delay={at(214.4)} accent={C.danger}>
        the wall inside training
      </Kicker>
      <div style={{ height: 30 }} />
      <FunctionPlot
        curves={[
          {
            label: "quantise(w)",
            color: C.neon,
            f: (x) => Math.max(-1, Math.min(1, Math.round(x))),
            breaks: [-0.5, 0.5],
            delay: at(215.4),
            width: 4,
          },
          {
            label: "its gradient",
            color: C.danger,
            f: () => 0,
            dashed: true,
            delay: at(222.6),
          },
        ]}
        marks={[{ x: 0.5, label: "undefined", color: C.danger, at: at(226.0) }]}
        xRange={[-2.4, 2.4]}
        yRange={[-1.7, 1.7]}
        xLabel="weight"
        yLabel="value used"
        width={1020}
        height={540}
        delay={at(215.0)}
      />
    </AbsoluteFill>
  );
};

/** Multiply anything by a zero gradient and the run is over before it starts. */
export const TrainingHalts: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const cut = interpolate(frame, [at(234.6), at(235.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <FlowChain
        nodes={[
          { label: "loss", sub: "L" },
          { label: "gradient", sub: "∂L/∂w = 0" },
          { label: "update", sub: "Δw = 0" },
          { label: "weights", sub: "unchanged", accent: C.danger },
        ]}
        delays={[at(230.0), at(231.0), at(232.0), at(233.2)]}
        lossy
        nodeWidth={300}
      />
      <div style={{ height: 70 }} />
      <Reveal delay={at(234.0)} y={14}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            fontFamily: F.mono,
            fontSize: 44,
            color: C.gray,
          }}
        >
          <span style={{ color: C.white }}>step 1</span>
          <span>→</span>
          <span style={{ position: "relative" }}>
            step 2
            <span
              style={{
                position: "absolute",
                left: -8,
                right: -8,
                top: "52%",
                height: 4,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
                transformOrigin: "left center",
                scale: `${cut} 1`,
              }}
            />
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The lane that gets added underneath, and nothing else. */
export const StraightThrough: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 100 }}>
      <Kicker delay={at(237.5)}>straight-through estimator</Kicker>
      <div style={{ height: 44 }} />
      <ForwardBackward
        stages={[
          { label: "master weights", sub: "fp32" },
          { label: "quantise", sub: "−1 · 0 · +1", blocks: true },
          { label: "BitLinear", sub: "add / subtract" },
          { label: "loss", sub: "L" },
        ]}
        delay={at(237.9)}
        forwardAt={at(240.6)}
        detour
        detourAt={at(245.9)}
        backwardAt={at(247.1)}
        travel={42}
        detourLabel="gradient routed around the step"
        blockLabel="not differentiable"
        width={1480}
      />
    </AbsoluteFill>
  );
};

const MASTERS = [0.41, -0.06, 0.78, 0.44, -0.83];

/** Two curves on one set of axes, then the weights the second one updates. */
export const TheSubstitution: SceneComponent = ({ start }) => {
  const at = rel(start);
  const ct = rel(264.92);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(264.92)}>
        <div style={{ display: "flex", ...stack, alignItems: "center" }}>
          <Kicker delay={at(250.4)}>one function, two behaviours</Kicker>
          <div style={{ height: 26 }} />
          <FunctionPlot
            curves={[
              {
                label: "forward · quantise",
                color: C.neon,
                f: (x) => Math.max(-1, Math.min(1, Math.round(x))),
                breaks: [-0.5, 0.5],
                delay: at(251.0),
                width: 4,
              },
              {
                label: "backward · identity",
                color: C.qwen,
                f: (x) => x,
                dashed: true,
                delay: at(257.4),
              },
              {
                label: "or tanh",
                color: C.minimax,
                f: (x) => Math.tanh(1.6 * x),
                dashed: true,
                delay: at(261.0),
              },
            ]}
            xRange={[-2.4, 2.4]}
            yRange={[-1.7, 1.7]}
            xLabel="weight"
            yLabel="value used"
            width={1020}
            height={520}
            delay={at(250.6)}
          />
        </div>
      </Beat>

      <Beat from={at(264.92)} duration={at(271.48) - at(264.92)}>
        <MasterWeights ct={ct} />
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * The pair of rows the STE exists to keep in sync: a continuous copy that the
 * optimiser writes to, and the ternary copy that the forward pass reads.
 */
const MasterWeights: React.FC<{ ct: (t: number) => number }> = ({ ct }) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [ct(265.1), ct(266.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const flip = interpolate(frame, [ct(268.6), ct(269.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{ display: "flex", ...stack, alignItems: "center", gap: 22, opacity: appear }}
    >
      <span
        style={{
          fontFamily: F.regular,
          fontSize: 21,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: C.qwen,
        }}
      >
        master weights · fp32 · never shipped
      </span>

      <div style={{ display: "flex", gap: 20 }}>
        {MASTERS.map((v, i) => {
          const moving = i === 3;
          return (
            <div
              key={i}
              style={{
                width: 190,
                height: 88,
                borderRadius: 14,
                border: `1px solid ${C.qwen}${moving ? "CC" : "55"}`,
                background: `${C.qwen}12`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 34,
                color: moving ? C.white : C.qwen,
                boxShadow: moving ? glow(C.qwen, 0.7) : "none",
              }}
            >
              {moving ? (
                <CountUp
                  to={0.57}
                  from={0.44}
                  delay={ct(267.2)}
                  duration={36}
                  decimals={2}
                  prefix="+"
                />
              ) : (
                `${v > 0 ? "+" : ""}${v.toFixed(2)}`
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 20 }}>
        {MASTERS.map((_, i) => (
          <svg key={i} width={190} height={40} viewBox="0 0 190 40" fill="none">
            <path
              d="M95 4 v26 M88 24 l7 7 7-7"
              stroke={i === 3 ? C.neon : `${C.gray}55`}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ))}
      </div>

      <div style={{ display: "flex", gap: 20 }}>
        {MASTERS.map((v, i) => {
          const base = Math.max(-1, Math.min(1, Math.round(v)));
          const value = i === 3 && flip > 0.5 ? 1 : base;
          const tone = value === 1 ? C.neon : value === -1 ? C.teal : C.gray;
          const flipped = i === 3 && flip > 0.5;
          return (
            <div
              key={i}
              style={{
                width: 190,
                height: 88,
                borderRadius: 14,
                border: `1px solid ${tone}${flipped ? "CC" : "66"}`,
                background: `${tone}${value === 0 ? "08" : "18"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 38,
                color: tone,
                boxShadow: flipped ? glow(C.neon, 0.9) : "none",
                textShadow: flipped ? textGlow(C.neon, 1) : "none",
              }}
            >
              {value === 1 ? "+1" : value === -1 ? "−1" : "0"}
            </div>
          );
        })}
      </div>

      <span
        style={{
          fontFamily: F.regular,
          fontSize: 21,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: C.neon,
        }}
      >
        ternary weights · what actually runs
      </span>
    </div>
  );
};

/** The status of the trick changes; the trick does not. */
export const HackToProof: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const proved = interpolate(frame, [at(279.6), at(280.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const tone = proved > 0.5 ? C.neon : C.gray;

  const appear = interpolate(frame, [at(272.0), at(273.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <div
        style={{
          width: 760,
          padding: "40px 46px",
          borderRadius: 22,
          border: `1px solid ${tone}88`,
          background: `${tone}0E`,
          boxShadow: glow(tone, 0.3 + proved * 0.6),
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: appear,
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 62, color: C.white }}>
          STE
        </span>
        <div style={{ position: "relative", height: 54, width: 300 }}>
          <span
            style={{
              position: "absolute",
              right: 0,
              top: 8,
              fontFamily: F.mono,
              fontSize: 34,
              color: C.gray,
              opacity: 1 - proved,
            }}
          >
            engineering hack
          </span>
          <span
            style={{
              position: "absolute",
              right: 0,
              top: 8,
              fontFamily: F.mono,
              fontSize: 34,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
              opacity: proved,
            }}
          >
            proved
          </span>
        </div>
      </div>

      <div style={{ height: 34 }} />
      <Chip delay={at(280.4)} size={26}>
        mean-field analysis
      </Chip>

      <div style={{ height: 56 }} />
      {[
        { text: "E[∇] concentrated at x = 0", at: 287.0 },
        { text: "sup ‖v‖ < ∞ — uniformly bounded", at: 290.4 },
      ].map((row) => (
        <Reveal
          key={row.text}
          delay={at(row.at)}
          y={0}
          x={-30}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            marginBottom: 26,
          }}
        >
          <Icon name="check" size={38} color={C.neon} />
          <span style={{ fontFamily: F.mono, fontSize: 40, color: C.white }}>
            {row.text}
          </span>
        </Reveal>
      ))}
    </AbsoluteFill>
  );
};

/** Two distributions that refuse to come apart. */
export const VarianceHeld: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <TwinCurves delay={at(295.0)} secondAt={at(296.6)} />
        <StatCard
          value={
            <>
              &lt; <CountUp to={1} delay={at(299.6)} duration={22} suffix="%" />
            </>
          }
          label="gradient variance error"
          delay={at(299.2)}
          size={96}
        />
      </div>

      <div style={{ height: 56 }} />

      <ExpertGrid
        cols={34}
        rows={5}
        mode="dense"
        cell={22}
        gap={5}
        label="billions of parameters, one bounded update rule"
        delay={at(305.0)}
        stagger={0.35}
      />
    </AbsoluteFill>
  );
};

const TwinCurves: React.FC<{ delay: number; secondAt: number }> = ({
  delay,
  secondAt,
}) => {
  const frame = useCurrentFrame();
  const w = 640;
  const h = 300;

  const path = (sigma: number, p: number) => {
    const n = Math.max(2, Math.round(70 * p));
    return Array.from({ length: n }, (_, i) => {
      const t = (i / 69) * 2 - 1;
      const y = Math.exp(-(t * t) / (2 * sigma * sigma));
      return `${20 + ((t + 1) / 2) * (w - 40)},${h - 30 - y * (h - 70)}`;
    }).join(" ");
  };

  const p1 = interpolate(frame, [delay, delay + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const p2 = interpolate(frame, [secondAt, secondAt + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <svg width={w} height={h}>
        <line
          x1={20}
          y1={h - 30}
          x2={w - 20}
          y2={h - 30}
          stroke={`${C.gray}33`}
          strokeWidth={1}
        />
        {p1 > 0 ? (
          <polyline
            points={path(0.34, p1)}
            fill="none"
            stroke={C.qwen}
            strokeWidth={3}
            style={{ filter: `drop-shadow(0 0 8px ${C.qwen}66)` }}
          />
        ) : null}
        {p2 > 0 ? (
          <polyline
            points={path(0.352, p2)}
            fill="none"
            stroke={C.neon}
            strokeWidth={3}
            strokeDasharray="9 7"
            style={{ filter: `drop-shadow(0 0 8px ${C.neon}66)` }}
          />
        ) : null}
      </svg>
      <div style={{ display: "flex", gap: 30, paddingLeft: 20 }}>
        <Legend color={C.qwen} text="true gradient" />
        <Legend color={C.neon} text="through the STE" />
      </div>
    </div>
  );
};

const Legend: React.FC<{ color: string; text: string }> = ({ color, text }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <div style={{ width: 26, height: 3, background: color }} />
    <span style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>
      {text}
    </span>
  </div>
);
