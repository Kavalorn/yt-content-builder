import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CarrierLane } from "../../shared/CarrierLane";
import { Chip } from "../../shared/Chip";
import { Multiplex } from "../../shared/Multiplex";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Spectrum } from "../../shared/Spectrum";
import { StatCard } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { LaneField } from "../components/LaneField";
import { LAMBDAS, Prism } from "../components/Prism";
import { rel, type SceneComponent } from "../timeline";

const streams = LAMBDAS.map((l) => ({ label: l.label, color: l.color }));

/** The wire count, drawn as wires. */
const WireBundle: React.FC<{ delay: number; width?: number }> = ({ delay, width = 1300 }) => {
  const frame = useCurrentFrame();
  const rows = 44;

  return (
    <svg width={width} height={288} viewBox={`0 0 ${width} 288`}>
      {Array.from({ length: rows }, (_, i) => {
        const d = delay + i * 1.4;
        const p = interpolate(frame, [d, d + 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const y = 8 + i * 6.4;
        return (
          <line
            key={i}
            x1={0}
            y1={y}
            x2={width}
            y2={y}
            stroke={C.qwen}
            strokeWidth={2.5}
            opacity={p * 0.5}
          />
        );
      })}
    </svg>
  );
};

/** One wire, one signal — and what that rule costs a chip. */
export const OneWireOneSignal: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(209.7)} to={r(214.6)}>
        <div style={{ width: 1500 }}>
          <Kicker delay={r(209.8)}>Parallel processing</Kicker>
          <div style={{ height: 50 }} />
          <CarrierLane mode="photon" width={1500} height={150} speed={0.85} delay={r(209.9)} />
        </div>
      </Phase>

      <Phase from={r(214.55)} to={r(224.05)}>
        <div style={{ width: 1400 }}>
          <Multiplex
            streams={[
              { label: "signal 1", color: C.qwen },
              { label: "signal 2", color: C.qwen },
            ]}
            wiresLabel="one copper wire · one signal at a time"
            accent={C.qwen}
            width={1400}
            height={340}
            delay={r(214.8)}
            stagger={r(220.3) - r(214.8)}
          />
        </div>
      </Phase>

      <Phase from={r(224.0)} to={r(228.06)}>
        <div style={{ width: 1300 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <WireBundle delay={r(224.2)} width={860} />
            <StatCard value="1 : 1" label="signals per wire" accent={C.qwen} delay={r(224.4)} size={104} align="flex-start" />
          </div>
          <Reveal delay={r(225.9)} y={14}>
            <Mono size={28} color={C.gray}>
              which is the only reason a die needs that many connections
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The name of the trick, then the picture everyone already has for it. */
export const Multiplexing: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(228.15)} to={r(240.35)}>
        <div style={{ width: 1300, textAlign: "center" }}>
          <Title delay={r(231.5)} size={210} accent={C.neon}>
            WDM
          </Title>
          <div style={{ height: 18 }} />
          <Sub delay={r(232.6)} size={44}>
            wavelength division multiplexing
          </Sub>
          <div style={{ height: 58 }} />
          <Reveal delay={r(236.2)} y={16}>
            <Mono size={30} color={C.gray}>
              already the standard trick in every long-haul fibre on earth
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(240.3)} to={r(245.14)}>
        <Prism splitAt={r(241.4)} splitDuration={38} width={1360} height={520} delay={r(240.5)} />
      </Phase>
    </AbsoluteFill>
  );
};

/** Six colours, one tunnel, and how many of them actually fit. */
export const ColoursShareAPipe: SceneComponent = ({ start }) => {
  const r = rel(start);

  // A comb of carriers: energy only where a channel sits.
  const bins = Array.from({ length: 72 }, (_, i) => (i % 3 === 1 ? 0.55 + ((i * 37) % 11) / 26 : 0.03));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(245.25)} to={r(258.5)}>
        <div style={{ width: 1420 }}>
          <Kicker delay={r(245.4)}>One waveguide</Kicker>
          <Multiplex
            streams={streams}
            mergeAt={r(248.6)}
            mergeDuration={34}
            pipeLabel="the same glass tunnel"
            wiresLabel="six streams, six wavelengths"
            width={1420}
            height={430}
            delay={r(245.5)}
            stagger={4}
          />
          <Reveal delay={r(253.9)} y={14}>
            <Mono size={28} color={C.gray}>
              different wavelengths do not trade energy — no crosstalk, no arbitration
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(258.45)} to={r(264.06)}>
        <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
          <Spectrum
            bins={bins}
            axis={["1270 nm", "1330", "1390", "1450", "1510", "1570 nm"]}
            label="what the fibre actually carries"
            tag="one strand"
            note="drawn from the channel grid, not from a measurement"
            width={900}
            height={300}
            delay={r(258.6)}
          />
          <StatCard value="96" label="channels on one fibre" accent={C.neon} delay={r(260.2)} size={150} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** One operation per colour, all of them in the same piece of glass. */
export const OpsPerColour: SceneComponent = ({ start }) => {
  const r = rel(start);
  const ops = ["row 1 × W", "row 2 × W", "row 3 × W", "row 4 × W", "row 5 × W", "row 6 × W"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1440 }}>
        <Kicker delay={r(264.2)}>Same instant, same glass</Kicker>
        <Multiplex
          streams={streams}
          merged
          pipeLabel="one waveguide"
          width={1440}
          height={360}
          delay={r(264.3)}
          stagger={3}
        />
        <div style={{ height: 26 }} />
        <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
          {ops.map((op, i) => (
            <Chip key={op} delay={r(269.5 + i * 0.42)} accent={LAMBDAS[i].color} size={28}>
              {`${LAMBDAS[i].label} · ${op}`}
            </Chip>
          ))}
        </div>
        <div style={{ height: 34 }} />
        <Reveal delay={r(273.9)} y={14}>
          <Mono size={28} color={C.gray}>
            six results per pass, and the chip did not get any bigger
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The same footprint, drawn twice, with a different lane count in it. */
export const Superhighway: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1560 }}>
        <Kicker delay={r(280.2)}>Identical die area</Kicker>
        <div style={{ height: 40 }} />
        <div style={{ display: "flex", gap: 90, justifyContent: "center" }}>
          <LaneField
            lanes={1}
            title="copper"
            sub="one lane, one signal"
            accent={C.qwen}
            width={700}
            height={400}
            delay={r(280.4)}
          />
          <LaneField
            lanes={20}
            title="one waveguide"
            sub="twenty wavelengths, side by side"
            colors={LAMBDAS.map((l) => l.color)}
            width={700}
            height={400}
            delay={r(285.1)}
            stagger={3}
          />
        </div>
        <div style={{ height: 40 }} />
        <Reveal delay={r(289.9)} y={14}>
          <Mono size={30} color={C.gray}>
            throughput went up · the footprint did not
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
