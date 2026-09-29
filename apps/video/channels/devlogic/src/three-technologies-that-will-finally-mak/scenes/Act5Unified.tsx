import React from "react";
import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { MemoryArena } from "../../shared/MemoryArena";
import { MemoryStack } from "../../shared/MemoryStack";
import { MemoryWall } from "../../shared/MemoryWall";
import { PowerRail } from "../../shared/PowerRail";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SiliconDie } from "../../shared/SiliconDie";
import { StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { ShiftRail } from "../components/Shifts";
import { rel, type SceneComponent } from "../timeline";

const column: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 46,
};

/** Shift two, and the arrangement it replaces. */
export const TwoPools: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(305.54)}>
        <ShiftRail active={1} activeAt={at(301.0)} done={[0]} delay={at(300.3)} stagger={6} />
      </Phase>

      <Phase from={at(305.54)} to={at(315.14)}>
        <div style={column}>
          <MemoryWall
            width={1420}
            delay={at(305.9)}
            computeLabel="CPU"
            computeSub="its own memory pool"
            memoryLabel="GPU"
            memorySub="its own memory pool"
            payload="every tensor"
            trafficAt={at(311.3)}
            travel={36}
          />
          <Chip delay={at(311.6)} size={32} accent={C.danger}>
            one narrow link, and everything has to use it
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The same diagram with the expensive part deleted. */
export const OnePool: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <MemoryWall
        width={1420}
        delay={at(315.2)}
        computeLabel="CPU"
        computeSub="one pool"
        memoryLabel="GPU"
        memorySub="the same pool"
        fused
        fusedAt={at(315.7)}
        fusedNote="nothing has to be copied to be seen by both"
      />
    </AbsoluteFill>
  );
};

/** The existence proof, at a price nobody calls affordable. */
export const AppleProof: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(328.3)}>
        <div style={column}>
          <Kicker delay={at(320.9)}>Proved at the high end</Kicker>
          <StatCard
            size={200}
            delay={at(324.7)}
            label="unified memory in one desktop · top configuration"
            value="512 GB"
          />
        </div>
      </Phase>

      <Phase from={at(328.3)} to={at(336.86)}>
        <div style={column}>
          <BarCompare
            width={1300}
            barHeight={66}
            delays={[at(328.6), at(329.5)]}
            items={[
              {
                label: "a card talking to the CPU over PCIe",
                value: 32,
                display: "≈ 32 GB/s",
                accent: C.danger,
              },
              {
                label: "a processor talking to its own unified pool",
                value: 1000,
                display: "> 1 TB/s",
                accent: C.neon,
              },
            ]}
          />
          <Chip delay={at(332.3)} size={34}>
            the whole model resident · nothing offloaded, nothing cut down
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The catch, and the name of the thing that removes it. */
export const FiveThousandDollars: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(341.34)}>
        <div style={column}>
          <StatCard
            size={200}
            accent={C.danger}
            delay={at(337.1)}
            label="what that configuration costs to walk in with"
            value="$5,000"
          />
        </div>
      </Phase>

      <Phase from={at(341.34)} to={at(346.64)}>
        <div style={{ ...column, gap: 30 }}>
          <Kicker delay={at(341.6)}>The consumer version of the same idea</Kicker>
          <Title delay={at(341.9)} size={104}>
            Strix Halo
          </Title>
          <Sub delay={at(343.4)} size={36} color={C.white}>
            processor, graphics and memory controller on one package
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The floorplan: what the silicon is actually spent on. */
export const StrixHalo: SceneComponent = ({ start }) => {
  const at = rel(start);

  const blocks = [
    { label: "16 CPU cores", sub: "two clusters", span: 1.6 },
    { label: "integrated graphics", sub: "40 compute units", span: 2.0, accent: C.neon },
    {
      label: "memory controller",
      sub: "256-bit LPDDR5X",
      span: 1.05,
      cells: true,
      accent: C.qwen,
    },
  ];

  const capacity = (
    <Chip delay={at(352.4)} size={34}>
      up to 128 GB of it, addressed directly
    </Chip>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(356.76)}>
        <div style={{ ...column, gap: 40 }}>
          <SiliconDie
            width={1300}
            height={470}
            delay={at(347.0)}
            stagger={9}
            label="one package"
            blocks={blocks}
          />
          {capacity}
        </div>
      </Phase>

      <Phase from={at(356.76)} to={at(365.78)}>
        <div style={{ ...column, gap: 40 }}>
          <SiliconDie
            width={1300}
            height={470}
            delay={at(347.0)}
            stagger={9}
            label="one package"
            blocks={blocks}
            active={2}
            activeAt={at(357.1)}
            note="no dedicated video memory · 256 GB/s to the shared pool"
            noteAt={at(360.9)}
          />
          {capacity}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The setting a builder actually changes, and what then fits. */
export const NinetySixGigabytes: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(376.4)}>
        <div style={column}>
          <MemoryArena
            slots={128}
            cols={32}
            cell={34}
            width={1260}
            delay={at(366.2)}
            label="128 GB unified · one cell per gigabyte"
            note="one line in the firmware settings, not a purchase"
            noteAt={at(373.4)}
            regions={[
              {
                from: 32,
                to: 128,
                label: "dedicated to graphics · 96 GB",
                accent: C.neon,
                at: at(371.9),
              },
              { from: 0, to: 128, label: "one pool", accent: C.teal, at: at(366.5) },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(376.4)} to={at(381.96)}>
        <div style={column}>
          <MemoryStack
            width={1300}
            height={86}
            capacity={96}
            scaleMax={128}
            capacityLabel="96 GB dedicated"
            delay={at(376.7)}
            segments={[{ label: "70B model · 4-bit weights", gb: 40, display: "≈ 40 GB" }]}
            schematic="4 bits per parameter"
          />
          <Chip delay={at(378.9)} size={32}>
            and the room left over is the context window
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The same wall socket as act four, with almost nothing on it. */
export const OneTwentyWatts: SceneComponent = ({ start }) => {
  const at = rel(start);

  const gone = ["a kilowatt supply", "three used cards", "the fan noise"];

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(391.0)}>
        <div style={{ ...column, gap: 60 }}>
          <PowerRail
            width={1400}
            capacity={1440}
            scaleMax={1800}
            capacityLabel="the same wall circuit"
            totalLabel="continuous draw at the wall"
            delay={at(382.2)}
            loads={[{ label: "the whole machine", watts: 120, at: at(382.5) }]}
          />
          <div style={{ display: "flex", gap: 40 }}>
            {gone.map((g, i) => (
              <Reveal
                key={g}
                delay={at(386.4) + i * 9}
                y={16}
                style={{ display: "flex", alignItems: "center", gap: 14 }}
              >
                <Icon name="cross" size={30} color={C.danger} />
                <span
                  style={{
                    fontFamily: F.regular,
                    fontSize: 34,
                    color: C.gray,
                    textDecoration: "line-through",
                    textDecorationColor: `${C.danger}99`,
                  }}
                >
                  {g}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={at(391.0)} to={at(395.87)}>
        <ShiftRail active={2} activeAt={at(391.4)} done={[0, 1]} delay={at(391.1)} stagger={5} />
      </Phase>
    </AbsoluteFill>
  );
};
