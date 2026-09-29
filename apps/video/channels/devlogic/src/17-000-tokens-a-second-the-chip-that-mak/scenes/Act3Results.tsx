import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Contention } from "../../shared/Contention";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { ServerRack } from "../../shared/ServerRack";
import { SiliconDie } from "../../shared/SiliconDie";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { PowerSplit } from "../components/PowerSplit";
import { off, type SceneComponent } from "../timeline";

/**
 * The cold open's bar, answered. Same object, same place on screen, inverted —
 * which is why no sentence is needed to explain what changed.
 */
export const Staggering: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <Kicker delay={off(0.3)}>the same energy budget, twice</Kicker>
      <div style={{ height: 62 }} />

      <PowerSplit
        title="GPU"
        computeShare={0.15}
        computeLabel="compute"
        revealLabel="moving data"
        revealAt={0}
        numbers={["80–90%", "10–20%"]}
        numbersAt={off(2.2)}
        delay={off(0.8)}
        width={1400}
        height={120}
      />

      <div style={{ height: 76 }} />

      <PowerSplit
        title="hardwired chip"
        computeShare={0.9}
        computeLabel="compute"
        revealLabel="moving data"
        revealAt={0}
        delay={off(5.3)}
        width={1400}
        height={120}
      />

      <div style={{ height: 62 }} />
      <Reveal delay={off(9.4)} y={18}>
        <div style={{ fontFamily: F.regular, fontSize: 38, color: C.gray }}>
          the watts stop commuting and start calculating
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The part with a part number on it. */
export const TestChip: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 100 }}
    >
      <SiliconDie
        label="HC1 · first test chip"
        blocks={[
          { label: "Llama 3.1 8B", sub: "quantized, in ROM", span: 4, cells: true },
          { label: "logic", span: 1 },
        ]}
        width={1160}
        height={330}
        delay={off(0.5)}
        stagger={9}
      />

      <div style={{ height: 76 }} />

      <div style={{ display: "flex", alignItems: "flex-start", gap: 150 }}>
        <StatCard
          value="8B"
          label="parameters, quantized"
          accent={C.neon}
          delay={off(3.6)}
          size={84}
        />
        <StatCard
          value={<CountUp to={17000} delay={off(6.4)} duration={40} group />}
          label="tokens / second"
          accent={C.neon}
          delay={off(6.2)}
          size={84}
        />
        <StatCard value="1" label="user" accent={C.gray} delay={off(8.8)} size={84} />
      </div>
    </AbsoluteFill>
  );
};

/** The comparison, scoped honestly: one task, one fixed model. */
export const FiftyTimes: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120 }}
    >
      <Kicker delay={off(0.3)}>inference · one fixed model</Kicker>
      <div style={{ height: 64 }} />

      <BarCompare
        items={[
          {
            label: "top-tier Nvidia hardware",
            value: 1,
            display: "1×",
            accent: C.qwen,
          },
          { label: "Taalas HC1", value: 48, display: "~50×", accent: C.neon },
        ]}
        max={50}
        delays={[off(0.9), off(2.4)]}
        width={1360}
        barHeight={78}
      />

      <div style={{ height: 74 }} />

      <Reveal delay={off(6.6)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "18px 38px",
            borderRadius: 999,
            border: `1px solid ${C.neon}66`,
            background: `${C.neon}12`,
            boxShadow: glow(C.neon, 0.4),
          }}
        >
          <Icon name="bolt" size={34} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>
            faster normally costs watts — this one gives them back
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Two supply-chain problems that simply stop applying. */
export const NoPlumbing: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(2.6)} style={{ padding: 100 }}>
        <div style={{ position: "relative" }}>
          <ServerRack
            units={[
              { label: "coolant manifold", u: 1, accent: C.teal },
              { label: "GPU node", u: 2, accent: C.qwen },
              { label: "GPU node", u: 2, accent: C.qwen },
              { label: "pump + heat exchanger", u: 1, accent: C.teal },
            ]}
            width={340}
            height={330}
            accent={C.qwen}
            liquid
            liquidAt={0}
            delay={0}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: interpolate(frame, [off(0.5), off(1.1)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              filter: `drop-shadow(0 0 26px ${C.danger}77)`,
            }}
          >
            <Icon name="cross" size={260} color={C.danger} strokeWidth={1.4} />
          </div>
        </div>
      </Phase>

      <Phase from={off(2.5)} to={off(7.6)} style={{ padding: 110 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Kicker delay={off(2.7)} accent={C.qwen}>
            the HBM queue
          </Kicker>
          <div style={{ height: 54 }} />
          <Contention
            demand={18}
            capacity={6}
            demandLabel="everyone building an accelerator"
            capacityLabel="packaging slots at TSMC"
            queueLabel="waiting"
            queueAt={off(4.4)}
            accent={C.qwen}
            queueColor={C.danger}
            width={1340}
            height={330}
            delay={off(2.9)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A single number, and the label that keeps it honest. */
export const ThousandX: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120 }}
    >
      <Reveal delay={off(0.3)} y={16}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 5,
            textTransform: "uppercase",
            color: C.gray,
            padding: "10px 26px",
            borderRadius: 999,
            border: `1px solid ${C.panel}`,
          }}
        >
          vendor claim
        </div>
      </Reveal>

      <div style={{ height: 54 }} />

      <div
        style={{
          fontFamily: F.bold,
          fontSize: 260,
          lineHeight: 1,
          color: C.neon,
          textShadow: textGlow(C.neon, 1.6),
        }}
      >
        <CountUp to={1000} delay={off(0.9)} duration={52} group suffix="×" />
      </div>

      <div style={{ height: 26 }} />

      <Reveal delay={off(3.4)} y={20}>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 42,
            color: C.white,
            textAlign: "center",
          }}
        >
          more efficient than the same model in software
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Where a cost-per-token collapse actually shows up as a product. */
export const UnitEconomics: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <Kicker delay={off(0.3)}>where the economics flip</Kicker>
      <div style={{ height: 70 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <FeatureCard
          icon={<Icon name="mic" size={42} color={C.neon} />}
          title="Real-time voice"
          sub="latency is the product"
          accent={C.neon}
          delay={off(2.2)}
          width={420}
          height={300}
        />
        <FeatureCard
          icon={<Icon name="target" size={42} color={C.neon} />}
          title="Autonomous driving"
          sub="the model never changes mid-drive"
          accent={C.neon}
          delay={off(4.4)}
          width={420}
          height={300}
        />
        <FeatureCard
          icon={<Icon name="chart" size={42} color={C.neon} />}
          title="High-speed analysis"
          sub="one query, a billion times"
          accent={C.neon}
          delay={off(6.4)}
          width={420}
          height={300}
        />
      </div>
    </AbsoluteFill>
  );
};
