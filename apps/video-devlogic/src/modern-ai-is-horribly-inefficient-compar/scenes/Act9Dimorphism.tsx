import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { CircuitGraph } from "../../shared/CircuitGraph";
import { FeatureCard } from "../../shared/FeatureCard";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { UnitGrid } from "../../shared/UnitGrid";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F } from "../../shared/theme";
import { FlyBrainMap } from "../components/FlyBrainMap";
import { NeuronArbor } from "../components/NeuronArbor";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 90,
};

/** One track in, two tracks out, and a blade that decides which. */
const RailSwitch: React.FC<{ throwAt: number; signalAt?: number; delay: number }> = ({
  throwAt,
  signalAt,
  delay,
}) => {
  const frame = useCurrentFrame();
  const W = 980;
  const H = 360;
  const thrown = interpolate(frame, [throwAt, throwAt + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const enter = interpolate(frame, [delay, delay + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const sig =
    signalAt === undefined
      ? -1
      : interpolate(frame, [signalAt, signalAt + 34], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  const junction = { x: 400, y: 180 };
  const up = { x: W - 40, y: 66 };
  const down = { x: W - 40, y: 300 };
  const bladeX = junction.x + 96;
  const bladeY = junction.y + (thrown < 0.5 ? -1 : 1) * 0;

  return (
    <svg width={W} height={H} style={{ display: "block", opacity: enter }}>
      {[-7, 7].map((o) => (
        <g key={o} stroke={`${C.gray}88`} strokeWidth={3} fill="none">
          <line x1={40} y1={junction.y + o} x2={junction.x} y2={junction.y + o} />
          <path
            d={`M${junction.x},${junction.y + o} Q${junction.x + 200},${junction.y + o} ${up.x},${up.y + o}`}
            opacity={0.35 + 0.65 * (1 - thrown)}
            stroke={thrown < 0.5 ? C.neon : `${C.gray}88`}
          />
          <path
            d={`M${junction.x},${junction.y + o} Q${junction.x + 200},${junction.y + o} ${down.x},${down.y + o}`}
            opacity={0.35 + 0.65 * thrown}
            stroke={thrown >= 0.5 ? C.qwen : `${C.gray}88`}
          />
        </g>
      ))}
      <line
        x1={junction.x}
        y1={bladeY}
        x2={bladeX}
        y2={junction.y + (thrown * 2 - 1) * 34}
        stroke={C.white}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx={junction.x} cy={junction.y} r={9} fill={C.white} />
      {sig >= 0 ? (
        <circle
          cx={40 + (junction.x - 40) * Math.min(1, sig * 2)}
          cy={junction.y}
          r={11}
          fill={C.neon}
          opacity={sig > 0 ? 1 : 0}
          style={{ filter: `drop-shadow(0 0 14px ${C.neon})` }}
        />
      ) : null}
      <text x={W - 60} y={up.y - 26} fill={C.gray} fontFamily={F.regular} fontSize={24} textAnchor="end">
        route A
      </text>
      <text x={W - 60} y={down.y + 46} fill={C.gray} fontFamily={F.regular} fontSize={24} textAnchor="end">
        route B
      </text>
    </svg>
  );
};

/** Two datasets, two years, and the first difference between them. */
export const TwoMaps: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <div style={{ display: "flex", gap: 130, alignItems: "flex-end" }}>
        {[
          { label: "female · FlyWire · 2024", accent: C.qwen, d: at(0.96) },
          { label: "male · MaleCNS · 2026", accent: C.neon, d: at(2.2) },
        ].map((m) => (
          <div key={m.label} style={{ textAlign: "center" }}>
            <FlyBrainMap
              width={310}
              accent={m.accent}
              delay={m.d}
              fill={1}
              fillAt={m.d + 10}
              fillOver={60}
            />
            <div style={{ fontFamily: F.bold, fontSize: 26, color: C.white, marginTop: 10 }}>
              {m.label}
            </div>
          </div>
        ))}
      </div>
      <div style={{ height: 56 }} />
      <BarCompare
        items={[
          { label: "female · total brain cells", value: 1.3, display: "+30%", accent: C.qwen },
          { label: "male · total brain cells", value: 1.0, display: "baseline" },
        ]}
        max={1.45}
        delays={[at(10.0), at(11.6)]}
        width={1120}
        barHeight={62}
      />
    </AbsoluteFill>
  );
};

/** The count is not where the difference lives. The connections are. */
export const NotCellCounts: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 60 }}>
      <UnitGrid
        cols={122}
        rows={60}
        cell={7}
        gap={3}
        label="7,319"
        unit="one cell = one matched cell type"
        accent={C.teal}
        delay={at(0.3)}
        litOver={60}
        marks={Array.from({ length: 114 }, (_, i) => ({
          index: (i * 2731 + 419) % 7320,
          color: C.qwen,
          at: at(6.4) + (i % 24) * 1.2,
        }))}
      />
      <div style={{ maxWidth: 400 }}>
        <Kicker delay={at(0.1)}>Wiring, not headcount</Kicker>
        <div style={{ height: 40 }} />
        <StatCard
          value="114"
          label="cell types that connect differently in each sex"
          align="flex-start"
          size={116}
          accent={C.qwen}
          delay={at(8.2)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Types that exist on one side of the species only. */
export const ExclusiveTypes: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <div style={{ display: "flex", gap: 50 }}>
        <FeatureCard
          title="Male only"
          value="262"
          sub="cell types with no female counterpart"
          width={520}
          delay={at(0.3)}
        />
        <FeatureCard
          title="Female only"
          value="69"
          sub="cell types with no male counterpart"
          width={520}
          accent={C.qwen}
          delay={at(2.6)}
        />
      </div>
      <div style={{ height: 66 }} />
      <Reveal delay={at(7.1)} y={20}>
        <StatCard value="3.8%" label="of male neurons are wired sex-specifically" size={110} />
      </Reveal>
    </AbsoluteFill>
  );
};

/** The same cell in both animals, and the branches only one of them grows. */
export const Aotu008: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Reveal delay={at(0.3)} y={16}>
        <Chip size={28} solid>
          AOTU008
        </Chip>
      </Reveal>
      <div style={{ height: 24 }} />
      <div style={{ display: "flex", gap: 170 }}>
        <NeuronArbor
          width={400}
          height={370}
          seed={6}
          color={C.qwen}
          delay={at(0.8)}
          label="female"
          sub="the reference shape"
        />
        <NeuronArbor
          width={400}
          height={370}
          seed={6}
          color={C.neon}
          extra={2}
          extraColor={C.neon}
          extraAt={at(5.2)}
          delay={at(1.2)}
          label="male"
          sub="two branches the female never grows"
        />
      </div>
    </AbsoluteFill>
  );
};

/** What sets the difference, in the metaphor the papers themselves use. */
export const RailwaySwitch: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Set once, during development</Kicker>
      <div style={{ height: 30 }} />
      <div style={{ display: "flex", gap: 24 }}>
        <Chip delay={at(0.5)} size={27}>
          fruitless
        </Chip>
        <Chip delay={at(1.6)} size={27} accent={C.qwen}>
          doublesex
        </Chip>
      </div>
      <div style={{ height: 30 }} />
      <RailSwitch delay={at(2.4)} throwAt={at(6.3)} signalAt={at(10.4)} />
      <div style={{ height: 10 }} />
      <Sub delay={at(10.6)} size={31} align="center">
        Both animals smell the same molecule, with the same antennae
      </Sub>
    </AbsoluteFill>
  );
};

/** One input, two anatomies, two different behaviours out. */
export const SameInput: SceneComponent = () => {
  const at = off;

  const graph = (
    pathEnd: number,
    endLabel: string,
    color: string,
    pathAt: number,
    pulseAt: number,
  ) => (
    <CircuitGraph
      layers={[
        { label: "antenna", nodes: 4 },
        { nodes: 8 },
        { nodes: 8 },
        { label: "behaviour", nodes: 3 },
      ]}
      path={[1, 3, 5, pathEnd]}
      pathLabels={[null, null, null, endLabel]}
      pathColor={color}
      pathAt={pathAt}
      pulseAt={pulseAt}
      pulseEvery={40}
      width={640}
      height={360}
      nodeRadius={10}
      seed={4}
      delay={at(0.3)}
      stagger={7}
    />
  );

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(18.9)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>Identical signal at the antenna</Kicker>
          <div style={{ height: 34 }} />
          <SplitCompare
            delay={at(0.3)}
            gap={70}
            centerGlyph=""
            left={
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, marginBottom: 12 }}>
                  male wiring
                </div>
                {graph(0, "fight", C.danger, at(4.0), at(4.6))}
              </div>
            }
            right={
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, marginBottom: 12 }}>
                  female wiring
                </div>
                {graph(2, "court", C.qwen, at(10.4), at(11.0))}
              </div>
            }
          />
          {/* room for the column captions, which sit below each graph box */}
          <div style={{ height: 100 }} />
          <Mono delay={at(14.3)} size={30}>
            same input, same code — different traces
          </Mono>
        </div>
      </Phase>

      <Phase from={at(18.7)} to={at(26.93)}>
        <Kicker delay={at(18.9)}>And yet</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(19.3)} size={86} align="center">
          A perfect map is still missing a layer
        </Title>
      </Phase>
    </AbsoluteFill>
  );
};
