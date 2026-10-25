import { AbsoluteFill } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { HalfStruct } from "../components/HalfStruct";
import { MemCeiling } from "../components/MemCeiling";
import { ServerStack } from "../components/ServerStack";
import { TwoDoors as TwoDoorsViz } from "../components/TwoDoors";
import { rel, type SceneComponent } from "../timeline";

/** Act title: bug one is about running out of memory. */
export const BugOne: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(71.0)} accent={C.danger}>
        Bug #1 · CVE-2026-109618
      </Kicker>
      <div style={{ height: 24 }} />
      <Title delay={r(71.4)} size={74}>
        Running <Highlight delay={r(72.6)}>out of memory</Highlight>
      </Title>
    </AbsoluteFill>
  );
};

/** The memory ceiling, and that hitting it is normally fine. */
export const Ceiling: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Title delay={r(74.9)} size={44} align="center">
        Every request has a <Highlight delay={r(76.0)}>memory ceiling</Highlight>
      </Title>
      <div style={{ height: 44 }} />
      <MemCeiling riseAt={r(77.0)} hitAt={r(81.5)} />
      <div style={{ height: 36 }} />
      <Sub delay={r(85.3)} size={26}>
        That part is normal
      </Sub>
    </AbsoluteFill>
  );
};

/** The timing bug: a structure left half-built, then trusted. */
export const HalfBuilt: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
      <Kicker delay={r(86.7)} accent={C.danger}>
        The problem is timing
      </Kicker>
      <div style={{ height: 40 }} />
      <HalfStruct buildAt={r(88.7)} stopAt={r(92.5)} stampAt={r(98.2)} corruptAt={r(102.1)} />
      <div style={{ height: 50 }} />
      <Mono delay={r(107.5)} size={26} color={C.gray}>
        A form stamped “approved” before anyone filled it in
      </Mono>
    </AbsoluteFill>
  );
};

/** On mod_php the breach happens before any of your code runs. */
export const BeforeYourCode: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Reveal delay={r(111.7)}>
        <Kicker delay={0} accent={C.danger}>
          The scary detail
        </Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <ServerStack
        packetAt={r(119.3)}
        breachAt={r(122.0)}
        packetLabel="request"
        appTag="never runs"
        verdict="full RCE on default settings"
        verdictAt={r(124.0)}
      />
    </AbsoluteFill>
  );
};

/** Two doors — mod_php and PHP-FPM — into the same room. */
export const TwoDoors: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
      <TwoDoorsViz
        openAt={r(128.9)}
        roomAt={r(136.25)}
        roomLabel="Remote code execution"
        left={{ title: "mod_php", sub: "before your app code", apache: true }}
        right={{ title: "PHP-FPM", sub: "through your app's code paths" }}
      />
      <div style={{ height: 40 }} />
      <Mono delay={r(136.25)} size={26} color={C.gray}>
        Different door. Same room.
      </Mono>
    </AbsoluteFill>
  );
};
