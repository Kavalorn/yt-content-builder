import { AbsoluteFill } from "remotion";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FlowChain } from "../../shared/FlowChain";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const GaLoreIntro: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(530.04)}>
        <Kicker>Breaking the adapter paradigm</Kicker>
      </Reveal>
      <Reveal delay={r(530.7)}>
        <Title size={100} align="center" accent={C.neon}>
          GaLore
        </Title>
      </Reveal>
      <Reveal delay={r(532.5)}>
        <Sub size={30}>Gradient Low-Rank Projection</Sub>
      </Reveal>
      <Reveal delay={r(536.38)}>
        <Sub size={28} color={C.gray}>
          A radically different approach to memory.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** GaLore's break with the whole adapter family: no frozen base, every
 * parameter is on the table again. */
export const UpdatesAllParams: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <ExpertGrid
        mode="dense"
        cols={14}
        rows={6}
        cell={28}
        delay={r(540.18)}
        accent={C.neon}
        label="every parameter, updated"
      />
    </AbsoluteFill>
  );
};

export const InterceptGradient: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={r(547.68)}>
        <Title size={46} align="center">
          To avoid the memory collapse, GaLore intercepts the gradient flow
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const ProjectToSubspace: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <FlowChain
        delay={r(555.02)}
        stagger={18}
        nodeWidth={310}
        nodes={[
          { label: "full gradient", sub: "high-dimensional", accent: C.gray },
          { label: "projected", sub: "low-rank subspace", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

export const OptimizeInSubspace: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(562.52)}>
        <Sub size={34} align="center">
          AdamW's momentum and variance are computed inside that tiny, compressed subspace.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const ProjectBack: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <FlowChain
        delay={r(568.98)}
        stagger={18}
        nodeWidth={310}
        nodes={[
          { label: "optimized step", sub: "compressed subspace", accent: C.neon },
          { label: "projected back", sub: "full-dimensional weights", accent: C.teal },
        ]}
      />
      <div style={{ height: 70 }} />
      <StatCard
        value={<Highlight delay={r(578)}>−65 to −75%</Highlight>}
        label="optimizer memory"
        accent={C.neon}
        delay={r(576.6)}
        size={80}
      />
    </AbsoluteFill>
  );
};
