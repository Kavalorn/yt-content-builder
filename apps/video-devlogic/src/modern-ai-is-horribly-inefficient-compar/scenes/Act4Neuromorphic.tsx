import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { CircuitGraph } from "../../shared/CircuitGraph";
import { FlowChain } from "../../shared/FlowChain";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SiliconDie } from "../../shared/SiliconDie";
import { SpikeRaster } from "../../shared/SpikeRaster";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** From "run the model" to "be the model": the connectome as a floorplan. */
export const IntoSilicon: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(4.7)}>
        <Kicker delay={at(0.44)}>A whole field</Kicker>
        <div style={{ height: 36 }} />
        <Title delay={at(0.8)} size={104} align="center">
          Neuromorphic engineering
        </Title>
      </Phase>

      <Phase from={at(4.5)} to={at(14.26)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Reveal delay={at(4.7)} y={18}>
            <div
              style={{
                fontFamily: F.regular,
                fontSize: 34,
                color: C.gray,
                textDecoration: "line-through",
                textDecorationColor: `${C.danger}cc`,
              }}
            >
              biology simulated in software, on an ordinary processor
            </div>
          </Reveal>
          <div style={{ height: 44 }} />
          <SiliconDie
            blocks={[
              { label: "neuron cores", sub: "spiking, in hardware", span: 4, cells: true },
              { label: "synapse memory", sub: "on the same die", span: 3 },
              { label: "event router", sub: "spikes, not buses", span: 2, accent: C.teal },
              { label: "I/O", span: 1, accent: C.teal },
            ]}
            label="the wiring, carved as a floorplan"
            width={1240}
            height={440}
            delay={at(10.9)}
            stagger={7}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** One research chip against one animal, on the only axis that is comparable. */
export const Loihi: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Spiking neurons you can buy</Kicker>
      <div style={{ height: 34 }} />
      <Title delay={at(0.5)} size={72} align="center">
        Silicon has drawn level with an insect
      </Title>
      <div style={{ height: 66 }} />
      <BarCompare
        items={[
          {
            label: "Intel Loihi · one chip",
            value: 130000,
            display: "130,000",
            accent: C.teal,
          },
          {
            label: "fruit fly · whole animal",
            value: 166000,
            display: "166,000",
          },
        ]}
        max={180000}
        delays={[at(1.4), at(9.4)]}
        width={1180}
        barHeight={74}
      />
      <div style={{ height: 40 }} />
      <Sub delay={at(11.6)} size={30} align="center">
        Artificial spiking neurons, counted the same way
      </Sub>
    </AbsoluteFill>
  );
};

/** The map ported onto reprogrammable logic, and the maths that makes it cheap. */
export const FpgaOlfactory: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <FlowChain
        nodes={[
          { label: "Olfactory wiring", sub: "measured, not invented" },
          { label: "Netlist", sub: "cells become logic" },
          { label: "FPGA fabric", sub: "reprogrammable silicon" },
        ]}
        delays={[at(0.4), at(3.2), at(5.6)]}
        nodeWidth={320}
      />
      <div style={{ height: 70 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <FunctionPlot
          curves={[
            {
              label: "piecewise quadratic",
              color: C.neon,
              f: (x) => x * x - 1,
              delay: at(9.0),
            },
            {
              label: "exponential model",
              color: C.gray,
              dashed: true,
              f: (x) => Math.exp(x) - 2,
              delay: at(9.8),
            },
          ]}
          xRange={[-2, 2]}
          yRange={[-1.6, 3]}
          xLabel="membrane potential"
          yLabel="rate of change"
          width={720}
          height={400}
          delay={at(8.6)}
        />
        <div style={{ maxWidth: 560 }}>
          <Kicker delay={at(8.7)}>Same spike, cheaper arithmetic</Kicker>
          <div style={{ height: 30 }} />
          <Sub delay={at(9.4)} size={32}>
            A multiply and an add reproduce the curve an exponential would have cost.
          </Sub>
          <div style={{ height: 34 }} />
          <Reveal delay={at(12.4)} y={16}>
            <Chip size={24}>no transcendental maths per neuron</Chip>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The clock comes out: the ruler fades and the events stop lining up. */
export const NoClock: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>The cycle is gone</Kicker>
      <div style={{ height: 44 }} />
      <SpikeRaster
        rows={16}
        cols={40}
        density={0.07}
        rowHeight={24}
        colWidth={30}
        clock
        asyncAt={at(4.6)}
        label="a clocked chip, then an event-driven one"
        sub="every column is a tick nobody asked for"
        axisLabel="time"
        delay={at(0.4)}
        revealOver={70}
      />
      <div style={{ height: 40 }} />
      <Sub delay={at(6.2)} size={32} align="center">
        The circuit answers when a signal arrives, and at no other moment
      </Sub>
    </AbsoluteFill>
  );
};

/** The one call to action in the film. */
export const Subscribe: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5]);

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Reveal delay={at(0.3)} y={22}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "26px 56px",
              borderRadius: 999,
              background: `${C.neon}18`,
              border: `1px solid ${C.neon}88`,
              boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
            }}
          >
            <Icon name="check" size={40} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 54, color: C.neon, letterSpacing: 1 }}>
              Subscribe
            </span>
          </div>
          <Reveal delay={at(1.6)} y={18}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "26px 44px",
                borderRadius: 999,
                border: `1px solid ${C.gray}66`,
              }}
            >
              <Icon name="sparkle" size={34} color={C.gray} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>Like</span>
            </div>
          </Reveal>
        </div>
      </Reveal>
      <div style={{ height: 54 }} />
      <Sub delay={at(6.7)} size={34} align="center">
        Hardware, papers and numbers — broken down every week
      </Sub>
      <div style={{ height: 50 }} />
      <Reveal delay={at(7.6)} y={16}>
        <Waveform width={820} height={68} bars={56} color={C.neon} amplitude={0.4} speed={0.9} seed="cta" />
      </Reveal>
    </AbsoluteFill>
  );
};

/** The part that is not about watts: the route itself is the program. */
export const InnateAlgorithm: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(12.9)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>What else comes with the wiring</Kicker>
          <div style={{ height: 30 }} />
          <Title delay={at(6.9)} size={70} align="center">
            The circuit is the algorithm
          </Title>
          <div style={{ height: 40 }} />
          <CircuitGraph
            layers={[
              { label: "antenna", nodes: 6 },
              { nodes: 10 },
              { nodes: 12 },
              { nodes: 8 },
              { label: "legs", nodes: 4 },
            ]}
            path={[2, 6, 4, 3, 1]}
            pathAt={at(7.3)}
            pulseAt={at(8.0)}
            pulseEvery={40}
            width={1320}
            height={400}
            delay={at(0.4)}
            stagger={8}
          />
          {/* room for the column captions, which sit below the graph box */}
          <div style={{ height: 100 }} />
          <Mono delay={at(9.6)} size={27}>
            no training loop anywhere in this picture
          </Mono>
        </div>
      </Phase>

      <Phase from={at(12.7)} to={at(20.16)}>
        <Kicker delay={at(12.9)}>The test</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(13.3)} size={88} align="center">
          Can it drive a body it has never had?
        </Title>
      </Phase>
    </AbsoluteFill>
  );
};
