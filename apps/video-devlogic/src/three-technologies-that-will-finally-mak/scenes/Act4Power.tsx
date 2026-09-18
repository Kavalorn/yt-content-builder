import React from "react";
import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { MemoryWall } from "../../shared/MemoryWall";
import { PowerRail } from "../../shared/PowerRail";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { ShiftRail } from "../components/Shifts";
import { rel, type SceneComponent } from "../timeline";

const column: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 46,
};

const mono = (size: number, color: string): React.CSSProperties => ({
  fontFamily: F.mono,
  fontSize: size,
  letterSpacing: 2,
  color,
});

/** What a stack of used cards asks of the wall socket. */
export const WattsFromTheWall: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <PowerRail
        width={1400}
        capacity={1440}
        scaleMax={1800}
        capacityLabel="15 A wall circuit · continuous limit"
        totalLabel="continuous draw at the wall"
        delay={at(204.7)}
        note="every one of those watts also leaves the room as heat"
        noteAt={at(215.3)}
        loads={[
          { label: "RTX 3090", watts: 350, at: at(205.3) },
          { label: "a second RTX 3090", watts: 350, at: at(210.4) },
          { label: "the rest of the machine", watts: 300, accent: C.gray, at: at(212.6) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The bill, done as arithmetic so the tariff stays the viewer's own number. */
export const TheMonthlyBill: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(225.21)}>
        <div style={{ ...column, gap: 40 }}>
          <Kicker delay={at(220.4)} accent={C.danger}>
            One machine, left running
          </Kicker>
          <Reveal delay={at(220.8)} y={18}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
              <span style={mono(46, C.white)}>500 W × 24 h × 30 days</span>
              <span style={mono(46, C.gray)}>=</span>
              <span style={mono(52, C.neon)}>360 kWh</span>
            </div>
          </Reveal>
          <Reveal delay={at(222.4)} y={18}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
              <span style={mono(46, C.white)}>360 kWh × $0.30</span>
              <span style={mono(46, C.gray)}>=</span>
              <span style={{ ...mono(76, C.danger), fontFamily: F.bold }}>
                <CountUp to={108} prefix="$" delay={at(222.9)} duration={26} /> / month
              </span>
            </div>
          </Reveal>
          <Sub delay={at(223.9)} size={28}>
            the tariff is the one number you fill in yourself
          </Sub>
        </div>
      </Phase>

      <Phase from={at(225.21)} to={at(230.17)}>
        <div style={{ ...column, gap: 34 }}>
          <Icon name="bolt" size={110} color={C.danger} />
          <Sub delay={at(225.6)} size={44} color={C.white}>
            an unstable circuit turns into one more box you have to buy
          </Sub>
          <Chip delay={at(227.2)} size={32} accent={C.danger}>
            battery backup · sized for a kilowatt
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Shift one, then the residency rule that makes it work. */
export const DenseThenMoe: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(239.77)}>
        <div style={{ ...column, gap: 70 }}>
          <ShiftRail active={0} activeAt={at(235.9)} delay={at(230.5)} stagger={7} />
          <Sub delay={at(231.2)} size={36} color={C.white}>
            the first fix is not on the shopping list · it is in the software
          </Sub>
        </div>
      </Phase>

      <Phase from={at(239.77)} to={at(244.89)}>
        <ExpertGrid
          mode="dense"
          cols={30}
          rows={12}
          cell={34}
          gap={7}
          delay={at(240.0)}
          stagger={0.35}
          accent={C.danger}
          label="dense model"
          sub="every parameter, on every token"
        />
      </Phase>

      <Phase from={at(244.89)} to={at(248.55)}>
        <ExpertGrid
          mode="moe"
          active={20}
          cols={30}
          rows={12}
          cell={34}
          gap={7}
          delay={at(245.1)}
          stagger={0.35}
          label="mixture of experts"
          sub="a handful of experts, chosen per token"
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The two numbers that pull in opposite directions. */
export const TotalVersusActive: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(257.65)}>
        <div style={column}>
          <Kicker delay={at(248.9)}>A leading open MoE model</Kicker>
          <BarCompare
            width={1280}
            barHeight={70}
            delays={[at(249.3), at(253.0)]}
            items={[
              {
                label: "parameters in the file",
                value: 671,
                display: "671B",
                accent: C.danger,
              },
              {
                label: "parameters touched per token",
                value: 37,
                display: "37B",
                accent: C.neon,
              },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(257.65)} to={at(262.87)}>
        <div style={{ display: "flex", gap: 60 }}>
          <FeatureCard
            width={520}
            delay={at(257.9)}
            accent={C.neon}
            icon={<Icon name="cpu" size={54} color={C.neon} />}
            title="Arithmetic per token"
            value="37B"
            sub="a desktop can carry this"
          />
          <FeatureCard
            width={520}
            delay={at(259.2)}
            accent={C.danger}
            icon={<Icon name="database" size={54} color={C.danger} />}
            title="Weights to keep somewhere"
            value="671B"
            sub="all of it, all the time"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The division of labour between the card and the cheap memory next to it. */
export const HotAndCold: SceneComponent = ({ start }) => {
  const at = rel(start);

  const tags = (
    <div
      style={{
        width: 1420,
        display: "flex",
        justifyContent: "space-between",
        marginTop: 40,
      }}
    >
      <Chip delay={at(267.0)} size={30}>
        the experts that keep getting picked
      </Chip>
      <Chip delay={at(271.1)} size={30} accent={C.gray}>
        the ones that mostly sit idle
      </Chip>
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(275.61)}>
        <div style={column}>
          <MemoryWall
            width={1420}
            delay={at(263.2)}
            computeLabel="GPU"
            computeSub="24 GB VRAM"
            memoryLabel="system RAM"
            memorySub="128 GB, cheap"
          />
          {tags}
        </div>
      </Phase>

      <Phase from={at(275.61)} to={at(280.47)}>
        <div style={column}>
          <MemoryWall
            width={1420}
            delay={at(263.2)}
            computeLabel="GPU"
            computeSub="24 GB VRAM"
            memoryLabel="system RAM"
            memorySub="128 GB, cheap"
            payload="expert"
            trafficAt={at(275.9)}
            travel={40}
          />
          {tags}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the streaming costs, and who else it now works for. */
export const TinyDelay: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(285.43)}>
        <div style={column}>
          <Kicker delay={at(280.7)}>How fast the weights can arrive</Kicker>
          <BarCompare
            width={1320}
            barHeight={64}
            delays={[at(281.0), at(282.0)]}
            items={[
              {
                label: "already on the card",
                value: 936,
                display: "936 GB/s",
                accent: C.neon,
              },
              {
                label: "streamed across the motherboard · PCIe 4.0 ×16",
                value: 32,
                display: "≈ 32 GB/s",
                accent: C.danger,
              },
            ]}
          />
          <Sub delay={at(283.4)} size={34} color={C.white}>
            that gap is the whole price of not owning 72 GB of VRAM
          </Sub>
        </div>
      </Phase>

      <Phase from={at(285.43)} to={at(290.77)}>
        <div style={{ ...column, gap: 36 }}>
          <StatCard
            size={170}
            accent={C.qwen}
            delay={at(285.7)}
            label="throughput on Radeon, after a driver stack update"
            value={<CountUp to={60} prefix="+" suffix="%" delay={at(285.9)} duration={30} />}
          />
          <Chip delay={at(288.2)} size={30} accent={C.qwen}>
            vendor-reported
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Two stacks are viable now — and both of them still cross the same bus. */
export const StillABus: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(294.95)}>
        <div style={{ ...column, gap: 40 }}>
          <Kicker delay={at(291.0)}>Runs the same models today</Kicker>
          <ChipRow
            items={["NVIDIA · CUDA", "AMD · ROCm"]}
            delay={at(291.4)}
            stagger={14}
            size={44}
          />
        </div>
      </Phase>

      <Phase from={at(294.95)} to={at(299.92)}>
        <MemoryWall
          width={1420}
          delay={at(295.0)}
          computeLabel="GPU"
          computeSub="fast, small"
          memoryLabel="system RAM"
          memorySub="slow, large"
          payload="expert"
          trafficAt={at(295.2)}
          travel={34}
          moveCost={0.92}
          computeCost={0.16}
          moveLabel="getting the weights across"
          computeCostLabel="doing the arithmetic"
          costsAt={at(295.8)}
        />
      </Phase>
    </AbsoluteFill>
  );
};
