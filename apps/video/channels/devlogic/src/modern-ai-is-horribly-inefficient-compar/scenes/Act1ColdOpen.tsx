import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { Reveal } from "../../shared/Reveal";
import { ServerRack } from "../../shared/ServerRack";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { FlyBrainMap } from "../components/FlyBrainMap";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/**
 * Frame one is the bill. The rack is drawn at full height because the whole
 * cold open is a size comparison, and the viewer needs the large end of it
 * before the small end means anything.
 */
export const PowerBill: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 110 }}>
      <ServerRack
        units={[
          { label: "accelerator tray", sub: "8 cards", u: 2 },
          { label: "accelerator tray", sub: "8 cards", u: 2 },
          { label: "accelerator tray", sub: "8 cards", u: 2 },
          { label: "fabric switch", u: 1, accent: C.teal },
          { label: "accelerator tray", sub: "8 cards", u: 2 },
          { label: "coolant distribution", u: 1, accent: C.teal },
        ]}
        title="one rack of many"
        width={330}
        height={600}
        liquid
        liquidAt={at(3.4)}
        delay={at(0.3)}
        stagger={5}
      />

      <div style={{ maxWidth: 880 }}>
        <Kicker delay={at(0.44)}>Powering AI · 2026</Kicker>
        <div style={{ height: 34 }} />
        <Title delay={at(0.9)} size={78} align="left">
          They are buying reactors now
        </Title>
        <div style={{ height: 46 }} />
        <Reveal delay={at(3.0)} y={22}>
          <StatCard
            value={<CountUp to={1} suffix=" GW" delay={at(3.1)} duration={26} />}
            label="output of a single nuclear reactor"
            align="flex-start"
            size={132}
          />
        </Reveal>
        <div style={{ height: 40 }} />
        <ChipRow
          items={["capex in the billions", "always on", "for one thing: inference"]}
          delay={at(5.0)}
          stagger={9}
          size={22}
          justify="flex-start"
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The other end of the comparison. The animal is not drawn — its wiring is,
 * because the wiring is the only part of it this film has a claim about.
 */
export const TinyFly: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 120 }}>
      <FlyBrainMap
        width={300}
        delay={at(0.2)}
        fill={1}
        fillAt={at(0.4)}
        fillOver={90}
      />

      <div style={{ maxWidth: 900 }}>
        <Kicker delay={at(0.3)}>Same problems, other hardware</Kicker>
        <div style={{ height: 38 }} />
        <BulletList
          items={[
            { text: "Navigates real space", icon: <Icon name="target" size={34} /> },
            { text: "Dodges a hand moving at speed", icon: <Icon name="bolt" size={34} /> },
            { text: "Solves its own aerodynamics", icon: <Icon name="layers" size={34} /> },
          ]}
          delays={[at(1.1), at(2.6), at(4.3)]}
          size={44}
          gap={30}
        />
        <div style={{ height: 56 }} />
        <Reveal delay={at(6.3)} y={20}>
          <StatCard value="µW" label="total power budget" align="flex-start" size={132} />
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The thesis, measured. A bar chart of these two numbers would draw one bar
 * and a hairline; on decades they are both readable and the distance between
 * them is the whole video.
 */
export const FifteenOrders: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.2)}>Energy per thinking machine</Kicker>
      <div style={{ height: 30 }} />
      <MagnitudeScale
        from={-6}
        to={9}
        unit="watts"
        width={1560}
        height={470}
        delay={at(0.5)}
        items={[
          {
            label: "fruit fly",
            sub: "the entire animal",
            value: 1e-5,
            display: "10 µW",
            at: at(1.4),
          },
          {
            label: "AI campus",
            sub: "one reactor's worth",
            value: 1e9,
            display: "1 GW",
            accent: C.danger,
            at: at(2.6),
          },
        ]}
        gap={{ from: 0, to: 1, label: "14 orders of magnitude", at: at(4.4) }}
      />
      <div style={{ height: 20 }} />
      <Sub delay={at(5.6)} size={34} align="center">
        Not a tuning problem. A wiring problem.
      </Sub>
    </AbsoluteFill>
  );
};

/** The map arrives — and the count is the reveal, so it is counted, not typed. */
export const TheWiring: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 70, [0, 35, 70], [0.4, 1, 0.4]);

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 110 }}>
      <FlyBrainMap
        width={380}
        delay={at(0.2)}
        fill={1}
        fillAt={at(0.8)}
        fillOver={150}
      />
      <div style={{ maxWidth: 860 }}>
        <Kicker delay={at(0.3)}>Mapped, wire by wire</Kicker>
        <div style={{ height: 40 }} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 170,
            lineHeight: 1,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.5 + pulse * 0.6),
          }}
        >
          <CountUp to={166000} delay={at(2.4)} duration={80} group />
        </div>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 34,
            color: C.gray,
            marginTop: 12,
            opacity: interpolate(frame, [at(3.0), at(3.8)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          neurons, each one a processor
        </div>
        <div style={{ height: 44 }} />
        <ChipRow
          items={["Google Research", "Janelia · HHMI"]}
          delay={at(6.4)}
          size={23}
          justify="flex-start"
        />
      </div>
    </AbsoluteFill>
  );
};

/** Five seconds of thesis, so the act break lands on a sentence, not a shrug. */
export const ArchitectureBug: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>The argument</Kicker>
      <div style={{ height: 40 }} />
      <Title delay={at(0.5)} size={104} align="center">
        The waste is in the architecture
      </Title>
      <div style={{ height: 34 }} />
      <Sub delay={at(1.9)} size={36} align="center">
        And an insect has the schematic that proves it
      </Sub>
    </AbsoluteFill>
  );
};
