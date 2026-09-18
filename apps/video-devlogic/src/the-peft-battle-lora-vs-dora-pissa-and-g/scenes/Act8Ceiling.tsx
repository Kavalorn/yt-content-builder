import { AbsoluteFill } from "remotion";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const BothAdapterBased: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={r(470.99)}>
        <Sub size={32} align="center">
          DoRA fixed geometry. PiSSA fixed convergence.
        </Sub>
      </Reveal>
      <Reveal delay={r(475.99)}>
        <Title size={48} align="center">
          But both are still <Highlight delay={r(477)} accent={C.danger}>adapter-based</Highlight>
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const FormatAndTone: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <ExpertGrid
        mode="moe"
        active={8}
        cols={12}
        rows={6}
        cell={30}
        delay={r(479.53)}
        label="frozen base + a tiny fraction trained"
        accent={C.neon}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={r(484.23)}>
        <Sub size={30} align="left">
          Works beautifully to format JSON or adjust conversational tone.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const NewDomainQuestions: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Reveal delay={r(489.77)}>
        <Title size={46} align="center">
          But a new language from scratch?
        </Title>
      </Reveal>
      <Reveal delay={r(494.31)}>
        <Title size={46} align="center">
          Or medical literature? Legal frameworks?
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const IntrinsicRankHigh: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={r(503.27)}>
        <Sub size={34} align="center">
          In these extreme scenarios, the intrinsic rank is not low.
        </Sub>
      </Reveal>
      <Reveal delay={r(508.03)}>
        <Title size={46} align="center">
          The model needs to reorganize its core knowledge
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const CapacityCollapse: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <ExpertGrid
        mode="moe"
        active={5}
        cols={12}
        rows={6}
        cell={30}
        delay={r(511.31)}
        accent={C.danger}
        label="capacity collapse"
        sub="not enough trainable parameters to absorb the shift"
      />
    </AbsoluteFill>
  );
};

export const NeedFullUpdate: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Icon name="cpu" size={64} color={C.neon} />
      <Reveal delay={r(522.97)}>
        <Title size={44} align="center">
          Update every weight — without the AdamW bottleneck
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};
