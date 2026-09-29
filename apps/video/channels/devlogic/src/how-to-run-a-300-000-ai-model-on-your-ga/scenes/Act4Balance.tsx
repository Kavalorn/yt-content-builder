import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { Terminal } from "../../shared/Terminal";
import { Kicker, Sub } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { MachineSplit } from "../components/MachineSplit";
import { rel, type SceneComponent } from "../timeline";

/** The startup probe. Nothing here is a guess, which is the whole point, so
 * the screen shows the measurement happening rather than a claim about it. */
export const Measured: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Terminal
        delay={t(219.2)}
        typeAt={t(219.6)}
        cps={27}
        width={1240}
        fontSize={30}
        title="freetoken — first run"
        lines={[
          "freetoken serve --model deepseek-v4-flash",
          "# probing PCIe link bandwidth",
          "# probing system memory bandwidth",
          "# solving the GPU / CPU split from both",
        ]}
      />
    </AbsoluteFill>
  );
};

/** The rule behind all three machines, stated once before they arrive. */
export const SplitByThroughput: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(230.8)} to={t(236.4)}>
        <RouteSplit
          delay={t(231)}
          width={1480}
          height={430}
          nodeWidth={400}
          source={{ label: "missing experts", sub: "per token" }}
          branches={[
            {
              label: "over the bus",
              sub: "computed on the GPU",
              share: 0.5,
              shareLabel: "?",
              accent: C.neon,
            },
            {
              label: "straight from memory",
              sub: "computed on the CPU",
              share: 0.5,
              shareLabel: "?",
              accent: C.qwen,
            },
          ]}
        />
      </Phase>

      <Phase from={t(236.6)} to={t(240.4)}>
        <Panel delay={t(236.8)} width={1180} padding={54}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 40,
              lineHeight: 1.5,
              color: C.white,
              textAlign: "center",
              textShadow: textGlow(C.neon, 0.6),
            }}
          >
            GPU share ={" "}
            <span style={{ color: C.neon }}>bus GB/s</span> ÷ (
            <span style={{ color: C.neon }}>bus GB/s</span> +{" "}
            <span style={{ color: C.qwen }}>memory GB/s</span>)
          </div>
        </Panel>
      </Phase>
    </AbsoluteFill>
  );
};

/** Machine one: a narrow link, so almost nothing crosses it. */
export const LaptopSplit: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <MachineSplit
        tags={["laptop", "RTX 4060", "PCIe ×8"]}
        gpu={0.25}
        cpu={0.75}
        delay={t(240.8)}
        splitAt={t(245.5)}
        note="a narrow link, so the work stays where the data already is"
        noteAt={t(250)}
      />
    </AbsoluteFill>
  );
};

/** Machine two: the same diagram with the lanes swapped over. */
export const DesktopSplit: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <MachineSplit
        tags={["desktop", "RTX 5090", "PCIe 5.0"]}
        gpu={0.91}
        cpu={0.09}
        delay={t(255)}
        splitAt={t(259.6)}
        note="the bus keeps up with the memory, so the card takes almost all of it"
        noteAt={t(261)}
      />
    </AbsoluteFill>
  );
};

/** Machine three: more memory channels, so the processor wins again. */
export const WorkstationSplit: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <MachineSplit
        tags={["workstation", "8 memory channels"]}
        gpu={0.29}
        cpu={0.71}
        delay={t(268.7)}
        splitAt={t(272.2)}
        note="more memory channels than bus, so the work goes back to the cores"
        noteAt={t(275.6)}
      />
    </AbsoluteFill>
  );
};

/** The one call to action in the film. */
export const Subscribe: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 54, [0, 27, 54], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(279.3)}>
        <Kicker delay={0} accent={C.gray}>
          deep technical breakdowns, every week
        </Kicker>
      </Reveal>

      <div style={{ height: 44 }} />

      <Reveal delay={t(280.2)} y={22}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "26px 56px",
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "26px 48px",
              borderRadius: 999,
              border: `1px solid ${C.white}44`,
            }}
          >
            <Icon name="sparkle" size={36} color={C.white} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
              Like
            </span>
          </div>
        </div>
      </Reveal>

      <div style={{ height: 52 }} />

      <Reveal delay={t(286.3)} y={18}>
        <Sub delay={0} size={34} color={C.gray}>
          no sponsors, no fluff
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Both chips saturated — the payoff of the ratio, in two numbers. */
export const EveryChipBusy: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill
      style={{
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 60,
      }}
    >
      <FeatureCard
        delay={t(290.7)}
        width={480}
        active
        accent={C.neon}
        icon={<Icon name="gpu" size={44} color={C.neon} />}
        title="GPU"
        value="100%"
        sub="never waiting on the bus"
      />
      <FeatureCard
        delay={t(291.2)}
        width={480}
        active
        accent={C.qwen}
        icon={<Icon name="cpu" size={44} color={C.qwen} />}
        title="CPU"
        value="100%"
        sub="never idle either"
      />
    </AbsoluteFill>
  );
};

/** Second chapter card. */
export const PrefillCard: SceneComponent = () => (
  <ChapterCard
    index="02"
    kicker="Chapter"
    title="The prefill wall"
    subtitle="where the ratio stops helping"
  />
);
