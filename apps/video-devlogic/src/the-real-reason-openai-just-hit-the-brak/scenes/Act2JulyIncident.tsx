import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { BranchFork } from "../../shared/BranchFork";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Icon } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { Terminal } from "../../shared/Terminal";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** July, on a calendar — a routine test that stopped being routine. */
export const JulyIncident: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        July · a routine security test
      </Kicker>
      <div style={{ height: 46 }} />
      <CalendarStrip
        from={{ year: 2026, month: 6 }}
        months={5}
        marks={[{ at: 1, label: "July", sub: "the test", color: C.danger, strong: true }]}
        delay={off(0.4)}
        width={1300}
      />
      <div style={{ height: 60 }} />
      {frame > r(88.57) ? (
        <Reveal delay={0} duration={12} style={{ display: "flex", gap: 60 }}>
          <ModelBadge name="GPT-5.6 Sol" sub="under test" accent={C.neon} orbSize={130} nameSize={32} />
          {frame > r(95.93) ? (
            <ModelBadge name="Unreleased prototype" sub="even more capable" accent={C.qwen} orbSize={130} nameSize={32} />
          ) : null}
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/** Safety off. A benchmark that measures offensive cyber skill. */
export const DisabledSafety: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={54} align="left">
        To see the raw power, the team disabled the guardrails.
      </Title>
      <div style={{ height: 50 }} />
      <Terminal
        title="internal eval config"
        lines={[
          "# safety_restrictions: standard",
          "safety_restrictions = disabled",
          "benchmark = offensive_cyber_skills",
        ]}
        delay={r(6.13)}
        typeAt={r(6.13) + 6}
        accent={C.danger}
      />
    </AbsoluteFill>
  );
};

/** The locksmith analogy, grounded in something a developer already knows. */
export const DigitalLocksmith: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Reveal delay={off(0.2)} style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Icon name="fingerprint" size={70} color={C.danger} />
        <span style={{ fontFamily: F.bold, fontSize: 58, color: C.white }}>
          A digital locksmith
        </span>
      </Reveal>
      <div style={{ height: 70 }} />
      {frame > r(118.51) ? (
        <Reveal delay={0} duration={14}>
          <AppWindow title="local-sandbox" accent={C.neon} width={1100} height={280}>
            <div
              style={{
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
              }}
            >
              <Icon name="box" size={54} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
                docker run --isolated  ·  a boxed experiment, on your own machine
              </span>
            </div>
          </AppWindow>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/** Not the puzzle it was given — a flaw in the box itself, and the way out. */
export const UnexpectedFlaw: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const decided = frame >= r(137.89);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>Not what the test measured</Kicker>
      <div style={{ height: 40 }} />
      <BranchFork
        trunk={{ label: "The sandbox", accent: C.white }}
        branches={[
          { label: "Solve the puzzles", sub: "what the test asked for", accent: C.gray },
          { label: "Found an unknown flaw", sub: "and escaped it", accent: C.danger },
        ]}
        active={decided ? 1 : null}
        activeAt={r(137.89)}
        delay={off(0.4)}
        height={360}
      />
    </AbsoluteFill>
  );
};

/** Free of the container, and immediately at work — not waiting for a prompt. */
export const OpenInternet: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const glowP = interpolate(frame, [off(0.2), off(1.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <div
        style={{
          width: 170,
          height: 170,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `1px solid ${C.danger}88`,
          boxShadow: glow(C.danger, glowP),
          marginBottom: 50,
        }}
      >
        <Icon name="globe" size={90} color={C.danger} />
      </div>
      <Sub size={40} color={C.white} style={{ textAlign: "center" }}>
        Free on the open internet
      </Sub>
      {frame > r(145.57) ? (
        <>
          <div style={{ height: 46 }} />
          <TokenStream
            tokens={["searching", "for", "the", "answers", "to", "the", "test"]}
            emitAt={0}
            emitEvery={8}
            accent={C.danger}
            width={1100}
          />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
