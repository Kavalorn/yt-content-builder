import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The size surprise, stated as the unit it is usually misread as. */
export const Bottom: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)}>Kokoro</Kicker>
    <div style={{ height: 30 }} />
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 150,
        color: C.neon,
        textShadow: textGlow(C.neon, 1.2),
      }}
    >
      <CountUp to={82} delay={off(3.4)} duration={26} />M
    </div>
    <div style={{ height: 10 }} />
    <Reveal delay={off(5.6)}>
      <Sub size={46} color={C.white} align="center">
        parameters — million, not billion
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

export const KokoroSpecs: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <div style={{ display: "flex", gap: 44, flexWrap: "wrap" }}>
      <StatCard value="2–3 GB" label="or CPU only" accent={C.neon} delay={off(0.6)} />
      <StatCard value="~0.03" label="real-time factor" accent={C.neon} delay={off(5.2)} />
      <StatCard value="54" label="voices" accent={C.neon} delay={off(10.4)} />
    </div>
    <div style={{ height: 52 }} />
    <Reveal delay={off(11.6)} y={20}>
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <Chip accent={C.neon} solid size={30}>
          Apache 2.0
        </Chip>
        <span style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>
          commercially free, no strings
        </span>
      </div>
    </Reveal>
    <div style={{ height: 44 }} />
    <Reveal delay={off(14.6)}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Icon name="check" size={38} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
          On integrated graphics, this is the one that works today
        </span>
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The honest verdict — flat, and not fixable by tuning. */
export const Flat: SceneComponent = () => {
  const checks = [
    { label: "words clear", ok: true, at: 3.6 },
    { label: "pacing correct", ok: true, at: 4.6 },
    { label: "pronunciation right", ok: true, at: 5.6 },
    { label: "emotional impact", ok: false, at: 7.0 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={off(0.4)} size={58} align="left">
        Kokoro is emotionally <Highlight delay={off(2.0)} accent={C.danger}>flat</Highlight>.
      </Title>
      <div style={{ height: 44 }} />
      <div style={{ display: "flex", gap: 46, flexWrap: "wrap" }}>
        {checks.map((c) => (
          <Reveal
            key={c.label}
            delay={off(c.at)}
            duration={10}
            y={16}
            style={{ display: "flex", alignItems: "center", gap: 14 }}
          >
            <Icon name={c.ok ? "check" : "cross"} size={34} color={c.ok ? C.neon : C.danger} />
            <span
              style={{
                fontFamily: F.regular,
                fontSize: 34,
                color: c.ok ? C.gray : C.white,
              }}
            >
              {c.label}
            </span>
          </Reveal>
        ))}
      </div>
      <div style={{ height: 50 }} />
      <Reveal delay={off(9.6)}>
        <Waveform
          width="100%"
          height={100}
          bars={70}
          color={C.gray}
          amplitude={0.32}
          robotic
          seed="flat"
        />
      </Reveal>
    </AbsoluteFill>
  );
};

/** Right tool, wrong tool — and Piper one step further down. */
export const RightTool: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <div style={{ display: "flex", gap: 40 }}>
      <Reveal delay={off(0.6)} y={24}>
        <div
          style={{
            width: 560,
            padding: 40,
            borderRadius: 16,
            background: `${C.neon}12`,
            border: `1px solid ${C.neon}55`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="check" size={34} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>right tool</span>
          </div>
          <div style={{ height: 20 }} />
          <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white, lineHeight: 1.4 }}>
            explainers · documentation · technical walkthroughs
          </span>
        </div>
      </Reveal>

      <Reveal delay={off(9.2)} y={24}>
        <div
          style={{
            width: 560,
            padding: 40,
            borderRadius: 16,
            background: `${C.danger}12`,
            border: `1px solid ${C.danger}55`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="cross" size={34} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.danger }}>wrong tool</span>
          </div>
          <div style={{ height: 20 }} />
          <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white, lineHeight: 1.4 }}>
            any character who feels something
          </span>
        </div>
      </Reveal>
    </div>

    <div style={{ height: 40 }} />
    <Reveal delay={off(14.2)}>
      <Sub size={40} color={C.white}>
        The expressiveness is not hidden. It was never trained in.
      </Sub>
    </Reveal>

    <div style={{ height: 34 }} />
    <Reveal delay={off(17.6)}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>Piper</span>
        <span style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
          same road, further down — small enough for a single-board computer
        </span>
        <Chip accent={C.qwen} size={26} delay={off(21.6)}>
          GPL-3.0
        </Chip>
      </div>
    </Reveal>
  </AbsoluteFill>
);
