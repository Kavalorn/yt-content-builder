import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChapterCard } from "../../shared/ChapterCard";
import { ChipRow } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { LayerStack } from "../../shared/LayerStack";
import { MemoryWall } from "../../shared/MemoryWall";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Where the parameters actually live. The stack is drawn in physical order
 * because the rest of the film argues about one of these slabs and not the
 * other.
 */
export const EveryToken: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <LayerStack
        delay={t(82.2)}
        stagger={5}
        width={1180}
        height={470}
        labelWidth={430}
        label="one transformer block"
        highlight={[1, 3]}
        highlightAt={t(89.6)}
        note="≈ 2/3 of every parameter in the model"
        noteAt={t(90.4)}
        layers={[
          { label: "attention", sub: "mixes the sequence", thickness: 1 },
          { label: "feed-forward", sub: "where the knowledge sits", thickness: 2 },
          { label: "attention", thickness: 1 },
          { label: "feed-forward", thickness: 2 },
        ]}
      />

      <div style={{ height: 40 }} />

      <Reveal delay={t(83.6)}>
        <Sub delay={0} size={38} color={C.gray}>
          One token in — and all of it runs.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The scaling law nobody could get around: the bill is the size. */
export const LinearCost: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(95.2)} size={52}>
        Twice the model, twice the bill — for every word
      </Title>

      <div style={{ height: 44 }} />

      <FunctionPlot
        delay={t(96.3)}
        drawDuration={46}
        width={1100}
        height={470}
        xRange={[0, 2]}
        yRange={[0, 2]}
        xLabel="parameters"
        yLabel="compute per token"
        marks={[{ x: 1.8, label: "1.8T", color: C.danger, at: t(102.1) }]}
        curves={[{ label: "dense network", color: C.danger, f: (x) => x }]}
      />
    </AbsoluteFill>
  );
};

/**
 * The analogy, drawn as the thing it is really about: a trivial query, and
 * the entire specialist library consulted for it anyway.
 */
export const VillageDoctor: SceneComponent = ({ start }) => {
  const t = rel(start);

  const fields = [
    "neurosurgery",
    "oncology",
    "cardiology",
    "genetics",
    "toxicology",
    "radiology",
    "immunology",
    "orthopaedics",
    "psychiatry",
    "nephrology",
    "virology",
    "paediatrics",
  ];

  return (
    <AbsoluteFill>
      <Phase from={t(106.26)} to={t(113.0)}>
        <Kicker delay={t(106.6)}>The cost of one ordinary word</Kicker>
        <div style={{ height: 40 }} />
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 96,
            color: C.white,
            textShadow: textGlow(C.danger, 0.8),
          }}
        >
          <CountUp to={360_000_000_000} delay={t(107.4)} duration={52} group />
        </div>
        <div style={{ height: 22 }} />
        <Sub delay={t(109.8)} size={38} color={C.gray}>
          multiply-accumulates, to predict the word “the”
        </Sub>
      </Phase>

      <Phase from={t(113.0)} to={t(129.16)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              padding: "20px 44px",
              borderRadius: 14,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}14`,
              fontFamily: F.bold,
              fontSize: 46,
              color: C.white,
            }}
          >
            patient: mild fever
          </div>

          <div style={{ height: 46 }} />

          <ChipRow
            items={fields}
            delay={t(118.6)}
            stagger={3}
            size={30}
            accent={C.danger}
            justify="center"
            style={{ maxWidth: 1320 }}
          />

          <div style={{ height: 52 }} />

          <Reveal delay={t(121.4)} y={18}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 44,
                color: C.danger,
                textShadow: textGlow(C.danger, 0.6),
              }}
            >
              every one of them read, every single time
            </div>
          </Reveal>

          <div style={{ height: 30 }} />

          <Reveal delay={t(124.6)} y={16}>
            <Sub delay={0} size={34} color={C.gray}>
              The knowledge is free to store. Reading it is not.
            </Sub>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The bottleneck is not the arithmetic. It is the distance the weights have to
 * travel before any arithmetic can happen.
 */
export const BandwidthBound: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(129.16)} to={t(144.0)}>
        <MemoryWall
          delay={t(129.5)}
          width={1460}
          computeLabel="compute cores"
          computeSub="idle, waiting"
          memoryLabel="HBM"
          memorySub="where the weights live"
          payload="one weight"
          trafficAt={t(133.9)}
          travel={40}
          moveCost={0.92}
          computeCost={0.12}
          moveLabel="fetching the weights"
          computeCostLabel="using them"
          costsAt={t(139.5)}
        />
      </Phase>

      <Phase from={t(144.0)} to={t(150.14)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(144.4)}>Decoding one token at a time</Kicker>
          <div style={{ height: 46 }} />
          <BarCompare
            delay={t(145.0)}
            stagger={16}
            width={1000}
            barHeight={62}
            max={340}
            items={[
              {
                label: "what the GPU needs to stay busy",
                value: 300,
                display: "~300 ops / byte",
                accent: C.gray,
              },
              {
                label: "what small-batch decoding delivers",
                value: 2,
                display: "~2 ops / byte",
                accent: C.danger,
              },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The wall, and the standing of the evidence for it. */
export const TheWall: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimCard
        delay={t(150.4)}
        width={1300}
        headline="A dense 1.8T model was never going to ship"
        source="industry consensus · leaked internal documents"
        status="reported"
        statusAt={t(154.4)}
        lines={[
          "1.8T parameters · all of them per token",
          "thousands of TFLOPs for a single word",
        ]}
      />

      <div style={{ height: 54 }} />

      <Reveal delay={t(162.6)} y={20}>
        <StatCard
          value="months"
          label="from launch to bankruptcy, on electricity alone"
          accent={C.danger}
          delay={0}
          align="center"
        />
      </Reveal>
    </AbsoluteFill>
  );
};

export const ActThreeCard: SceneComponent = () => (
  <ChapterCard
    index="03"
    showKicker={false}
    title="Conditional computation"
    subtitle="hold the knowledge, skip the bill"
  />
);
