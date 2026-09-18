import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BitWidth } from "../../shared/BitWidth";
import { ChipRow } from "../../shared/Chip";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { TernaryGrid } from "../../shared/TernaryGrid";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { AccumulateRule } from "../components/AccumulateRule";
import { BitBlock } from "../components/BitBlock";
import { rel, type SceneComponent } from "../timeline";

const stack: React.CSSProperties = {
  flexDirection: "column",
  justifyContent: "center",
};

/** Seven boxes in a block; every one of them changes, and nothing else does. */
export const BitLinearSwap: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 100 }}>
      <Kicker delay={at(108.6)}>the surgery</Kicker>
      <div style={{ height: 34 }} />
      <BitBlock
        delay={at(109.4)}
        swapAt={at(118.8)}
        attnAt={at(128.6)}
        ffnAt={at(131.2)}
      />
      <div style={{ height: 30 }} />
      <Reveal delay={at(121.6)} y={14}>
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>
          nn.Linear <span style={{ color: C.neon }}>→</span> BitLinear
        </span>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What leaves the block, and the reason it cannot stay. */
export const NoBias: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const cut = interpolate(frame, [at(137.6), at(138.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const fade = interpolate(frame, [at(139.0), at(140.4)], [1, 0.22], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <Kicker delay={at(134.8)}>what else comes out</Kicker>
      <div style={{ height: 48 }} />

      <Reveal delay={at(135.4)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontFamily: F.mono,
            fontSize: 78,
            color: C.white,
          }}
        >
          <span>y = W·x</span>
          <span
            style={{
              position: "relative",
              marginLeft: 22,
              color: C.danger,
              opacity: fade,
            }}
          >
            + b
            <span
              style={{
                position: "absolute",
                left: -6,
                right: -6,
                top: "54%",
                height: 5,
                borderRadius: 3,
                background: C.danger,
                boxShadow: glow(C.danger, 0.9),
                transformOrigin: "left center",
                scale: `${cut} 1`,
              }}
            />
          </span>
        </div>
      </Reveal>

      <div style={{ height: 34 }} />
      <ChipRow
        items={["attention projections", "feed-forward projections", "normalization"]}
        delay={at(139.4)}
        stagger={20}
        size={24}
        accent={C.gray}
      />

      <div style={{ height: 66 }} />
      <LevelLine at={at} />
    </AbsoluteFill>
  );
};

/**
 * Why a bias cannot ride along: three legal levels, and a float that lands
 * between two of them and never settles.
 */
const LevelLine: React.FC<{ at: (t: number) => number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const width = 1080;
  const notches = [
    { x: 0.12, label: "−1" },
    { x: 0.5, label: "0" },
    { x: 0.88, label: "+1" },
  ];

  const appear = interpolate(frame, [at(143.2), at(144.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const drop = interpolate(frame, [at(145.6), at(146.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  // Never settles on a notch: the offset keeps breathing between two levels.
  const wobble = Math.sin((frame - at(146.8)) / 11) * 26;
  const bx = 0.5 * width + 74 + wobble * drop;

  return (
    <div style={{ width, position: "relative", height: 150, opacity: appear }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 70,
          height: 2,
          background: `${C.gray}44`,
        }}
      />
      {notches.map((n) => (
        <div
          key={n.label}
          style={{
            position: "absolute",
            left: n.x * width - 40,
            top: 40,
            width: 80,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              background: C.neon,
              boxShadow: glow(C.neon, 0.8),
            }}
          />
          <span style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>
            {n.label}
          </span>
        </div>
      ))}

      <div
        style={{
          position: "absolute",
          left: bx - 90,
          top: 4,
          width: 180,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          opacity: drop,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>
          b = 0.0731…
        </span>
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: 7,
            background: C.danger,
            boxShadow: glow(C.danger, 1),
          }}
        />
      </div>
    </div>
  );
};

/** The hybrid the whole architecture is named for. */
export const W158A8: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 120 }}>
      <Kicker delay={at(153.9)}>W1.58 · A8</Kicker>
      <div style={{ height: 56 }} />
      <BitWidth
        label="weights"
        accent={C.neon}
        fields={[{ bits: 1.58 }]}
        total="1.58 bits"
        note="three values: −1, 0, +1"
        delay={at(155.6)}
        cell={30}
        labelWidth={230}
      />
      <div style={{ height: 50 }} />
      <BitWidth
        label="activations"
        accent={C.minimax}
        fields={[{ bits: 8 }]}
        note="256 levels — the signal keeps its resolution"
        delay={at(158.8)}
        cell={30}
        labelWidth={230}
      />
      <div style={{ height: 50 }} />
      <BitWidth
        label="was"
        accent={C.qwen}
        dim
        fields={[{ bits: 16 }]}
        delay={at(161.4)}
        cell={30}
        labelWidth={230}
      />
    </AbsoluteFill>
  );
};

/** The third symbol, and what it does that a sign bit cannot. */
export const ZeroIsAFilter: SceneComponent = ({ start }) => {
  const at = rel(start);
  const bt = rel(172.39);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(172.39)}>
        <SplitCompare
          delay={at(164.8)}
          centerGlyph="0"
          left={
            <AlphabetCard
              title="binary"
              set="{ −1, +1 }"
              tone={C.qwen}
              delay={at(165.0)}
              zeros={0}
            />
          }
          right={
            <AlphabetCard
              title="ternary"
              set="{ −1, 0, +1 }"
              tone={C.neon}
              delay={at(167.4)}
              zeros={0.34}
            />
          }
        />
      </Beat>

      <Beat from={at(172.39)} duration={at(187.77) - at(172.39)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 34 }}>
          <EdgeGraph cutAt={bt(174.6)} delay={bt(172.8)} />
          <Reveal delay={bt(182.2)} y={14}>
            <span style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>
              the connection is <span style={{ color: C.white }}>gone</span>, not small
            </span>
          </Reveal>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

const AlphabetCard: React.FC<{
  title: string;
  set: string;
  tone: string;
  zeros: number;
  delay: number;
}> = ({ title, set, tone, zeros, delay }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 22,
    }}
  >
    <Reveal delay={delay} y={16}>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 42,
          color: tone,
          textShadow: textGlow(tone, 0.8),
        }}
      >
        {title}
      </span>
    </Reveal>
    <Reveal delay={delay + 6} y={14}>
      <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>{set}</span>
    </Reveal>
    {/* Same two symbol colours on both sides: the only difference between the
        cards is whether the third symbol exists at all. */}
    <TernaryGrid
      rows={5}
      cols={8}
      zeros={zeros}
      seed={zeros === 0 ? 4 : 9}
      cell={54}
      gap={9}
      delay={delay + 12}
      stagger={0.9}
    />
  </div>
);

/** Five inputs into one unit; the zero-weighted ones stop existing. */
const EdgeGraph: React.FC<{ delay: number; cutAt: number }> = ({
  delay,
  cutAt,
}) => {
  const frame = useCurrentFrame();
  const w = 1080;
  const h = 400;
  const weights: (-1 | 0 | 1)[] = [1, 0, -1, 0, 1];

  const appear = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const cut = interpolate(frame, [cutAt, cutAt + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const inY = (i: number) => 46 + i * 78;
  const outY = h / 2;

  return (
    <svg width={w} height={h} style={{ opacity: appear }}>
      {weights.map((wt, i) => {
        const dead = wt === 0;
        const tone = dead ? C.gray : wt === 1 ? C.neon : C.teal;
        const alive = dead ? 1 - cut : 1;
        return (
          <g key={i}>
            <path
              d={`M 150 ${inY(i)} C 420 ${inY(i)}, 620 ${outY}, 880 ${outY}`}
              stroke={tone}
              strokeWidth={dead ? 2 : 3}
              fill="none"
              opacity={dead ? 0.12 + 0.5 * alive : 0.85}
              strokeDasharray={dead ? "8 8" : undefined}
            />
            <circle cx={110} cy={inY(i)} r={16} fill={`${C.minimax}33`} stroke={C.minimax} />
            {/* x = 519 is the curve's own midpoint, so the label sits on it. */}
            <text
              x={519}
              y={(inY(i) + outY) / 2 - 14}
              fill={dead ? C.gray : tone}
              fontFamily={F.mono}
              fontSize={26}
              textAnchor="middle"
              opacity={dead ? 0.35 + 0.65 * (1 - cut) : 1}
            >
              {wt === 1 ? "+1" : wt === -1 ? "−1" : "0"}
            </text>
          </g>
        );
      })}
      <circle
        cx={912}
        cy={outY}
        r={40}
        fill={`${C.neon}22`}
        stroke={C.neon}
        strokeWidth={2}
        style={{ filter: `drop-shadow(0 0 16px ${C.neon}66)` }}
      />
    </svg>
  );
};

/** The rule itself, one column at a time. */
export const AddOrSubtract: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 100 }}>
      <Kicker delay={at(188.3)}>one row of one matrix</Kicker>
      <div style={{ height: 46 }} />
      <AccumulateRule
        pairs={[
          { a: 37, w: 1 },
          { a: 12, w: -1 },
          { a: 88, w: 0 },
          { a: 5, w: 1 },
          { a: 64, w: -1 },
          { a: 21, w: 1 },
          { a: 9, w: 0 },
          { a: 40, w: 1 },
        ]}
        delay={at(189.0)}
        startAt={at(197.4)}
        every={24}
      />
      <div style={{ height: 54 }} />
      <Reveal delay={at(207.4)} y={16}>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 46,
            color: C.white,
            textShadow: textGlow(C.neon, 0.7),
          }}
        >
          y = Σ ± xᵢ
        </span>
      </Reveal>
    </AbsoluteFill>
  );
};
