import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The premise: specialized clouds undercut the hyperscalers by a lot. */
export const TitleCheapClouds: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>The financial numbers</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={48} align="left">
      Specialized GPU clouds, a{" "}
      <Highlight delay={off(1.9)}>fraction</Highlight> of hyperscaler cost
    </Title>
  </AbsoluteFill>
);

/** The rate card: three tiers of rented compute. */
export const GpuPriceList: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Hourly rental rates</Kicker>
    <div style={{ height: 40 }} />
    <BarCompare
      delay={off(1.2)}
      stagger={14}
      max={3.5}
      items={[
        { label: "RTX 4090", value: 0.6, display: "$0.34–0.60 / hr", accent: C.neon },
        { label: "A100 40GB · spot", value: 1.2, display: "~$1.20 / hr", accent: C.teal },
        { label: "H100 80GB SXM", value: 3.5, display: "$2.50–3.50 / hr", accent: C.gray },
      ]}
    />
  </AbsoluteFill>
);

/** What one QLoRA run on an 8B model actually costs. */
export const AccessibleCost8B: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <Kicker delay={off(0.2)}>8B model · QLoRA · 10,000 instructions</Kicker>
    <div style={{ height: 40 }} />
    <StatCard value="< $2" label="one to one-and-a-half hours on an A100" accent={C.neon} delay={off(4.1)} />
  </AbsoluteFill>
);

/** Even a 70B run on a single H100 stays cheap. */
export const Cost70B: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <Kicker delay={off(0.2)}>70B model · single H100</Kicker>
    <div style={{ height: 40 }} />
    <StatCard value="$15–30" label="four to eight hours, total" accent={C.neon} delay={off(1)} />
  </AbsoluteFill>
);

/** Real budgeting means paying for iteration, not one lucky run. */
export const IterationBudget: SceneComponent = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
      <Kicker delay={off(0.2)}>Professional budgeting</Kicker>
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 16 }}>
        {Array.from({ length: 15 }).map((_, i) => {
          const d = off(2.1) + i * 2;
          const e = interpolate(frame, [d, d + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <Icon
              key={i}
              name="repeat"
              size={30}
              color={C.neon}
              style={{ opacity: e }}
            />
          );
        })}
      </div>
      <div style={{ height: 36 }} />
      <Reveal delay={off(6)}>
        <Sub size={32} color={C.white} align="center">
          10 to 20 experimental runs — hyperparameters, schedules, revisions.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The number to actually plan around, not the cost of one isolated run. */
export const RealBudget: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <StatCard
      value="$200–300"
      label="a real, production-ready fine-tuning budget"
      accent={C.neon}
      delay={off(0.3)}
    />
  </AbsoluteFill>
);
