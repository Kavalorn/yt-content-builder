import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { BarCompare } from "../../shared/BarCompare";
import { Panel } from "../../shared/Panel";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The blunt answer to the obvious question. */
export const CancelOrders: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)}>
        <Sub size={32} color={C.gray} align="center">
          Cancel all their Nvidia orders?
        </Sub>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={at(6.14)} style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Icon name="cross" size={64} color={C.danger} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 72,
            color: C.danger,
            textShadow: textGlow(C.danger, 1),
          }}
        >
          Absolutely not.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The scope limit: inference only, training stays Nvidia's. */
export const InferenceOnly: SceneComponent = ({ start }) => {
  const at = rel(start);
  const box = (title: string, sub: string, accent: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 460 }}>
      <div style={{ fontFamily: F.bold, fontSize: 36, color: accent }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Jalapeño is strictly an inference chip</Kicker>
      </Reveal>
      <div style={{ height: 50 }} />
      <SplitCompare
        delay={at(3.1)}
        centerGlyph="vs"
        left={box("Training", "GPT-5, GPT-6, Sora — Nvidia GPUs, still", C.neon)}
        right={box("Inference", "day-to-day serving — Jalapeño", C.qwen)}
      />
    </AbsoluteFill>
  );
};

/** The gigawatt Vera Rubin commitment — proof training stays on Nvidia. */
export const GigawattDeal: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <StatCard value="1 GW" label="Nvidia Vera Rubin, deployed" accent={C.neon} delay={at(0)} size={90} />
      <div style={{ height: 40 }} />
      <CalendarStrip
        delay={at(3.62)}
        from={{ year: 2026, month: 1 }}
        months={12}
        spans={[{ from: 6, to: 12, label: "H2 2026", color: C.neon, delay: at(3.62) + 6 }]}
        width={1300}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={at(10)}>
        <Sub size={28} color={C.white} align="left">
          The real story here: leverage, not a funeral.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** How custom silicon protects the margin at scale. */
export const LowerOpex: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={46} align="left">
        Moving inference to their own silicon lowers recurring costs.
      </Title>
      <div style={{ height: 60 }} />
      <BarCompare
        max={1}
        delays={[at(9.3), at(9.3) + 18]}
        items={[
          { label: "Nvidia-only inference", value: 1, display: "recurring cost", accent: C.gray },
          { label: "With Jalapeño", value: 0.55, display: "protected margins", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The leverage this buys OpenAI at the negotiating table. */
export const NegotiatingLeverage: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Panel delay={at(0)} accent={C.neon} active width={1300} padding={54}>
        <div style={{ fontFamily: F.regular, fontSize: 34, lineHeight: 1.4, color: C.white, textAlign: "center" }}>
          "We have options for half of our workload."
        </div>
      </Panel>
      <div style={{ height: 36 }} />
      <Reveal delay={at(9.4)}>
        <Sub size={28} color={C.gray} align="center">
          Exactly what OpenAI can now say to Nvidia.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The closing metaphor for the act. */
export const WarningShot: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)} style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Icon name="bolt" size={54} color={C.neon} />
        <Title delay={0} size={54} align="center">
          A <Highlight delay={at(1)}>warning shot</Highlight> across Nvidia's bow.
        </Title>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={at(3.3)}>
        <Sub size={28} color={C.gray} align="center">
          A viable escape route — built by OpenAI's own engineering.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
