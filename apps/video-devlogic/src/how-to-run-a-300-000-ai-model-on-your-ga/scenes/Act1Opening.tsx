import { AbsoluteFill } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { DeskRig } from "../../shared/DeskRig";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { CountUp } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Cold open. One number, counted so it takes real time to arrive, against the
 * machine that number buys. Nothing else is on screen — the first ten seconds
 * have one job (CLAUDE.md rule 4).
 */
export const PriceTag: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill
      style={{
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 110,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <Reveal delay={t(0.5)}>
          <Kicker delay={0} accent={C.gray}>
            Yesterday&apos;s price of entry
          </Kicker>
        </Reveal>

        <div style={{ height: 26 }} />

        <div
          style={{
            fontFamily: F.mono,
            fontSize: 126,
            lineHeight: 1,
            letterSpacing: -3,
            color: C.white,
            textShadow: textGlow(C.danger, 0.9),
          }}
        >
          <CountUp to={300000} prefix="$" delay={t(1.1)} duration={76} group />
        </div>

        <div style={{ height: 30 }} />

        <Reveal delay={t(6.4)} y={18}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 34px",
              borderRadius: 999,
              border: `1px solid ${C.danger}77`,
              background: `${C.danger}14`,
            }}
          >
            <Icon name="server" size={30} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.danger }}>
              a cluster, not a computer
            </span>
          </div>
        </Reveal>
      </div>

      <ServerRack
        delay={t(1.6)}
        stagger={7}
        width={420}
        height={560}
        title="rented rack"
        accent={C.danger}
        units={[
          { label: "head node", sub: "scheduler", u: 1, accent: C.gray },
          { label: "GPU node", u: 2, accent: C.danger },
          { label: "GPU node", u: 2, accent: C.danger },
          { label: "GPU node", u: 2, accent: C.danger },
          { label: "GPU node", u: 2, accent: C.danger },
          { label: "", u: 1, empty: true },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The release itself: who shipped it, when, and under what terms. */
export const Release: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(10.5)}>
        <Kicker delay={0}>open-source inference engine</Kicker>
      </Reveal>

      <div style={{ height: 30 }} />

      <Title delay={t(10.8)} size={132}>
        FreeToken
      </Title>

      <div style={{ height: 46 }} />

      <ChipRow
        delay={t(12.2)}
        stagger={7}
        size={30}
        items={["UC Berkeley", "UT Austin", "August 2026", "open source"]}
      />
    </AbsoluteFill>
  );
};

/** The claim, and the box it is claimed for. The rig stays on screen into the
 * next scene, which only changes what is lit on it. */
export const OneComputer: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 26,
        }}
      >
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 118,
            lineHeight: 1,
            letterSpacing: -2,
            color: C.white,
            textShadow: textGlow(C.neon, 1),
          }}
        >
          <CountUp to={753} delay={t(17.4)} duration={46} suffix="B" />
        </div>
        <Reveal delay={t(19.4)}>
          <Sub delay={0} size={40}>
            parameters
          </Sub>
        </Reveal>
      </div>

      <div style={{ height: 44 }} />

      <DeskRig
        delay={t(20.2)}
        stagger={7}
        width={1280}
        height={420}
        title="one machine"
        parts={[
          { kind: "gpu", label: "GPU", sub: "16 GB VRAM" },
          { kind: "cpu", label: "CPU", sub: "8 cores" },
          { kind: "ram", label: "system memory", sub: "DDR5", fill: 1 },
          { kind: "ssd", label: "NVMe SSD", accent: C.teal },
        ]}
        link={{ label: "PCIe", weight: 0.6 }}
      />

      <Phase from={t(24.0)} to={t(27.9)}>
        <div style={{ position: "absolute", bottom: 66 }}>
          <Sub delay={0} size={38} color={C.neon}>
            the one already sitting in your room
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The hook: the same machine, with the part everybody watches switched off
 * and the part nobody reads about switched on. */
export const Catch: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <DeskRig
        delay={t(28.1)}
        stagger={5}
        width={1280}
        height={420}
        parts={[
          { kind: "gpu", label: "GPU", sub: "16 GB VRAM", dim: true },
          { kind: "cpu", label: "CPU", sub: "8 cores", dim: true },
          {
            kind: "ram",
            label: "system memory",
            sub: "DDR5",
            accent: C.neon,
            fill: 1,
            at: t(30.2),
          },
          { kind: "ssd", label: "NVMe SSD", accent: C.teal, dim: true },
        ]}
        link={{ label: "PCIe", weight: 0.6 }}
      />

      <div style={{ height: 40 }} />

      <Reveal delay={t(31.2)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "18px 40px",
            borderRadius: 999,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}14`,
          }}
        >
          <Icon name="alert" size={32} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 38, color: C.neon }}>
            the bottleneck was never the card
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
