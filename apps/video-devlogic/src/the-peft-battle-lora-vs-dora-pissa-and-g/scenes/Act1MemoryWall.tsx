import { AbsoluteFill } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { LineChart } from "../../shared/LineChart";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, textGlow, useEnter } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** The hook. Channel identity plus the sound bed, nothing else — the title
 * card has to read in under four seconds. */
export const ColdOpen: SceneComponent = () => {
  const enter = useEnter(off(0), 16);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <div
        style={{
          fontSize: 34,
          letterSpacing: 10,
          textTransform: "uppercase",
          color: C.neon,
          opacity: enter,
        }}
      >
        DevLogic
      </div>
      <Waveform width={620} height={80} bars={44} color={C.neon} amplitude={0.5} seed="cold" />
    </AbsoluteFill>
  );
};

/** The scale mismatch the whole video rests on, drawn as two diverging
 * curves rather than asserted — model size climbing, GPU memory crawling. */
export const TheGap: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(4.6)}>
        <Kicker>The mismatch</Kicker>
      </Reveal>
      <div style={{ height: 24 }} />
      <Reveal delay={r(4.6)}>
        <Title size={54} align="left">
          Model demand is outrunning <Highlight delay={r(10)}>GPU capacity</Highlight>.
        </Title>
      </Reveal>
      <div style={{ height: 50 }} />
      <LineChart
        delay={r(6)}
        drawDuration={140}
        min={0}
        max={100}
        xLabels={["2020", "2021", "2022", "2023", "2024", "2025"]}
        series={[
          { label: "model parameters", color: C.danger, values: [8, 16, 30, 52, 78, 98] },
          { label: "consumer GPU VRAM", color: C.neon, values: [8, 11, 14, 18, 22, 26] },
        ]}
        width={1500}
        height={420}
      />
    </AbsoluteFill>
  );
};

/** The baseline the whole film argues against: adapt a generalist by
 * touching every one of its weights. */
export const FullFineTuning: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(15.6)}>
        <Kicker>2026 · Parameter-Efficient Fine-Tuning</Kicker>
      </Reveal>
      <div style={{ height: 22 }} />
      <Reveal delay={r(15.6)}>
        <Title size={58} align="left">
          The traditional approach: <Highlight delay={r(28)}>Full Fine-Tuning</Highlight>
        </Title>
      </Reveal>
      <div style={{ height: 70 }} />
      <FlowChain
        delay={r(20.5)}
        stagger={16}
        nodeWidth={330}
        nodes={[
          { label: "generalist base model", sub: "pretrained", accent: C.gray },
          { label: "full fine-tuning", sub: "every weight updated", accent: C.neon },
          { label: "specialized expert", sub: "target task", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** What "every weight updated" actually costs: weights, gradients, and
 * optimizer state, all resident at once. */
export const GradientsAndStates: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(32.4)}>
        <Title size={54} align="left">
          Full fine-tuning stores more than the weights
        </Title>
      </Reveal>
      <div style={{ height: 56 }} />
      <MemoryStack
        delay={r(33.5)}
        capacity={24}
        capacityLabel="single enterprise GPU"
        scaleMax={40}
        width={1420}
        segments={[
          { label: "weights", gb: 14, accent: C.neon },
          { label: "gradients", gb: 14, accent: C.teal },
          { label: "optimizer states", gb: 14, accent: C.danger },
        ]}
      />
      <div style={{ height: 44 }} />
      <Reveal delay={r(41.6)}>
        <Sub size={34} color={C.white}>
          One model, three copies in memory — this is why it demands entire clusters.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** AdamW named as the specific culprit: per-parameter momentum and variance
 * triple to quadruple the footprint, and the wall is a hard line, not a
 * metaphor. */
export const AdamWCulprit: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(48.24)}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <Icon name="alert" size={48} color={C.danger} />
          <span
            style={{
              fontSize: 52,
              fontFamily: F.bold,
              color: C.white,
              textShadow: textGlow(C.danger, 0.7),
            }}
          >
            The culprit: the AdamW optimizer
          </span>
        </div>
      </Reveal>
      <div style={{ height: 56 }} />
      <MemoryStack
        delay={r(52.5)}
        capacity={16}
        capacityLabel="consumer GPU"
        scaleMax={26}
        width={1420}
        segments={[
          { label: "weights", gb: 7, accent: C.neon },
          { label: "momentum", gb: 7, accent: C.teal },
          { label: "variance", gb: 7, accent: C.danger },
        ]}
      />
      <div style={{ height: 44 }} />
      <Reveal delay={r(60.7)}>
        <Sub size={34} color={C.white}>
          A memory wall that makes deep adaptation physically impossible on consumer hardware.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The pivot the rest of the video expands on. */
export const PeftIntro: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={r(69.5)}>
        <Kicker>The shift</Kicker>
      </Reveal>
      <Reveal delay={r(70.2)}>
        <Title size={90} align="center" accent={C.neon}>
          Parameter-Efficient Fine-Tuning
        </Title>
      </Reveal>
      <StatCard
        value="< 1%"
        label="of parameters trained"
        accent={C.neon}
        delay={r(73.5)}
        size={90}
      />
    </AbsoluteFill>
  );
};
