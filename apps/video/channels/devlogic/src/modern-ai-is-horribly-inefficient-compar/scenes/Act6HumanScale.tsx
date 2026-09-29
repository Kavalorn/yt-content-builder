import React from "react";
import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { Ledger } from "../../shared/Ledger";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { UnitGrid } from "../../shared/UnitGrid";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { Micrograph } from "../components/Micrograph";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** One cubic millimetre, drawn next to something the viewer has held. */
const RiceCube: React.FC<{ accent?: string }> = ({ accent = C.neon }) => {
  const w = 92;
  const h = 52;
  const d = 118;
  const cx = 180;
  const y0 = 46;
  return (
    <svg width={460} height={300} style={{ display: "block", overflow: "visible" }}>
      <polygon
        points={`${cx},${y0} ${cx + w},${y0 + h} ${cx},${y0 + h * 2} ${cx - w},${y0 + h}`}
        fill={`${accent}26`}
        stroke={accent}
        strokeWidth={2}
      />
      <polygon
        points={`${cx - w},${y0 + h} ${cx},${y0 + h * 2} ${cx},${y0 + h * 2 + d} ${cx - w},${y0 + h + d}`}
        fill={`${accent}14`}
        stroke={accent}
        strokeWidth={2}
      />
      <polygon
        points={`${cx},${y0 + h * 2} ${cx + w},${y0 + h} ${cx + w},${y0 + h + d} ${cx},${y0 + h * 2 + d}`}
        fill={`${accent}0c`}
        stroke={accent}
        strokeWidth={2}
      />
      <text
        x={cx}
        y={y0 + h + 34}
        fill={C.white}
        fontFamily={F.bold}
        fontSize={34}
        textAnchor="middle"
      >
        1 mm³
      </text>
      <g transform="translate(400 210) rotate(-24)">
        <ellipse rx={38} ry={15} fill={`${C.gray}33`} stroke={C.gray} strokeWidth={1.5} />
      </g>
      <text x={400} y={262} fill={C.gray} fontFamily={F.regular} fontSize={19} textAnchor="middle">
        half a grain of rice
      </text>
    </svg>
  );
};

/** The turn into the wall, and the study that measures it. */
export const TheBottleneck: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(9.9)}>
        <Kicker delay={at(0.9)}>The answer is not biology</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(1.3)} size={100} align="center">
          It is storage
        </Title>
        <div style={{ height: 34 }} />
        <Sub delay={at(4.2)} size={36} align="center">
          More of it than the planet currently owns
        </Sub>
      </Phase>

      <Phase from={at(9.7)} to={at(17.16)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <Micrograph size={340} seed={9} cells={34} delay={at(10.0)} caption="human cortex, imaged" />
          <div>
            <Kicker delay={at(9.9)}>An earlier collaboration</Kicker>
            <div style={{ height: 34 }} />
            <ChipRow
              items={["Google Research", "Harvard University"]}
              delay={at(10.4)}
              size={26}
              justify="flex-start"
            />
            <div style={{ height: 34 }} />
            <Sub delay={at(12.2)} size={31}>
              They did not take a whole brain. They took a speck.
            </Sub>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What a speck of cortex actually holds. */
export const CubicMillimetre: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 90 }}>
      <Reveal delay={at(0.3)} y={22}>
        <RiceCube />
      </Reveal>
      <div style={{ maxWidth: 820 }}>
        <Kicker delay={at(0.2)}>Human temporal cortex</Kicker>
        <div style={{ height: 30 }} />
        <Reveal delay={at(9.8)} y={16}>
          <Chip size={28} solid>
            H01
          </Chip>
        </Reveal>
        <div style={{ height: 44 }} />
        <StatCard
          value="16,000"
          label="neurons inside that speck"
          align="flex-start"
          size={104}
          delay={at(14.3)}
        />
        <div style={{ height: 34 }} />
        <StatCard
          value="150M"
          label="synapses between them"
          align="flex-start"
          size={104}
          delay={at(16.0)}
          accent={C.teal}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The file size of that speck, turned into something countable. */
export const PetabyteSpeck: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column", padding: 80 }}>
      <Reveal delay={at(0.4)} y={20}>
        <StatCard value="1.4 PB" label="of imaging data, from one cubic millimetre" size={116} />
      </Reveal>
      <div style={{ height: 50 }} />
      <UnitGrid
        cols={200}
        rows={70}
        cell={5}
        gap={2}
        label="14,000"
        unit="one cell = one feature film in 4K"
        delay={at(6.0)}
        litOver={90}
      />
    </AbsoluteFill>
  );
};

/** The extrapolation, on the axis this film already taught the viewer. */
export const WholeOrgan: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Cells in one nervous system</Kicker>
      <div style={{ height: 26 }} />
      <MagnitudeScale
        from={2}
        to={11}
        unit="neurons"
        width={1540}
        height={450}
        delay={at(0.3)}
        items={[
          { label: "roundworm", sub: "1986", value: 302, display: "302", accent: C.teal, at: at(0.9) },
          { label: "fruit fly", sub: "2026", value: 166000, display: "166,000", at: at(1.8) },
          {
            label: "human",
            sub: "86 billion cells, 100 trillion synapses",
            value: 86e9,
            display: "86B",
            accent: C.danger,
            at: at(2.9),
          },
        ]}
        gap={{ from: 1, to: 2, label: "× 500,000", at: at(6.4) }}
      />
      <div style={{ height: 24 }} />
      <Mono delay={at(8.8)} size={30}>
        now multiply the storage bill by the same factor
      </Mono>
    </AbsoluteFill>
  );
};

/** The number, its unit, and the only object big enough to compare it to. */
export const Zettabytes: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Reveal delay={at(0.4)} y={22}>
        <StatCard
          value="1.6 ZB"
          label="to digitise one human brain"
          accent={C.danger}
          size={150}
        />
      </Reveal>
      <div style={{ height: 40 }} />
      <Mono delay={at(5.3)} size={34}>
        1 ZB = 1,000,000,000 TB
      </Mono>
      <div style={{ height: 60 }} />
      <BarCompare
        items={[
          {
            label: "all data on the public internet · 2023",
            value: 0.8,
            display: "≈0.8 ZB",
            accent: C.teal,
          },
          {
            label: "one human brain, scanned",
            value: 1.6,
            display: "1.6 ZB",
            accent: C.danger,
          },
        ]}
        max={1.75}
        delays={[at(12.1), at(14.0)]}
        width={1240}
        barHeight={70}
      />
    </AbsoluteFill>
  );
};

/** What is already in hand, and the single line that is not. */
export const NotYetBuilt: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>What a human scan would need</Kicker>
      <div style={{ height: 50 }} />
      <Ledger
        items={[
          { label: "Insect-scale connectome", sub: "166,000 cells, done", state: "have", at: at(0.5) },
          { label: "Electron microscopy at volume", sub: "proven", state: "have", at: at(2.2) },
          { label: "Reconstruction software", sub: "good enough to trust", state: "have", at: at(3.8) },
          {
            label: "Zettabyte-scale storage",
            sub: "not built, anywhere",
            state: "missing",
            at: at(5.4),
            missAt: at(7.4),
          },
        ]}
        width={1240}
        size={34}
        gate="every line has to be true before a human brain can be scanned"
        gateAt={at(11.6)}
      />
    </AbsoluteFill>
  );
};
