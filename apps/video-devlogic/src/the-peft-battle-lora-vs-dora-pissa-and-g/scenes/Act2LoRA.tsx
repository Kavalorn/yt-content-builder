import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { FlowChain } from "../../shared/FlowChain";
import { MatrixFactor } from "../../shared/MatrixFactor";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const LoRAIntro: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={r(79.23)}>
        <Kicker>The industry standard</Kicker>
      </Reveal>
      <Reveal delay={r(79.9)}>
        <Title size={104} align="center" accent={C.neon}>
          LoRA
        </Title>
      </Reveal>
      <Reveal delay={r(81.5)}>
        <Sub size={34}>Low-Rank Adaptation — bypassing the memory wall</Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The hypothesis stated as plainly as the narration states it — a matrix
 * that looks dense collapsing to a thin, low-rank shape. */
export const LowRankHypothesis: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(86.25)}>
        <Kicker>The core hypothesis</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={r(86.25)}>
        <Title size={56} align="left">
          Weight updates have a <Highlight delay={r(89)}>low intrinsic rank</Highlight>
        </Title>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={r(90)}>
        <Sub size={32} align="left">
          They don't need the full matrix — a thin one captures almost all of it.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The mechanism: freeze the base weight, inject a down-projection and an
 * up-projection instead of touching the big matrix. */
export const InjectMatrices: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(92.35)}>
        <Title size={50} align="left">
          Freeze the base weight. Inject two tiny matrices.
        </Title>
      </Reveal>
      <div style={{ height: 70 }} />
      <MatrixFactor
        delay={r(96)}
        big={{ rows: 8, cols: 8, label: "W (frozen)", frozen: true }}
        factors={[
          { rows: 8, cols: 2, label: "A — reduces dim", accent: C.neon },
          { rows: 2, cols: 8, label: "B — restores it", accent: C.teal },
        ]}
        cell={26}
      />
    </AbsoluteFill>
  );
};

/** The compression number, then the payoff that makes it free at inference:
 * the pair merges straight back into the frozen weight. */
export const RankSixteen: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <div style={{ display: "flex", gap: 90, alignItems: "center" }}>
        <StatCard
          value="99%+"
          label="fewer trainable params at rank 16"
          accent={C.neon}
          delay={r(106.5)}
          size={100}
        />
        <StatCard
          value="0ms"
          label="added inference latency"
          accent={C.teal}
          delay={r(112.5)}
          size={100}
        />
      </div>
      <div style={{ height: 80 }} />
      <FlowChain
        delay={r(112)}
        nodeWidth={280}
        nodes={[
          { label: "A × B", sub: "trained pair", accent: C.neon },
          { label: "merged into W", sub: "after training", accent: C.teal },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The honest cost: LoRA's accuracy gap against full fine-tuning on the
 * hardest tasks. */
export const AccuracyDrop: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(120.67)}>
        <Title size={52} align="left">
          But classical LoRA has structural flaws
        </Title>
      </Reveal>
      <div style={{ height: 56 }} />
      <BarCompare
        delay={r(125.67)}
        width={1300}
        items={[
          { label: "full fine-tuning", value: 100, display: "baseline", accent: C.gray },
          {
            label: "standard LoRA · reasoning & code",
            value: 96,
            display: "−3 to −5%",
            accent: C.danger,
          },
        ]}
      />
      <div style={{ height: 44 }} />
      <Reveal delay={r(136.5)}>
        <Sub size={32} align="left">
          The gap comes from geometry, not from parameter count.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The geometric flaw itself: one matrix product controls both magnitude
 * and direction, so the optimizer cannot move one without the other. */
export const CoupledUpdate: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Reveal delay={r(139.53)}>
        <Title size={54} align="center">
          Magnitude and direction, <Highlight accent={C.danger} delay={r(142)}>rigidly coupled</Highlight>
        </Title>
      </Reveal>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 26,
          padding: "26px 44px",
          borderRadius: 16,
          background: `${C.panel}88`,
          border: `1px solid ${C.danger}55`,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 40, color: C.white }}>
          A × B
        </span>
        <span style={{ fontSize: 34, color: C.danger }}>= one product, two jobs</span>
      </div>
      <Reveal delay={r(146.4)}>
        <Sub size={30} align="center">
          Random initialization, limited capacity for a genuinely new domain.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
