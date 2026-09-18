import { AbsoluteFill } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { MatrixFactor } from "../../shared/MatrixFactor";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const PiSSAIntro: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(342.71)}>
        <Kicker>Eliminating the warmup phase</Kicker>
      </Reveal>
      <Reveal delay={r(343.4)}>
        <Title size={100} align="center" accent={C.neon}>
          PiSSA
        </Title>
      </Reveal>
      <Reveal delay={r(345)}>
        <Sub size={30}>Principal Singular values and Singular vectors Adaptation</Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const OverhaulsInit: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={r(350.85)}>
        <Title size={48} align="center">
          Linear algebra, applied to the initialization itself
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The move that replaces noise-and-zeros: run SVD on the frozen weights
 * and pull out the structure that already matters most. */
export const SVDExtraction: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(358.27)}>
        <Title size={46} align="left">
          SVD, applied directly to the frozen weights
        </Title>
      </Reveal>
      <div style={{ height: 60 }} />
      <FlowChain
        delay={r(362)}
        stagger={18}
        nodeWidth={330}
        nodes={[
          { label: "W (pretrained)", sub: "frozen", accent: C.gray },
          { label: "SVD", sub: "singular value decomposition", accent: C.neon },
          { label: "principal components", sub: "the structure that matters", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Where those components go: straight into the adapter, while the rest of
 * the original matrix is set aside untouched. */
export const InitAdapters: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(373.73)}>
        <Title size={46} align="left">
          Principal components initialize the adapters
        </Title>
      </Reveal>
      <div style={{ height: 60 }} />
      <MatrixFactor
        delay={r(377)}
        big={{ rows: 8, cols: 8, label: "residual W", sub: "isolated, frozen", frozen: true }}
        factors={[
          { rows: 8, cols: 2, label: "A — principal", accent: C.neon },
          { rows: 2, cols: 8, label: "B — principal", accent: C.teal },
        ]}
        cell={26}
        op="+"
      />
    </AbsoluteFill>
  );
};

export const OptimalPath: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={r(382.81)}>
        <Title size={48} align="center">
          Meaningful, structured data instead of noise
        </Title>
      </Reveal>
      <Reveal delay={r(386)}>
        <Sub size={32} align="center">
          The optimizer knows the optimal gradient path from step one.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const PiSSAVerdict: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", gap: 90 }}>
        <StatCard
          value={<Highlight delay={r(392)}>+30 to 50%</Highlight>}
          label="faster convergence than LoRA"
          accent={C.neon}
          delay={r(391.53)}
          size={80}
        />
        <StatCard
          value="same VRAM"
          label="as standard LoRA"
          accent={C.teal}
          delay={r(398.83)}
          size={80}
        />
      </div>
    </AbsoluteFill>
  );
};
