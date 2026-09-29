import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { ScoreGrid, type ScoreColumn, type ScoreRow } from "../../shared/ScoreGrid";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const COLUMNS: ScoreColumn[] = [
  { label: "DoRA", accent: C.neon },
  { label: "PiSSA", accent: C.teal },
  { label: "GaLore", accent: C.qwen },
];

const ROWS: ScoreRow[] = [
  { label: "peak accuracy / precision", scores: [3, 2, 2] },
  { label: "convergence speed", scores: [1, 3, 1] },
  { label: "handles a domain shift", scores: [1, 1, 3] },
  { label: "VRAM efficiency", scores: [2, 3, 2] },
];

export const HowToChoose: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={r(711.5)}>
        <Title size={56} align="center">
          How do you choose, in 2026?
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const DoRAForPrecision: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(714.64)}>
        <Kicker>Complex NLU, absolute precision</Kicker>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={r(714.64)}>
        <Title size={44} align="left">
          <Highlight delay={r(717)}>DoRA</Highlight> is your best choice
        </Title>
      </Reveal>
      <div style={{ height: 44 }} />
      <ScoreGrid columns={COLUMNS} rows={ROWS} focus={0} delay={r(719)} focusAt={r(719)} />
    </AbsoluteFill>
  );
};

export const DoRARecap: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={r(727.36)}>
        <Sub size={34} align="center">
          Mimics full fine-tuning's accuracy, minimal VRAM overhead.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const PiSSAForBudget: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(732.02)}>
        <Kicker>Strict time or budget constraints</Kicker>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={r(732.02)}>
        <Title size={44} align="left">
          <Highlight delay={r(734)} accent={C.teal}>PiSSA's</Highlight> rapid convergence wins
        </Title>
      </Reveal>
      <div style={{ height: 44 }} />
      <ScoreGrid columns={COLUMNS} rows={ROWS} focus={1} delay={r(735)} focusAt={r(735)} />
    </AbsoluteFill>
  );
};

export const GaLoreForDomainShift: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={r(740.26)}>
        <Kicker>A massive domain shift</Kicker>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={r(740.26)}>
        <Title size={44} align="left">
          <Highlight delay={r(742)} accent={C.qwen}>GaLore</Highlight> updates every parameter
        </Title>
      </Reveal>
      <div style={{ height: 44 }} />
      <ScoreGrid columns={COLUMNS} rows={ROWS} focus={2} delay={r(743)} focusAt={r(743)} />
    </AbsoluteFill>
  );
};

export const Close: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={r(750.74)}>
        <Title size={50} align="center">
          The days of applying basic LoRA to everything are over
        </Title>
      </Reveal>
      <Reveal delay={r(755.12)}>
        <Sub size={32} align="center">
          Know your hardware limits, know the geometry of your updates, pick the right projection.
        </Sub>
      </Reveal>
      <Reveal delay={r(765)}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="mic" size={40} color={C.neon} />
          <Sub size={30} color={C.neon}>
            Which PEFT architecture are you deploying next?
          </Sub>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
