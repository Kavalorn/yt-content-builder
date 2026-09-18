import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { BranchFork } from "../../shared/BranchFork";
import { BarCompare } from "../../shared/BarCompare";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The tonal pivot: caveats, before the verdict is allowed to stand. */
export const FinePrint: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Icon name="alert" size={54} color={C.qwen} />
        <Title delay={0} size={48} align="center" accent={C.qwen}>
          Before declaring Nvidia defeated — the fine print.
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What Jalapeño was actually compared against — and what it wasn't. */
export const NotVeraRubin: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0} accent={C.qwen}>
          Compared against GB200 / GB300
        </Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BranchFork
        delay={at(0.5)}
        trunk={{ label: "Nvidia", sub: "the field" }}
        branches={[
          { label: "GB200 / GB300", sub: "today's benchmark", accent: C.gray },
          { label: "Vera Rubin", sub: "next-gen — not tested", accent: C.qwen },
        ]}
        active={0}
        activeAt={at(0.5) + 20}
        width={1300}
        height={320}
      />
      <div style={{ height: 20 }} />
      <Reveal delay={at(11.7)}>
        <Sub size={28} color={C.white} align="left">
          Nvidia is not sitting still — Vera Rubin will bring its own leap.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Headline vs. all-in numbers, and why they differ. */
export const UtilityPowerCaveat: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={44} align="left" accent={C.qwen}>
        The power comparison narrows with total utility power.
      </Title>
      <div style={{ height: 46 }} />
      <Reveal delay={at(11.06)}>
        <Sub size={28} color={C.white} align="left">
          The headline numbers use the published thermal design power. This
          one counts everything — cooling included.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The narrowed, honest gap in real utility power. */
export const NarrowedGap: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0} accent={C.qwen}>
          All-in utility power
        </Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        max={2.55}
        delays={[at(2.5), at(2.5) + 18]}
        items={[
          { label: "Nvidia GB300", value: 2.55, display: "2.55 kW", accent: C.gray },
          { label: "Jalapeño", value: 1.18, display: "1.18 kW", accent: C.qwen },
        ]}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={at(10)}>
        <Sub size={28} color={C.white} align="left">
          Still a big win — just less dramatic than the headline.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The efficiency lead under Nvidia's best-case settings. */
export const MtpShrink: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0} accent={C.qwen}>
          Nvidia with multi-token prediction
        </Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        max={1.9}
        delays={[at(4.62), at(4.62) + 18]}
        items={[
          { label: "Headline lead", value: 1.9, display: "1.9×", accent: C.gray },
          { label: "vs. Nvidia's best settings", value: 1.5, display: "1.5×", accent: C.qwen },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The sober close of the act — a snapshot, not a verdict. */
export const SnapshotInTime: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(0)} size={46} align="center">
        Benchmarks are a{" "}
        <Highlight delay={at(1.5)} accent={C.qwen}>snapshot in time</Highlight>.
      </Title>
      <div style={{ height: 30 }} />
      <Reveal delay={at(5.36)}>
        <Sub size={28} color={C.gray} align="center">
          Nvidia is a moving target, and will fight fiercely to protect its dominance.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
