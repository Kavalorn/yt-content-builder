import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { BulletList } from "../../shared/BulletList";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Waveform } from "../../shared/Waveform";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** The pivot to the viewer's world. */
export const WhatItMeans: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={58} align="left">
        What does this mean for the tools we build every day?
      </Title>
      <div style={{ height: 60 }} />
      <Reveal delay={r(502.63)} duration={12}>
        <Sub size={40} color={C.white}>
          A noticeably slower release cycle, for developers and consumers alike.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The old cadence, and the new one — dense months versus sparse ones. */
export const SlowerUpdates: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)} accent={C.gray}>
        Groundbreaking releases, every few months
      </Kicker>
      <div style={{ height: 40 }} />
      <CalendarStrip
        from={{ year: 2026, month: 1 }}
        months={12}
        marks={[
          { at: 1, color: C.gray, delay: off(0.4) },
          { at: 3, color: C.gray, delay: off(0.4) },
          { at: 5, color: C.gray, delay: off(0.4) },
          { at: 7, color: C.gray, delay: off(0.4) },
        ]}
        delay={off(0.4)}
        width={1300}
      />
      {frame > r(514.31) ? (
        <>
          <div style={{ height: 40 }} />
          <Kicker delay={0} accent={C.neon}>
            Longer waits, more cautious updates
          </Kicker>
          <div style={{ height: 16 }} />
          <CalendarStrip
            from={{ year: 2027, month: 1 }}
            months={12}
            marks={[{ at: 8, color: C.neon, delay: 0 }]}
            delay={0}
            width={1300}
          />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** Today it is Hugging Face. Tomorrow, higher stakes. */
export const BigPicture: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={52} align="left">
        Fantastic for the long-term stability of our infrastructure.
      </Title>
      <div style={{ height: 60 }} />
      <BranchFork
        trunk={{ label: "A model that breaks in", accent: C.white }}
        branches={[
          { label: "Hugging Face", sub: "today", accent: C.gray },
          { label: "Banking · power grids", sub: "tomorrow", accent: C.danger },
        ]}
        active={frame > r(528.55) ? 1 : null}
        activeAt={r(528.55)}
        delay={r(528.55) - 30}
        height={340}
      />
    </AbsoluteFill>
  );
};

/** Integrity, chosen over speed — and what that asks of everyone building on it. */
export const Pragmatism: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>Prioritizing integrity over speed</Kicker>
      <div style={{ height: 44 }} />
      <BulletList
        items={[
          "Hitting the brakes, on purpose",
          "View your AI tools with a healthy dose of pragmatism",
        ]}
        delays={[off(0.4), r(543.89)]}
        size={38}
      />
    </AbsoluteFill>
  );
};

/** The closing line the whole film has been building to. */
export const ControlledCapability: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      {frame < r(555.89) ? (
        <Reveal delay={off(0.2)}>
          <Sub size={42} color={C.white} align="center">
            The most important trend is no longer how smart a model is —
            it's how well it stays inside the boundaries we set.
          </Sub>
        </Reveal>
      ) : (
        <Reveal delay={0} duration={16}>
          <Title size={72} align="center">
            From raw power, to <span style={{ color: C.neon, textShadow: textGlow(C.neon, 1) }}>controlled capability</span>.
          </Title>
        </Reveal>
      )}
    </AbsoluteFill>
  );
};

/** End card. Runs after the narration stops. */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={off(0.2)} y={26}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 190,
            height: 190,
            objectFit: "contain",
            filter: `drop-shadow(0 0 34px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 44 }} />

      <Reveal delay={off(0.9)} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 74,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
            textAlign: "center",
          }}
        >
          Controlled capability, not raw power
        </div>
      </Reveal>

      <div style={{ height: 30 }} />

      <Reveal delay={off(1.6)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "26px 52px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={40} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 52,
              color: C.neon,
              letterSpacing: 1,
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      <Reveal delay={off(2.4)} y={18}>
        <Waveform
          width={760}
          height={70}
          bars={54}
          color={C.neon}
          amplitude={0.45}
          speed={0.9}
          seed="outro"
        />
      </Reveal>
    </AbsoluteFill>
  );
};
