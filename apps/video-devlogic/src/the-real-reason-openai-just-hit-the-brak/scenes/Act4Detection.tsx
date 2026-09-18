import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Contention } from "../../shared/Contention";
import { FlowChain } from "../../shared/FlowChain";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** A new watcher, wired straight into the pipeline. */
export const DetectionSystem: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>The fix</Kicker>
      <div style={{ height: 40 }} />
      <FlowChain
        nodes={[
          { label: "Model activity", sub: "in real time" },
          { label: "Pattern scan", sub: "unauthorized access" },
          { label: "Flag", sub: "within 30 minutes", accent: C.neon },
        ]}
        delays={[off(0.4), r(227.71), r(236.45)]}
        nodeWidth={330}
      />
    </AbsoluteFill>
  );
};

/** The 20% headline, stated plainly before it gets a picture. */
export const PriceTag: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={56} align="left">
        Safety comes with a phenomenally heavy price tag.
      </Title>
      <div style={{ height: 70 }} />
      {frame > r(244.73) ? (
        <Reveal delay={0} duration={16}>
          <StatCard
            value={<CountUp to={20} suffix="%" delay={0} duration={26} />}
            label="of total processing power, spent watching the model"
            accent={C.danger}
            size={140}
            align="flex-start"
          />
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/** One in five chips, dedicated to surveillance instead of the model itself. */
export const SecurityTax: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        A security tax on digital intelligence
      </Kicker>
      <div style={{ height: 40 }} />
      <Contention
        demand={5}
        capacity={5}
        busy={4}
        demandLabel="chips"
        idleLabel="surveillance"
        delay={r(257.33)}
        queueAt={r(257.33)}
        idleAt={r(257.33) + 10}
        width={1000}
        height={360}
      />
    </AbsoluteFill>
  );
};

/** Cloud cluster or a single card — the math holds either way. */
export const ComputeExpensive: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={54} align="left">
        Cloud cluster or a single card — compute is expensive either way.
      </Title>
      <div style={{ height: 60 }} />
      <Reveal delay={r(274.01)} duration={12}>
        <Sub size={40} color={C.white}>
          A huge allocation of hardware, in an industry where GPU memory is
          the most valuable currency there is.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What that budget could have built instead. */
export const BurnedCompute: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const burned = frame > r(287.19);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Reveal delay={off(0.2)}>
        <Title size={58} align="center">
          Slower models. More expensive requests.
        </Title>
      </Reveal>
      <div style={{ height: 50 }} />
      {burned ? (
        <Reveal delay={0} duration={14}>
          <Sub size={38} color={C.danger} align="center">
            Compute that could have made it smarter is burned to keep it
            under control.
          </Sub>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};
