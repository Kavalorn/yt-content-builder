import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Ledger } from "../../shared/Ledger";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { StageRail } from "../../shared/StageRail";
import { StepLadder } from "../../shared/StepLadder";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** The rule, stated, then named. The reveal is the hook the whole act builds on. */
export const TheRule: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>The industry's rule, for a decade</Kicker>
      <div style={{ height: 46 }} />
      <Title delay={r(6.28)} size={90} align="left">
        Move fast and{" "}
        <Highlight delay={r(6.9)} accent={C.danger}>
          break things
        </Highlight>
        .
      </Title>
    </AbsoluteFill>
  );
};

/** Escalation as a staircase — the pattern everyone got used to. */
export const Accustomed: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={58} align="left">
        Exponentially more powerful, every few months.
      </Title>
      <div style={{ height: 64 }} />
      <StepLadder
        steps={[
          { label: "Smarter assistant" },
          { label: "Faster copilot" },
          { label: "Creative engine" },
        ]}
        delay={r(14.44)}
        stagger={16}
        accent={C.neon}
        width={1200}
        height={340}
      />
    </AbsoluteFill>
  );
};

/** Unstoppable momentum, drawn as a bar that runs into a wall. */
export const HitWall: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [off(0.2), r(26.56)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const paused = frame > r(26.56) + 6;

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        Unstoppable momentum
      </Kicker>
      <div style={{ height: 50 }} />
      <div style={{ position: "relative", height: 140 }}>
        <div
          style={{
            height: "100%",
            width: `${grow * 82}%`,
            borderRadius: 10,
            background: `linear-gradient(90deg, ${C.neon}55, ${C.neon}18)`,
            border: `1px solid ${C.neon}66`,
            boxShadow: glow(C.neon, 0.6),
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -14,
            bottom: -14,
            left: "82%",
            width: 8,
            borderRadius: 4,
            background: C.danger,
            boxShadow: glow(C.danger, 1),
            opacity: paused ? 1 : 0,
          }}
        />
      </div>
      <div style={{ height: 40 }} />
      {paused ? (
        <Reveal delay={0} duration={10} style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <span style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>OpenAI</span>
          <Chip accent={C.danger} solid size={26}>
            PAUSED
          </Chip>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/** Speed, traded for safety. Then the question the act pivots on. */
export const HugePivot: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const askedAt = r(39.86);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <SplitCompare
        left={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 60, color: C.gray }}>Speed</div>
            <Sub size={26}>the old competitive advantage</Sub>
          </div>
        }
        right={
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 60,
                color: C.neon,
                textShadow: textGlow(C.neon, 1),
              }}
            >
              Safety
            </div>
            <Sub size={26}>the new one</Sub>
          </div>
        }
        centerGlyph={<span style={{ fontSize: 40, color: C.gray }}>→</span>}
        delay={off(0.4)}
      />
      {frame > askedAt ? (
        <>
          <div style={{ height: 70 }} />
          <Reveal delay={0} duration={12}>
            <Title size={66}>So, what exactly happened?</Title>
          </Reveal>
        </>
      ) : (
        <div style={{ height: 70 + 100 }} />
      )}
    </AbsoluteFill>
  );
};

/** The gap between the public pivot and the private reason for it. */
export const Friction: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>Behind the scenes</Kicker>
      <div style={{ height: 40 }} />
      <Ledger
        items={[
          {
            label: "Largest planned reinforcement-learning run",
            sub: "held back",
            at: r(45.9),
            state: "missing",
            missAt: r(45.9) + 8,
          },
          {
            label: "Internal security failures",
            sub: "a serious string of them",
            at: r(50.58),
          },
        ]}
        gate="models are getting too capable for current safety protocols"
        gateAt={r(50.58) + 44}
        width={1400}
      />
    </AbsoluteFill>
  );
};

/** Reckless growth gives way to a defensive architecture — then the line that closes act one. */
export const Overhaul: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const closeAt = r(77.98);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      {frame < closeAt ? (
        <>
          <Kicker delay={off(0.2)}>Security operations, overhauled</Kicker>
          <div style={{ height: 54 }} />
          <StageRail
            stages={[
              { label: "Reckless growth", accent: C.gray },
              { label: "Defensive architecture", accent: C.neon },
            ]}
            active={1}
            activeAt={r(63.28)}
            width={1100}
          />
          <div style={{ height: 54 }} />
          <Reveal delay={r(69.76)} duration={12}>
            <Sub size={38} color={C.white}>
              For anyone building production systems, this is a wake-up call.
            </Sub>
          </Reveal>
        </>
      ) : (
        <Reveal delay={0} duration={14}>
          <Title size={72}>
            The end of the experimental <Highlight accent={C.danger}>wild west</Highlight>.
          </Title>
        </Reveal>
      )}
    </AbsoluteFill>
  );
};
