import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { LimitCurve } from "../../shared/LimitCurve";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { UnitGrid } from "../../shared/UnitGrid";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

const Term: React.FC<{ value: string; label: string; accent?: string }> = ({
  value,
  label,
  accent = C.white,
}) => (
  <div style={{ textAlign: "center" }}>
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 82,
        color: accent,
        textShadow: accent === C.white ? undefined : textGlow(accent, 0.8),
      }}
    >
      {value}
    </div>
    <div style={{ fontFamily: F.regular, fontSize: 23, color: C.gray, marginTop: 10 }}>{label}</div>
  </div>
);

const Op: React.FC<{ glyph: string }> = ({ glyph }) => (
  <div style={{ fontFamily: F.bold, fontSize: 56, color: C.gray, paddingBottom: 30 }}>{glyph}</div>
);

/** The cheapest possible arithmetic, and everything it leaves out. */
export const FiftyBillion: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(13.9)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.3)}>Bare drives, cheapest price per byte</Kicker>
          <div style={{ height: 56 }} />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 46 }}>
            <Reveal delay={at(0.8)} y={18}>
              <Term value="1.6 ZB" label="to store" />
            </Reveal>
            <Reveal delay={at(1.6)} y={18}>
              <Op glyph="×" />
            </Reveal>
            <Reveal delay={at(1.8)} y={18}>
              <Term value="$0.03" label="per gigabyte" />
            </Reveal>
            <Reveal delay={at(3.4)} y={18}>
              <Op glyph="=" />
            </Reveal>
            <Reveal delay={at(3.6)} y={18}>
              <Term value="$48B" label="just the drives" accent={C.danger} />
            </Reveal>
          </div>
          <div style={{ height: 66 }} />
          <Mono delay={at(9.2)} size={30}>
            hardware on a shelf, powered off
          </Mono>
        </div>
      </Phase>

      <Phase from={at(13.7)} to={at(20.58)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(13.8)}>Not in that number</Kicker>
          <div style={{ height: 44 }} />
          <Ledger
            items={[
              { label: "Server racks", state: "missing", at: at(14.0), missAt: at(14.2) },
              { label: "High-speed switching", state: "missing", at: at(15.0), missAt: at(15.2) },
              { label: "Liquid cooling", state: "missing", at: at(16.0), missAt: at(16.2) },
              { label: "The electricity bill", state: "missing", at: at(17.0), missAt: at(17.2) },
            ]}
            columns={2}
            numbered={false}
            width={1180}
            size={36}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The footprint, in a unit everyone has stood in. */
export const HundredFields: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Reveal delay={at(0.4)} y={20}>
        <StatCard value="140 acres" label="of data centre campus, for one brain" size={120} />
      </Reveal>
      <div style={{ height: 66 }} />
      <UnitGrid
        cols={20}
        rows={5}
        cell={48}
        gap={9}
        label="100+"
        unit="one cell = one football field"
        delay={at(7.2)}
        litOver={70}
      />
      <div style={{ height: 40 }} />
      <Sub delay={at(11.4)} size={30} align="center">
        Larger than anything Google or Amazon currently operates
      </Sub>
    </AbsoluteFill>
  );
};

/** The draw goes through the ceiling before the simulation starts. */
export const GridDrain: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <LimitCurve
        paths={[{ label: "campus draw", color: C.danger, delay: at(0.3) }]}
        ceiling={0.52}
        ceilingLabel="what the regional grid delivers"
        xLabel="build-out"
        yLabel="power"
        gapLabel="over the line before anything is simulated"
        gapAt={at(3.0)}
        width={1180}
        height={470}
        delay={at(0.2)}
      />
      <div style={{ height: 34 }} />
      <Mono delay={at(5.4)} size={30}>
        and storage was the easy half
      </Mono>
    </AbsoluteFill>
  );
};

/** What it costs to actually run the thing, not just hold it. */
export const RealTimeCompute: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.2)}>Emulating it at the speed of life</Kicker>
      <div style={{ height: 56 }} />
      <div style={{ display: "flex", gap: 50 }}>
        <FeatureCard
          icon={<Icon name="cpu" size={44} />}
          title="Compute"
          value="6 × 10²⁰"
          sub="floating-point operations every second"
          width={560}
          accent={C.danger}
          delay={at(5.9)}
        />
        <FeatureCard
          icon={<Icon name="server" size={44} />}
          title="Interconnect"
          value="> 24 GB/s"
          sub="sustained, between the pieces"
          width={560}
          accent={C.qwen}
          delay={at(13.5)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The two price tags side by side. One of them is a sandwich. */
export const DollarsPerHour: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <SplitCompare
        delay={at(0.3)}
        gap={100}
        centerGlyph="vs"
        left={
          <div style={{ textAlign: "center", maxWidth: 620 }}>
            <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray, letterSpacing: 3 }}>
              SIMULATED
            </div>
            <div style={{ height: 22 }} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 74,
                color: C.danger,
                textShadow: textGlow(C.danger, 0.9),
                lineHeight: 1.15,
              }}
            >
              $4,700 — $170,000
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray, marginTop: 16 }}>
              per hour of runtime
            </div>
          </div>
        }
        right={
          <div style={{ textAlign: "center", maxWidth: 520 }}>
            <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray, letterSpacing: 3 }}>
              BIOLOGICAL
            </div>
            <div style={{ height: 22 }} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 130,
                color: C.neon,
                textShadow: textGlow(C.neon, 1),
                lineHeight: 1,
              }}
            >
              20 W
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray, marginTop: 16 }}>
              same cognitive output
            </div>
          </div>
        }
      />
      <div style={{ height: 60 }} />
      <Reveal delay={at(12.0)} y={18}>
        <Chip size={26}>fuel: glucose</Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The road that is closed, and the one that is not. */
export const EfficiencyGap: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(9.4)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>The road that is closed</Kicker>
          <div style={{ height: 56 }} />
          <div style={{ display: "flex", gap: 40 }}>
            {[0, 1, 2].map((i) => (
              <GpuBoard
                key={i}
                label="accelerator"
                sub="more of the same"
                width={400}
                mem={0.9}
                power
                delay={at(0.4) + i * 8}
                struck
                struckAt={at(4.6) + i * 7}
              />
            ))}
          </div>
          <div style={{ height: 50 }} />
          <Sub delay={at(6.2)} size={32} align="center">
            Warehouse clusters do not close a gap this wide
          </Sub>
        </div>
      </Phase>

      <Phase from={at(9.2)} to={at(15.39)}>
        <Kicker delay={at(9.3)}>What is left</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(9.7)} size={88} align="center">
          Learn how the thing is built
        </Title>
        <div style={{ height: 32 }} />
        <Sub delay={at(12.0)} size={34} align="center">
          Compression first, scale second
        </Sub>
      </Phase>
    </AbsoluteFill>
  );
};
