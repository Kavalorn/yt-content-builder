import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { FlowChain } from "../../shared/FlowChain";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** The old public position, stated as a fixed panel — before it flips. */
export const SharpTurn: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>CEO Sam Altman, previously</Kicker>
      <div style={{ height: 44 }} />
      <Panel delay={r(371.87)} width={1200} padding={56}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 44,
            lineHeight: 1.3,
            color: C.white,
            textAlign: "center",
          }}
        >
          "Progress should be transparent, continuous, and completely unhindered."
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

/** The reversal, drawn as the same two-column shape the video already trained the eye on. */
export const ToneFlipped: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={58} align="center">
        Now, the tone has completely flipped.
      </Title>
      <div style={{ height: 60 }} />
      <SplitCompare
        left={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 42, color: C.gray }}>Resisted</div>
            <Sub size={24}>calls for a slowdown</Sub>
          </div>
        }
        right={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 42, color: C.neon }}>Backing</div>
            <Sub size={24}>a petition for government coordination</Sub>
          </div>
        }
        centerGlyph={<span style={{ fontSize: 34, color: C.gray }}>→</span>}
        delay={r(383.13)}
      />
    </AbsoluteFill>
  );
};

/** No longer confident it can manage the risk alone. */
export const DramaticShift: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Reveal delay={off(0.2)}>
        <Title size={62} align="center">
          The internal scares were severe enough to change minds.
        </Title>
      </Reveal>
      {frame > r(400.49) ? (
        <>
          <div style={{ height: 50 }} />
          <Reveal delay={0} duration={12}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 44,
                color: C.danger,
                textShadow: textGlow(C.danger, 1),
              }}
            >
              No longer confident it can manage this in isolation.
            </div>
          </Reveal>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** A quieter beat — what the shift actually reflects. */
export const GrowingMaturity: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>A growing maturity</Kicker>
      <div style={{ height: 46 }} />
      <BulletList
        items={[
          "Dynamic, emerging systems",
          "Behavior their own creators do not fully understand",
        ]}
        delays={[r(411.99), r(414.75)]}
        size={38}
      />
    </AbsoluteFill>
  );
};

/** Not one company's rules any more — a shared baseline. */
export const CollectiveBaseline: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <FlowChain
        nodes={[
          { label: "One company", sub: "sets the rules", accent: C.gray },
          { label: "Collective baseline", sub: "before the next generation", accent: C.neon },
        ]}
        delays={[off(0.4), r(421.75)]}
        nodeWidth={420}
      />
    </AbsoluteFill>
  );
};
