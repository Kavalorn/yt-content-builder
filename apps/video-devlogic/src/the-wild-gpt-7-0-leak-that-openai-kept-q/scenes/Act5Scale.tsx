import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Contention } from "../../shared/Contention";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { LimitCurve } from "../../shared/LimitCurve";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { SwitchFabric } from "../../shared/SwitchFabric";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Why compute is the thing every lab is actually fighting over. */
export const ComputeBottleneck: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(288.1)} accent={C.neon}>
        The strategic bottleneck
      </Kicker>
      <div style={{ height: 60 }} />
      <Contention
        width={1380}
        height={380}
        delay={at(288.5)}
        demand={11}
        capacity={4}
        busy={4}
        demandLabel="runs a lab wants to start"
        capacityLabel="clusters big enough to hold one"
        queueLabel="everything else waits"
        queueAt={at(291.6)}
        accent={C.neon}
      />
    </AbsoluteFill>
  );
};

/** Five gigawatts, once against other power plants and once against houses. */
export const FiveGigawatts: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(295.1)} to={at(303.3)}>
        <Kicker delay={at(295.2)} accent={C.neon}>
          What 5 gigawatts is, next to things that already exist
        </Kicker>
        <div style={{ height: 56 }} />
        <BarCompare
          width={1340}
          barHeight={68}
          max={5000}
          delays={[at(295.6), at(297.6), at(299.6)]}
          items={[
            { label: "The Stargate plan", value: 5000, display: "5 GW", accent: C.neon },
            { label: "One large nuclear reactor", value: 1000, display: "~1 GW", accent: C.teal },
            { label: "A big AI cluster of 2022", value: 30, display: "~30 MW", accent: C.teal },
          ]}
        />
      </Phase>

      <Phase from={at(303.3)} to={at(308.3)}>
        <UnitGrid
          cols={30}
          rows={14}
          cell={26}
          gap={6}
          lit={420}
          litOver={60}
          delay={at(303.6)}
          accent={C.neon}
          unit="one cell = 10,000 homes"
          label="about four million households"
          sub="the same draw, continuously"
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The cooling problem drawn where it happens — in the millimetres between the
 * die and the coolant, not at the level of the building.
 */
export const Cooling: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(308.4)} to={at(315.6)}>
        <LayerStack
          width={1260}
          height={430}
          labelWidth={330}
          delay={at(308.7)}
          stagger={11}
          accent={C.neon}
          label="Inside a liquid-cooled rack"
          note="every watt that goes in has to come back out here"
          noteAt={at(312.2)}
          highlight={[0, 4]}
          highlightAt={at(312.2)}
          layers={[
            { label: "Coolant supply", sub: "cold in", thickness: 0.7, accent: C.neon },
            { label: "Cold plate", sub: "metal contact", thickness: 0.5, accent: C.teal },
            { label: "Accelerator package", sub: "where the heat is made", thickness: 1.2 },
            { label: "Board and power stages", thickness: 0.8, accent: C.teal },
            { label: "Return manifold", sub: "hot out", thickness: 0.7, accent: C.neon },
          ]}
        />
      </Phase>

      <Phase from={at(315.6)} to={at(321.04)}>
        <Kicker delay={at(315.9)} accent={C.neon}>
          What one hall has to solve at once
        </Kicker>
        <div style={{ height: 48 }} />
        <div style={{ display: "flex", gap: 36 }}>
          <FeatureCard
            delay={at(316.2)}
            width={420}
            height={330}
            accent={C.neon}
            icon={<Icon name="bolt" size={50} color={C.neon} />}
            title="Heat"
            value="industrial"
            sub="thermal output in the class of a heavy plant"
          />
          <FeatureCard
            delay={at(317.4)}
            width={420}
            height={330}
            accent={C.teal}
            icon={<Icon name="layers" size={50} color={C.teal} />}
            title="Structure"
            value="floor loading"
            sub="racks and coolant weigh what they weigh"
          />
          <FeatureCard
            delay={at(318.6)}
            width={420}
            height={330}
            accent={C.teal}
            icon={<Icon name="server" size={50} color={C.teal} />}
            title="Plumbing"
            value="to every die"
            sub="a leak anywhere stops the whole hall"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The network, and the one failure mode that makes it expensive: a switch is
 * shared, so losing one takes out everything hanging off it — and the only
 * defence is how recently the run wrote itself to disk.
 */
export const OpticalFabric: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(321.2)} to={at(336.2)}>
        <Kicker delay={at(321.4)} accent={C.neon}>
          Two million chips, one fabric
        </Kicker>
        <div style={{ height: 46 }} />
        <SwitchFabric
          width={1300}
          height={440}
          delay={at(321.8)}
          switches={4}
          nodes={16}
          switchLabel="optical switch"
          nodeLabel="node"
          traffic
          failAt={at(329.2)}
          failIndex={1}
          failLabel="gradients corrupted across every node behind it"
          accent={C.neon}
        />
      </Phase>

      <Phase from={at(336.2)} to={at(342.34)}>
        <Kicker delay={at(336.5)} accent={C.neon}>
          Which is why the run keeps saving itself
        </Kicker>
        <div style={{ height: 54 }} />
        <ScheduleLanes
          width={1400}
          span={12}
          delay={at(336.8)}
          stagger={0}
          laneHeight={82}
          labelWidth={300}
          ticks={["week 0", "4", "8", "12"]}
          overlap={{ from: 8, to: 10, label: "everything since the last save", at: at(339.0) }}
          lanes={[
            {
              label: "The training run",
              sub: "months, uninterrupted",
              spans: [
                { from: 0, to: 2, label: "save", accent: C.teal, at: at(337.0) },
                { from: 2, to: 4, label: "save", accent: C.teal, at: at(337.3) },
                { from: 4, to: 6, label: "save", accent: C.teal, at: at(337.6) },
                { from: 6, to: 8, label: "save", accent: C.teal, at: at(337.9) },
                { from: 8, to: 10, label: "lost", accent: C.danger, at: at(338.4) },
                { from: 10, to: 12, label: "resume", accent: C.teal, at: at(340.2) },
              ],
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The bill, in the only two units that matter to a scheduler. */
export const TheBill: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(342.6)} accent={C.neon}>
        What the meter reads
      </Kicker>
      <div style={{ height: 62 }} />
      <div style={{ display: "flex", gap: 90 }}>
        <StatCard
          delay={at(343.0)}
          value="$100B+"
          label="committed to infrastructure, and rising"
          accent={C.neon}
          size={132}
        />
        <StatCard
          delay={at(350.4)}
          value="$100k+"
          label="an hour of full cluster time"
          accent={C.neon}
          size={132}
        />
        <StatCard
          delay={at(353.2)}
          value="0"
          label="hours of idle the budget forgives"
          accent={C.danger}
          size={132}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Capacity being poured now, against anything that exists to run on it. */
export const Footprints: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <LimitCurve
        width={1340}
        height={520}
        delay={at(356.9)}
        drawDuration={54}
        ceiling={0.42}
        ceilingLabel="what any model available today needs"
        ceilingColor={C.teal}
        xLabel="2023 → 2027"
        yLabel="cluster scale"
        gapLabel="built for something that has not shipped"
        gapAt={at(361.4)}
        paths={[
          { label: "Clusters of the last generation", color: C.teal, capped: true, dashed: true },
          { label: "Capacity under construction", color: C.neon, delay: at(358.4) },
        ]}
      />
    </AbsoluteFill>
  );
};
