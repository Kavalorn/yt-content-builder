import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { BarCompare } from "../../shared/BarCompare";
import { FeatureCard } from "../../shared/FeatureCard";
import { BulletList } from "../../shared/BulletList";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The new limiting factor for AI at scale — not money, electricity. */
export const PowerIsEverything: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <Icon name="bolt" size={58} color={C.neon} />
        <Title delay={0} size={58} align="center">
          The limiting factor is no longer money.
        </Title>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={at(8.18)}>
        <Sub size={38} color={C.neon} align="center">
          It is <Highlight delay={0}>electricity</Highlight>.
        </Sub>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={at(14.18)}>
        <Sub size={28} color={C.gray} align="center">
          You cannot draw enough power from the grid to run these clusters
          without incredible engineering feats.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The headline TDP: half the rated power footprint of the flagship. */
export const TdpCompare: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Thermal design power</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BarCompare
        max={1400}
        delays={[at(5.44), at(5.44) + 18]}
        items={[
          { label: "Nvidia GB300", value: 1400, display: "1,400 W", accent: C.gray },
          { label: "Jalapeño", value: 700, display: "700 W", accent: C.neon },
        ]}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={at(14.48)}>
        <Sub size={32} color={C.white} align="left">
          Exactly half the rated power footprint of Nvidia's flagship.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** It runs even leaner than its own rating, in real deployment. */
export const RealWorldMeasured: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={48} align="left">
        It gets even better in the real world.
      </Title>
      <div style={{ height: 60 }} />
      <BarCompare
        max={700}
        delays={[at(2.62), at(2.62) + 18]}
        items={[
          { label: "Rated (TDP)", value: 700, display: "700 W", accent: C.gray },
          { label: "Measured, sustained", value: 550, display: "≤ 550 W", accent: C.neon },
        ]}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={at(10.06)}>
        <Sub size={28} color={C.white} align="left">
          Drawing less power than it's even rated for — while delivering higher throughput.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The consequence: same footprint, more capacity crammed in. */
export const WhyMatters: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={48} align="left">
        More useful tokens from a smaller power budget.
      </Title>
      <div style={{ height: 56 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <FeatureCard
          delay={at(6)}
          icon={<Icon name="server" size={40} color={C.gray} />}
          title="Same data center"
          value="fixed"
          sub="no new substations, no cooling redesign"
          accent={C.gray}
          active={false}
          width={560}
        />
        <FeatureCard
          delay={at(7)}
          icon={<Icon name="layers" size={40} color={C.neon} />}
          title="Compute capacity"
          value="crammed in"
          sub="far more of it, into the exact same footprint"
          accent={C.neon}
          width={560}
        />
      </div>
    </AbsoluteFill>
  );
};

/** What that unlocks — and the bottleneck it's really aimed at. */
export const ServeMoreUsers: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <BulletList
        delay={at(0)}
        stagger={16}
        size={34}
        items={[
          "Serve more ChatGPT users",
          "Handle more complex API requests",
          "Deploy more autonomous agents",
        ]}
      />
      <div style={{ height: 60 }} />
      <Reveal delay={at(15.6)}>
        <Title delay={0} size={46} align="left">
          Targeting the most expensive bottleneck in AI today:{" "}
          <Highlight delay={at(17)} accent={C.qwen}>the power bill.</Highlight>
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};
