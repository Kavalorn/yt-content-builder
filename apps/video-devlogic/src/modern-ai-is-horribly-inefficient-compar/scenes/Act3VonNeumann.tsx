import React from "react";
import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { ChipRow } from "../../shared/Chip";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { MemoryWall } from "../../shared/MemoryWall";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SpikeRaster } from "../../shared/SpikeRaster";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { SpikeTrace } from "../components/SpikeTrace";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** The original sin: the numbers live somewhere other than the arithmetic. */
export const VonNeumann: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.5)}>The machine we actually run on</Kicker>
      <div style={{ height: 40 }} />
      <MemoryWall
        computeLabel="arithmetic units"
        computeSub="tensor cores"
        memoryLabel="memory"
        memorySub="where the weights live"
        payload="weight matrix"
        trafficAt={at(7.7)}
        moveCost={1}
        computeCost={0.05}
        moveLabel="energy spent moving the numbers"
        computeCostLabel="energy spent on the multiply"
        costsAt={at(11.6)}
        width={1400}
        delay={at(0.8)}
      />
    </AbsoluteFill>
  );
};

/** Dense activation, drawn as the thing it is: nothing is switched off. */
export const EveryWeight: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 110 }}>
      <ExpertGrid
        cols={22}
        rows={13}
        mode="dense"
        cell={26}
        gap={6}
        label="one token"
        sub="every weight touched, useful or not"
        delay={at(0.4)}
        stagger={0.5}
      />
      <div style={{ maxWidth: 720 }}>
        <Kicker delay={at(0.3)}>Brute force</Kicker>
        <div style={{ height: 36 }} />
        <Title delay={at(0.8)} size={66} align="left">
          Billions of multiplications per word
        </Title>
        <div style={{ height: 50 }} />
        <Reveal delay={at(9.9)} y={22}>
          <StatCard
            value="gigawatts"
            label="drawn across the server farms doing it"
            accent={C.danger}
            align="flex-start"
            size={92}
          />
        </Reveal>
        <div style={{ height: 34 }} />
        <ChipRow
          items={["heat", "cooling", "grid contracts"]}
          delay={at(11.6)}
          size={22}
          accent={C.danger}
          justify="flex-start"
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The alternative, in two beats: first that it exists, then what one cell
 * actually does between two of its own spikes — which is nothing at all.
 */
export const SparseByDefault: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(9.9)}>
        <Kicker delay={at(0.1)}>The other design</Kicker>
        <div style={{ height: 34 }} />
        <Title delay={at(0.5)} size={84} align="center">
          Biology dropped this hundreds of millions of years ago
        </Title>
        <div style={{ height: 54 }} />
        <SpikeRaster
          rows={14}
          cols={46}
          density={0.05}
          rowHeight={22}
          colWidth={26}
          label="spiking network"
          sub="one row per cell, time across"
          delay={at(4.5)}
          revealOver={110}
        />
      </Phase>

      <Phase from={at(9.7)} to={at(29.1)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(9.9)}>One cell, one millisecond at a time</Kicker>
          <div style={{ height: 44 }} />
          <SpikeTrace
            spikes={[0.34, 0.66, 0.92]}
            width={1280}
            height={340}
            delay={at(10.4)}
            drawOver={at(29.0) - at(10.4)}
            thresholdLabel="threshold"
            restLabel="dark — no current drawn"
            outputLabel="one discrete pulse out"
          />
          <div style={{ height: 40 }} />
          <Sub delay={at(19.2)} size={32} align="center">
            No clock cycle. No array. One event, when it is earned.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The whole animal's budget, next to the field it is being compared with. */
export const WristwatchBudget: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 100 }}>
      <SpikeRaster
        rows={20}
        cols={34}
        density={0.028}
        rowHeight={21}
        colWidth={24}
        label="active at any given millisecond"
        sub="a tiny fraction of the brain"
        delay={at(0.3)}
        revealOver={80}
      />
      <div style={{ maxWidth: 700 }}>
        <StatCard
          value="< 1 mW"
          label="the entire brain, running everything at once"
          align="flex-start"
          size={116}
          delay={at(2.4)}
        />
        <div style={{ height: 44 }} />
        <ChipRow
          items={["moving scenes", "odour", "six legs in sync"]}
          delay={at(7.0)}
          stagger={11}
          size={22}
          justify="flex-start"
        />
        <div style={{ height: 46 }} />
        <Reveal delay={at(11.4)} y={18}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, color: C.gray }}>
            <Icon name="clock" size={30} color={C.gray} />
            <Mono size={26}>reference point: a digital wristwatch draws more</Mono>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Same grid, two behaviours: asked, versus always. */
export const IdleGates: SceneComponent = () => {
  const at = off;

  const side = (title: string, sub: string, color: string) => (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 25, color, marginTop: 10 }}>{sub}</div>
    </div>
  );

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Where the current goes</Kicker>
      <div style={{ height: 50 }} />
      <SplitCompare
        delay={at(0.4)}
        gap={90}
        centerGlyph="vs"
        left={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
            {side("Synapse", "changes its resistance on demand", C.neon)}
            <SpikeRaster
              rows={9}
              cols={18}
              density={0.06}
              rowHeight={20}
              colWidth={22}
              delay={at(1.0)}
              revealOver={40}
            />
          </div>
        }
        right={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
            {side("Logic gate", "switches whether it is needed or not", C.danger)}
            <SpikeRaster
              rows={9}
              cols={18}
              dense
              rowHeight={20}
              colWidth={22}
              accent={C.danger}
              clock
              delay={at(4.6)}
              revealOver={40}
            />
          </div>
        }
      />
    </AbsoluteFill>
  );
};

/** The fork this act has been walking towards. */
export const BuildTheChip: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Robots that run for weeks, not hours</Kicker>
      <div style={{ height: 44 }} />
      <BranchFork
        trunk={{ label: "No heavy battery", sub: "the actual requirement" }}
        branches={[
          { label: "Scale up standard networks", sub: "more weights, more watts", accent: C.danger },
          { label: "Build the pathway into silicon", sub: "match what biology does", accent: C.neon },
        ]}
        active={1}
        activeAt={at(8.0)}
        width={1440}
        height={420}
        delay={at(0.5)}
      />
    </AbsoluteFill>
  );
};
