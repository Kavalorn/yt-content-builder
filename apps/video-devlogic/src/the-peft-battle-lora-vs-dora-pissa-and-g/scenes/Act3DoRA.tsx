import { AbsoluteFill } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { MatrixFactor } from "../../shared/MatrixFactor";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const DoRAIntro: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(156.72)}>
        <Kicker>Solving the coupling problem</Kicker>
      </Reveal>
      <Reveal delay={r(157.4)}>
        <Title size={100} align="center" accent={C.neon}>
          DoRA
        </Title>
      </Reveal>
      <Reveal delay={r(159)}>
        <Sub size={32}>Weight-Decomposed Low-Rank Adaptation</Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The linear-algebra premise stated as a picture: any vector is a length
 * (magnitude) and an orientation (direction). */
export const MagnitudeDirection: SceneComponent = ({ start }) => {
  const r = rel(start);
  const enter = useEnter(r(165.5), 20);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Reveal delay={r(164.82)}>
        <Title size={50} align="center">
          Any vector is a <Highlight delay={r(168)}>magnitude</Highlight> and a{" "}
          <Highlight delay={r(171.5)} accent={C.teal}>
            direction
          </Highlight>
        </Title>
      </Reveal>
      <svg width={520} height={260} style={{ opacity: enter }}>
        <line x1={40} y1={220} x2={460} y2={220} stroke={`${C.gray}33`} strokeWidth={2} />
        <line x1={40} y1={220} x2={40} y2={20} stroke={`${C.gray}33`} strokeWidth={2} />
        <line
          x1={40}
          y1={220}
          x2={400}
          y2={60}
          stroke={C.neon}
          strokeWidth={5}
          markerEnd="url(#arrow)"
          style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }}
        />
        <defs>
          <marker id="arrow" markerWidth="10" markerHeight="10" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill={C.neon} />
          </marker>
        </defs>
        <text x={230} y={130} fill={C.white} fontFamily={F.bold} fontSize={24}>
          length = magnitude
        </text>
        <text x={330} y={200} fill={C.teal} fontFamily={F.bold} fontSize={24}>
          orientation = direction
        </text>
      </svg>
    </AbsoluteFill>
  );
};

/** The contrast: full fine-tuning can move direction without dragging
 * magnitude along; standard LoRA cannot. */
export const FullFreedom: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <SplitCompare
        delay={r(177)}
        centerGlyph="VS"
        left={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <Icon name="sliders" size={64} color={C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, textAlign: "center" }}>
              Full fine-tuning
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center", maxWidth: 380 }}>
              every parameter moves independently
            </div>
          </div>
        }
        right={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <Icon name="lock" size={64} color={C.danger} />
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, textAlign: "center" }}>
              Standard LoRA
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center", maxWidth: 380 }}>
              magnitude and direction forced together
            </div>
          </div>
        }
      />
    </AbsoluteFill>
  );
};

/** The mechanism named precisely: one product, two jobs. */
export const SameMatrixProduct: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={r(189.8)}>
        <Title size={52} align="center">
          Same matrix product controls both
        </Title>
      </Reveal>
      <div
        style={{
          padding: "30px 50px",
          borderRadius: 18,
          background: `${C.panel}88`,
          border: `1px solid ${C.danger}55`,
          boxShadow: glow(C.danger, 0.5),
          fontFamily: F.mono,
          fontSize: 42,
          color: C.white,
        }}
      >
        ΔW = A × B
      </div>
      <Reveal delay={r(193.5)}>
        <Sub size={30}>Severely limiting the model's expressiveness.</Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** DoRA's core move: split the frozen weight itself into a magnitude vector
 * and a direction matrix before any adapter touches it. */
export const DoRADecomposition: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(197.24)}>
        <Title size={48} align="left">
          DoRA decomposes the pretrained weight itself
        </Title>
      </Reveal>
      <div style={{ height: 70 }} />
      <MatrixFactor
        delay={r(199.5)}
        op="+"
        big={{ rows: 8, cols: 8, label: "W (pretrained)", frozen: true }}
        factors={[
          { rows: 8, cols: 1, label: "magnitude", accent: C.qwen },
          { rows: 8, cols: 8, label: "direction", accent: C.neon },
        ]}
        cell={24}
      />
    </AbsoluteFill>
  );
};

/** The payoff: two independent training paths, one per property, which is
 * what "unlinked" means in practice. */
export const Unlinked: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(204.16)}>
        <Title size={44} align="left">
          Two independent training paths
        </Title>
      </Reveal>
      <div style={{ height: 56 }} />
      <FlowChain
        delay={r(207)}
        stagger={18}
        nodeWidth={310}
        nodes={[
          { label: "direction matrix", sub: "trained via LoRA A × B", accent: C.neon },
        ]}
      />
      <div style={{ height: 24 }} />
      <FlowChain
        delay={r(211)}
        stagger={18}
        nodeWidth={310}
        nodes={[
          { label: "magnitude vector", sub: "trained on its own learning rate", accent: C.qwen },
        ]}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={r(213.5)}>
        <Sub size={30} align="left">
          Geometric freedom restored — precise, delicate feature adjustments.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
