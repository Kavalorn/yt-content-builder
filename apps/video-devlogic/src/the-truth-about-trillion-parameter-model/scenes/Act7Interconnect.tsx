import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AllToAll } from "../../shared/AllToAll";
import { ChapterCard } from "../../shared/ChapterCard";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { ServerRack } from "../../shared/ServerRack";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { SwitchFabric } from "../../shared/SwitchFabric";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** One forward pass, cut into the slices the two lanes spend it on. */
const SERIAL = {
  compute: [
    { from: 0, to: 4 },
    { from: 25, to: 29 },
    { from: 50, to: 54 },
    { from: 75, to: 79 },
  ],
  network: [
    { from: 4, to: 25 },
    { from: 29, to: 50 },
    { from: 54, to: 75 },
    { from: 79, to: 100 },
  ],
};

/** Where the experts physically are, once there are more of them than fit on
 * one card. */
export const ExpertParallel: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <ServerRack
          delay={t(547.6)}
          stagger={7}
          width={520}
          height={620}
          title="one node"
          caption="expert parallelism"
          captionAt={t(554.4)}
          units={[
            { label: "GPU 0", sub: "experts 1–32" },
            { label: "GPU 1", sub: "experts 33–64" },
            { label: "GPU 2", sub: "experts 65–96" },
            { label: "GPU 3", sub: "experts 97–128" },
            { label: "GPU 4", sub: "experts 129–160" },
            { label: "GPU 5", sub: "experts 161–192" },
            { label: "GPU 6", sub: "experts 193–224" },
            { label: "GPU 7", sub: "experts 225–256" },
          ]}
        />

        <div style={{ width: 640 }}>
          <Title delay={t(548.2)} size={52} align="left">
            The layer does not fit on a card
          </Title>
          <div style={{ height: 34 }} />
          <Sub delay={t(555.6)} size={36} color={C.gray} align="left">
            So the token has to travel to the expert — and come back.
          </Sub>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Two global exchanges, on every sparse layer, drawn as the same wires
 * running in two directions. */
export const TwoExchanges: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const combining = frame >= t(572.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(561.1)}>Two all-to-all exchanges · every sparse layer</Kicker>

      <div style={{ height: 40 }} />

      <AllToAll
        delay={t(561.6)}
        width={1440}
        height={470}
        nodes={8}
        topLabel={combining ? "experts that did the work" : "where the tokens are"}
        bottomLabel={combining ? "back to the token's own node" : "where their experts are"}
        phase={combining ? "combine" : "dispatch"}
        at={t(567.1)}
        travel={46}
        irregular
      />

      <div style={{ height: 30 }} />

      <div style={{ display: "flex", gap: 40 }}>
        {[
          { name: "dispatch", at: 566.9, live: !combining },
          { name: "combine", at: 572.6, live: combining },
        ].map((p) => (
          <Reveal key={p.name} delay={t(p.at)} duration={12} y={14}>
            <div
              style={{
                padding: "14px 34px",
                borderRadius: 999,
                fontFamily: F.mono,
                fontSize: 28,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: p.live ? C.neon : C.gray,
                border: `1px solid ${p.live ? `${C.neon}aa` : `${C.panel}`}`,
                background: p.live ? `${C.neon}12` : "transparent",
                boxShadow: p.live ? glow(C.neon, 0.35) : "none",
              }}
            >
              {p.name}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Why this traffic is worse than the traffic a dense model makes. */
export const Irregular: SceneComponent = ({ start }) => {
  const t = rel(start);

  const blocks = (sizes: number[], color: string) => (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 130 }}>
      {sizes.map((s, i) => (
        <div
          key={i}
          style={{
            width: 38,
            height: s,
            borderRadius: 4,
            background: `${color}55`,
            border: `1px solid ${color}aa`,
          }}
        />
      ))}
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={t(578.17)} to={t(590.8)}>
        <SplitCompare
          delay={t(578.5)}
          centerGlyph={<span style={{ fontFamily: F.mono, fontSize: 38 }}>vs</span>}
          left={
            <Panel delay={t(578.7)} width={600} height={400} accent={C.gray}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
                dense · all-reduce
              </div>
              <div style={{ height: 12 }} />
              <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
                the same tensor, every step
              </div>
              <div style={{ height: 40 }} />
              {blocks([80, 80, 80, 80, 80, 80, 80], C.gray)}
            </Panel>
          }
          right={
            <Panel delay={t(585.4)} width={600} height={400} accent={C.danger} active>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 40,
                  color: C.white,
                  textShadow: textGlow(C.danger, 0.6),
                }}
              >
                sparse · all-to-all
              </div>
              <div style={{ height: 12 }} />
              <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
                whatever the router just decided
              </div>
              <div style={{ height: 40 }} />
              {blocks([26, 118, 54, 12, 92, 38, 70], C.danger)}
            </Panel>
          }
        />
      </Phase>

      <Phase from={t(590.8)} to={t(596.99)}>
        <FunctionPlot
          delay={t(591.3)}
          drawDuration={44}
          width={1080}
          height={470}
          xRange={[0, 8]}
          yRange={[0, 64]}
          xLabel="nodes taking part"
          yLabel="messages per layer"
          curves={[{ label: "all-to-all", color: C.danger, f: (x) => x * x }]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The number that makes the whole act worth an act. */
export const EightyFour: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(596.99)} to={t(603.1)}>
        <AllToAll
          delay={t(597.3)}
          width={1440}
          height={440}
          nodes={8}
          topLabel="rack A"
          bottomLabel="rack B · down the hall, over fibre"
          phase="dispatch"
          at={t(597.9)}
          travel={70}
          irregular
          congested
          congestedAt={t(599.8)}
          congestedLabel="congestion the moment traffic leaves the rack"
        />
      </Phase>

      <Phase from={t(603.1)} to={t(615.01)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <ScheduleLanes
            delay={t(603.6)}
            stagger={5}
            span={100}
            width={1440}
            laneHeight={82}
            labelWidth={280}
            ticks={["one forward pass", "", "", "", "and the next one"]}
            lanes={[
              {
                label: "compute cores",
                sub: "the part you paid for",
                accent: C.neon,
                spans: SERIAL.compute,
              },
              {
                label: "network",
                sub: "moving tokens to experts",
                accent: C.danger,
                spans: SERIAL.network,
              },
            ]}
          />
          <div style={{ height: 50 }} />
          <Reveal delay={t(607.5)} y={18}>
            <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
              <StatCard
                value="84%"
                label="of the forward pass, in unoptimised clusters"
                accent={C.danger}
                delay={0}
              />
              <Sub delay={t(610.0)} size={32} color={C.gray}>
                spent waiting for packets to cross a room
              </Sub>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the industry built to get the number down. */
export const Fabric: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(615.01)} to={t(625.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <SwitchFabric
            delay={t(615.4)}
            width={1400}
            height={430}
            switches={4}
            nodes={24}
            switchLabel="NVLink switches"
            nodeLabel="every GPU, one hop from every other"
            traffic
            accent={C.neon}
          />
          <div style={{ height: 28 }} />
          <Reveal delay={t(621.4)} y={18}>
            <StatCard
              value="NVL72"
              label="72 GPUs · one non-blocking domain"
              accent={C.neon}
              delay={0}
              align="center"
            />
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(625.8)} to={t(632.87)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(626.4)}>Megakernels</Kicker>
          <div style={{ height: 40 }} />
          <ScheduleLanes
            delay={t(626.7)}
            stagger={5}
            span={100}
            width={1420}
            laneHeight={82}
            labelWidth={280}
            overlap={{ from: 6, to: 96, label: "both, at the same time", at: t(628.6) }}
            lanes={[
              {
                label: "matrix math",
                accent: C.neon,
                spans: [{ from: 4, to: 98 }],
              },
              {
                label: "transfers",
                accent: C.qwen,
                spans: [{ from: 6, to: 96 }],
              },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const ActEightCard: SceneComponent = () => (
  <ChapterCard
    index="08"
    showKicker={false}
    title="The paradox at home"
    subtitle="easy arithmetic you cannot afford to store"
  />
);
