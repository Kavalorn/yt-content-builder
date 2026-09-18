import { AbsoluteFill } from "remotion";
import { CarrierLane } from "../../shared/CarrierLane";
import { Icon } from "../../shared/Icons";
import { LimitCurve } from "../../shared/LimitCurve";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Act 1 is the retention gate (CLAUDE.md rule 4), so it opens on the object
 * itself — a wire with carriers visibly hammering into it — rather than on a
 * title card. The palette that runs the whole film is set here and never
 * broken: amber is electronics, neon is light, red is heat and only heat.
 */

/** The wire, running hot, and the three knobs that have stopped turning. */
export const CopperAdmission: SceneComponent = ({ start }) => {
  const r = rel(start);
  const dead = ["more current", "thinner wires", "higher clocks"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1480 }}>
        <Kicker delay={r(0.74)}>Computex 2026 · Taipei</Kicker>
        <div style={{ height: 48 }} />

        <CarrierLane
          mode="electron"
          label="copper interconnect"
          sub="electrons · mass · charge · resistance"
          width={1480}
          height={158}
          carriers={22}
          speed={0.5}
          heat={0.9}
          heatAt={r(1.9)}
          heatDuration={r(5.4) - r(1.9)}
          heatLabel="waste heat"
          delay={r(0.95)}
        />

        <div style={{ height: 54 }} />

        <div style={{ display: "flex", gap: 46 }}>
          {dead.map((d, i) => (
            <Reveal
              key={d}
              delay={r(5.5 + i * 0.28)}
              duration={10}
              y={14}
              style={{ display: "flex", alignItems: "center", gap: 14 }}
            >
              <Icon name="cross" size={30} color={C.danger} />
              <span
                style={{
                  fontFamily: F.regular,
                  fontSize: 34,
                  color: C.gray,
                  textDecoration: "line-through",
                  textDecorationColor: `${C.danger}aa`,
                }}
              >
                {d}
              </span>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The wall itself: demand keeps climbing, the chip saturates under it. */
export const ThermalWall: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1320 }}>
        <Kicker delay={r(7.85)}>Electronic chips</Kicker>
        <div style={{ height: 26 }} />
        <LimitCurve
          paths={[
            { label: "what the models ask for", color: C.gray, dashed: true },
            { label: "what an electronic chip delivers", color: C.qwen, capped: true, delay: 16 },
          ]}
          ceiling={0.62}
          ceilingLabel="thermal wall"
          xLabel="each new generation"
          yLabel="compute per chip"
          gapLabel="throttled"
          gapAt={r(11.4)}
          width={1320}
          height={560}
          delay={r(8.0)}
          drawDuration={44}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Inside the wire at full current — and the number where copper erodes. */
export const Melting: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1420 }}>
        <Kicker delay={r(13.3)} accent={C.danger}>
          Inside the wire
        </Kicker>
        <div style={{ height: 44 }} />
        <CarrierLane
          mode="electron"
          label="copper trace"
          sub="every carrier that gets through leaves heat behind"
          width={1420}
          height={214}
          carriers={36}
          speed={1.15}
          heat={1}
          heatAt={r(13.4)}
          heatDuration={34}
          heatLabel="lattice temperature"
          delay={r(13.25)}
        />
        <div style={{ height: 40 }} />
        <Reveal delay={r(15.6)} y={16}>
          <Mono size={30} color={C.gray}>
            electromigration limit ≈ 1 MA/cm² — past it the metal moves too
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The swap the whole film is about, drawn as the same lane twice. */
export const ColdGlass: SceneComponent = ({ start }) => {
  const r = rel(start);

  const cap = (text: string, color: string) => (
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 26,
        letterSpacing: 2,
        color,
        marginTop: 18,
      }}
    >
      {text}
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1620 }}>
        <Kicker delay={r(17.9)}>The alternative</Kicker>
        <div style={{ height: 60 }} />
        <div style={{ display: "flex", alignItems: "flex-start", gap: 60 }}>
          <div style={{ flex: 1 }}>
            <CarrierLane
              mode="electron"
              label="copper"
              width={720}
              height={132}
              carriers={16}
              speed={0.5}
              heat={0.95}
              heatAt={r(18.2)}
              heatDuration={26}
              heatLabel="hot"
              delay={r(18.0)}
            />
            {cap("electrons · they collide", C.qwen)}
          </div>

          <Reveal delay={r(20.7)} duration={16} y={0} x={40} style={{ flex: 1 }}>
            <CarrierLane
              mode="photon"
              label="glass"
              width={720}
              height={132}
              speed={0.55}
              delay={r(20.8)}
            />
            {cap("photons · they do not", C.neon)}
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The map of the film, handed over on "let us see how that works". */
export const HowItWorks: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1620 }}>
        <CarrierLane
          mode="photon"
          width={1620}
          height={96}
          speed={0.9}
          delay={r(25.5)}
        />
        <div style={{ height: 72 }} />
        <StageRail
          stages={[
            { label: "Power", sub: "why copper stops" },
            { label: "The chip", sub: "laser, guide, interference" },
            { label: "Colour", sub: "many streams, one tunnel" },
            { label: "Memory", sub: "what light cannot hold" },
            { label: "Inference", sub: "where it wins first" },
          ]}
          delay={r(28.3)}
          stagger={5}
          width={1620}
          size={24}
        />
      </div>
    </AbsoluteFill>
  );
};
