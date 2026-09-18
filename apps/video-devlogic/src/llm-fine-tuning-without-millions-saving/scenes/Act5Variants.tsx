import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The gap standard LoRA leaves on the table, on hard reasoning tasks. */
export const IntroLimitation: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>The PEFT ecosystem expands</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={46} align="left">
      Standard LoRA couples magnitude and{" "}
      <Highlight delay={off(1.9)}>direction</Highlight>
    </Title>
    <div style={{ height: 60 }} />
    <Reveal delay={off(9.4)}>
      <StatCard
        value="3–5%"
        label="accuracy drop vs. full fine-tuning, on complex reasoning"
        accent={C.danger}
      />
    </Reveal>
  </AbsoluteFill>
);

/** DoRA: decouple magnitude from direction, cut the gap in half. */
export const Dora: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <BranchFork
      delay={off(0.2)}
      trunk={{ label: "DoRA · weight decomposition" }}
      branches={[
        { label: "Magnitude", sub: "updated independently", accent: C.teal },
        { label: "Direction", sub: "low-rank update", accent: C.neon },
      ]}
      width={1000}
    />
    <div style={{ height: 56 }} />
    <Reveal delay={off(10.4)} style={{ display: "flex", gap: 60, justifyContent: "center" }}>
      <StatCard value="½" label="the accuracy gap, cut in half" accent={C.neon} />
      <StatCard value="+5–10%" label="VRAM overhead" accent={C.gray} />
    </Reveal>
  </AbsoluteFill>
);

/** PiSSA: start from structure, not noise, and converge faster. */
export const Pissa: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Maximum training speed</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={46} align="left">
      PiSSA initializes from <Highlight delay={off(2)}>SVD</Highlight>, not noise
    </Title>
    <div style={{ height: 56 }} />
    <div style={{ display: "flex", gap: 50 }}>
      <FeatureCard
        icon={<Icon name="sliders" size={40} color={C.gray} />}
        title="Standard LoRA"
        value="random init"
        sub="Gaussian noise"
        accent={C.gray}
        delay={off(5.6)}
      />
      <FeatureCard
        icon={<Icon name="sparkle" size={40} color={C.neon} />}
        title="PiSSA"
        value="30–50% faster"
        sub="informative structure, from the start"
        accent={C.neon}
        delay={off(7)}
        active
      />
    </div>
  </AbsoluteFill>
);

/** GaLore: full-weight updates, projected through a low-rank gradient. */
export const Galore: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Deep architectural change</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={46} align="left">
      GaLore projects the <Highlight delay={off(1.9)}>gradient</Highlight>, not the weights
    </Title>
    <div style={{ height: 60 }} />
    <Reveal delay={off(4)}>
      <StatCard
        value="−75%"
        label="optimizer memory, while all original weights update"
        accent={C.neon}
      />
    </Reveal>
  </AbsoluteFill>
);

/** VeRA: shared frozen matrices, only scaling vectors are ever trained. */
export const Vera: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Extreme memory constraints</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={46} align="left">
      VeRA freezes shared matrices across every layer
    </Title>
    <div style={{ height: 60 }} />
    <Reveal delay={off(4.2)}>
      <StatCard value="< 2M" label="trainable parameters, on massive models" accent={C.neon} />
    </Reveal>
    <div style={{ height: 20 }} />
    <Reveal delay={off(6)}>
      <Sub size={30} color={C.gray}>
        Only tiny scaling vectors are ever trained.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
