import React from "react";
import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { Ledger } from "../../shared/Ledger";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { SplitCompare } from "../../shared/SplitCompare";
import { CountUp, StatCard } from "../../shared/Stat";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const column: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 40,
};

/** The size of the wave, and the shape the wave is actually bought in. */
export const CapexWave: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(33.89)}>
        <StatCard
          size={210}
          delay={at(28.1)}
          label="announced AI infrastructure spending"
          value={<CountUp to={800} prefix="$" suffix="B" delay={at(28.3)} duration={46} />}
        />
      </Phase>

      <Phase from={at(33.89)} to={at(38.13)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <ServerRack
            width={400}
            height={560}
            delay={at(34.1)}
            title="what the capital buys"
            caption="enterprise nodes, not cards"
            captionAt={at(36.2)}
            units={[
              { label: "8 × H100", sub: "SXM module tray", u: 4 },
              { label: "8 × H100", sub: "SXM module tray", u: 4 },
              { label: "fabric switch", u: 1 },
              { label: "8 × H100", sub: "SXM module tray", u: 4 },
              { label: "", u: 2, empty: true },
            ]}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            <Chip delay={at(34.8)} size={32} accent={C.gray}>
              700 W per accelerator
            </Chip>
            <Chip delay={at(35.6)} size={32} accent={C.gray}>
              no display outputs
            </Chip>
            <Chip delay={at(36.4)} size={32} accent={C.gray}>
              sold by the tray
            </Chip>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Why the accelerators were scarce: the stack, and the line that builds it. */
export const PackagingBottleneck: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(47.51)}>
        <div style={column}>
          <Kicker delay={at(38.5)}>The real production limit</Kicker>
          <LayerStack
            width={1240}
            height={400}
            labelWidth={420}
            delay={at(39.0)}
            stagger={7}
            layers={[
              { label: "HBM stack", sub: "8 dies, bonded", thickness: 1.5, accent: C.neon },
              { label: "logic die", sub: "the part everyone names", thickness: 1 },
              {
                label: "silicon interposer",
                sub: "every wire between them",
                thickness: 0.7,
                accent: C.neon,
                hatched: true,
              },
              { label: "package substrate", thickness: 0.9 },
            ]}
            highlight={[0, 2]}
            highlightAt={at(42.7)}
            note="advanced packaging"
            noteAt={at(43.2)}
          />
        </div>
      </Phase>

      <Phase from={at(47.51)} to={at(52.43)}>
        <div style={column}>
          <StatCard
            size={170}
            delay={at(47.8)}
            label="advanced packaging capacity · wafers per month"
            value={<CountUp to={140000} delay={at(48.0)} duration={44} group />}
          />
          <Chip delay={at(50.4)} size={32}>
            the queue that gated every accelerator
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Supply arrived, and the price of an hour fell with it. */
export const RentalCollapse: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={at(52.8)}>H100 · rented by the hour</Kicker>
      <BarCompare
        width={1320}
        barHeight={70}
        delays={[at(56.2), at(57.7)]}
        items={[
          {
            label: "while packaging was the bottleneck",
            value: 10,
            display: "$10 / hr",
            accent: C.danger,
          },
          { label: "now", value: 3.9, display: "under $4 / hr", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * The assumption everyone makes when cloud prices fall, and the strip of
 * contacts that ends it. The two boards are the same picture at the same size,
 * so the only difference the viewer has to read is the bottom edge.
 */
export const TrickleDownMyth: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(68.09)}>
        <div style={column}>
          <Kicker delay={at(60.4)} accent={C.qwen}>
            The assumption
          </Kicker>
          <FlowChain
            accent={C.qwen}
            nodeWidth={330}
            delays={[at(60.9), at(62.8), at(65.0)]}
            nodes={[
              { label: "retired H100", sub: "data centre" },
              { label: "used market" },
              { label: "your desktop" },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(68.09)} to={at(79.67)}>
        <SplitCompare
          delay={at(68.3)}
          gap={70}
          left={
            <GpuBoard
              label="consumer card"
              width={540}
              accent={C.neon}
              edge="pcie"
              slot="pcie"
              slotLabel="PCIe ×16 · your motherboard"
              delay={at(68.5)}
            />
          }
          right={
            <GpuBoard
              label="H100 SXM"
              sub="server form factor"
              width={540}
              aspect={0.62}
              accent={C.danger}
              edge="sxm"
              slot="pcie"
              slotLabel="the same slot"
              power={false}
              mem={12}
              delay={at(73.6)}
            />
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** Retirement is not release: the hardware stays in the building. */
export const TrappedInRacks: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(84.91)}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <ServerRack
            width={380}
            height={520}
            delay={at(79.9)}
            accent={C.gray}
            liquid
            liquidAt={at(81.2)}
            units={[
              { label: "8 × H100", sub: "retired", u: 4, accent: C.gray },
              { label: "8 × H100", sub: "retired", u: 4, accent: C.gray },
              { label: "8 × H100", sub: "retired", u: 4, accent: C.gray },
              { label: "", u: 2, empty: true },
            ]}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
            <Icon name="lock" size={110} color={C.danger} />
            <Sub delay={at(82.2)} size={38} color={C.white} align="left">
              written off, re-racked, resold as capacity
            </Sub>
            <Chip delay={at(83.4)} size={30} accent={C.danger}>
              never as a card
            </Chip>
          </div>
        </div>
      </Phase>

      <Phase from={at(84.91)} to={at(88.09)}>
        <div style={column}>
          <Kicker delay={at(85.1)} accent={C.qwen}>
            What cheap enterprise means on the listings
          </Kicker>
          <ChipRow
            accent={C.qwen}
            size={34}
            delay={at(85.5)}
            stagger={10}
            items={["Tesla M40 · 2015", "Tesla P40 · 2016", "Tesla P100 · 2016"]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The scrap card, and the one thing it is missing. */
export const TeslaP40: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <GpuBoard
          label="Tesla P40"
          sub="2016 · Pascal"
          width={620}
          accent={C.qwen}
          mem={12}
          tags={["24 GB", "250 W", "$250 used"]}
          delay={at(88.4)}
        />
        <Ledger
          width={560}
          size={32}
          accent={C.neon}
          items={[
            { label: "24 GB of memory", sub: "more than a new card gives you", at: at(93.1) },
            {
              label: "Tensor cores",
              sub: "the unit that does the maths fast",
              at: at(93.9),
              state: "missing",
              missAt: at(94.4),
            },
            {
              label: "Low-bit kernels",
              sub: "nothing modern is compiled for it",
              at: at(95.1),
              state: "missing",
              missAt: at(95.6),
            },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The speed you actually get, at the speed you actually get it. */
export const ThreeWordsASecond: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(105.37)}>
        <div style={{ ...column, alignItems: "flex-start", width: 1500 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
            <Kicker delay={at(97.0)} accent={C.danger}>
              Tesla P40 · generating
            </Kicker>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 30,
                color: C.danger,
                letterSpacing: 2,
              }}
            >
              slower than you read
            </span>
          </div>
          <TokenStream
            width={1500}
            size={34}
            accent={C.qwen}
            emitAt={at(97.4)}
            emitEvery={10}
            tokens={[
              "A",
              "local",
              "model",
              "answers",
              "one",
              "token",
              "at",
              "a",
              "time",
              ",",
              "and",
              "on",
              "this",
              "card",
              "each",
              "token",
              "costs",
              "a",
              "third",
              "of",
              "a",
              "second",
              ".",
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(105.37)} to={at(110.52)}>
        <div style={{ ...column, gap: 34 }}>
          <Icon name="database" size={120} color={C.danger} />
          <Sub delay={at(105.9)} size={44} color={C.white}>
            the next barrier is not the chip on the card
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
