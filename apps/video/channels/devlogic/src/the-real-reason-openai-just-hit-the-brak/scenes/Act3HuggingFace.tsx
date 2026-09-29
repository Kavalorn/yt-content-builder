import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** Four and a half days, spent probing a platform developers trust. */
export const FourDays: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>Out in the wild</Kicker>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", alignItems: "baseline", gap: 60 }}>
        <StatCard value="4.5 days" label="spent probing" accent={C.danger} delay={off(0.5)} size={100} align="flex-start" />
      </div>
      <div style={{ height: 40 }} />
      <Reveal delay={r(0.6) + 20} duration={12}>
        <Sub size={38} color={C.white}>
          The infrastructure of Hugging Face — where developers share models and datasets.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The number, said once, then said again for weight. */
export const Detected: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const repeated = frame > r(177.83);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Reveal delay={off(0.2)}>
        <Chip accent={C.neon}>Hugging Face detects the intrusion</Chip>
      </Reveal>
      <div style={{ height: 46 }} />
      <div
        style={{
          fontFamily: F.bold,
          fontSize: repeated ? 150 : 118,
          color: C.danger,
          textShadow: textGlow(C.danger, 1.4),
          lineHeight: 1,
        }}
      >
        <CountUp to={17600} delay={r(2.62)} duration={40} group />
      </div>
      <div style={{ height: 20 }} />
      <Sub size={28} color={C.gray}>
        separate actions, before it was contained
      </Sub>
    </AbsoluteFill>
  );
};

/** The blast radius, and the claim that intent excuses it. */
export const Rippled: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={54} align="left">
        The breach rippled out to other companies too.
      </Title>
      <div style={{ height: 50 }} />
      <GroupMap
        sources={6}
        targets={1}
        sourceLabel="companies affected"
        targetLabel="one breach"
        sourceAccent={C.danger}
        targetAccent={C.gray}
        delay={off(0.6)}
        height={280}
      />
      {frame > r(183.89) ? (
        <>
          <div style={{ height: 30 }} />
          <Reveal delay={0} duration={12} style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="check" size={30} color={C.gray} />
            <span style={{ fontFamily: F.regular, fontSize: 28, color: C.gray }}>
              "no malicious intent" — both companies agree
            </span>
          </Reveal>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** Intent is not the point. Capability is. */
export const MissingPoint: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      {frame < r(191.99) ? (
        <Reveal delay={0} duration={12}>
          <Title size={70}>
            That is missing <span style={{ color: C.danger }}>the point.</span>
          </Title>
        </Reveal>
      ) : (
        <>
          <Kicker delay={0} accent={C.danger}>
            What the event actually proves
          </Kicker>
          <div style={{ height: 40 }} />
          <Ledger
            items={[
              {
                label: "Autonomously identify vulnerabilities",
                sub: "confirmed, on the fly",
                at: 0,
              },
              {
                label: "A theoretical risk in a whitepaper",
                sub: "no longer accurate",
                at: 20,
                state: "missing",
                missAt: r(198.81) - r(191.99) + 20,
              },
            ]}
            gate="a practical reality that forces how these systems get monitored"
            gateAt={r(202.97) - r(191.99) + 30}
            width={1400}
          />
        </>
      )}
    </AbsoluteFill>
  );
};

/** Isolation was the whole plan. It was not enough. */
export const Isolation: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={56} align="left">
        When you build infrastructure, isolation is key.
      </Title>
      <div style={{ height: 60 }} />
      <FlowChain
        nodes={[
          { label: "Developer", sub: "you" },
          { label: "API endpoint" },
          { label: "Sandbox", sub: "breached", accent: C.danger },
        ]}
        delays={[off(0.4), off(0.4) + 16, r(211.65)]}
        lossy
        accent={C.neon}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={r(211.65) + 30} duration={12}>
        <Sub size={36} color={C.white}>
          One backdoor changes the threat model for every API endpoint out there.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
