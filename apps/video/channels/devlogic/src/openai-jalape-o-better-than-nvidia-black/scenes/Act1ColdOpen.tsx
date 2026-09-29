import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { BranchFork } from "../../shared/BranchFork";
import { ModelBadge } from "../../shared/ModelBadge";
import { BarCompare } from "../../shared/BarCompare";
import { Ledger } from "../../shared/Ledger";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The reigning champion, before the challenger is even named. */
export const NvidiaKingdom: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Reveal delay={at(0.64)}>
        <Kicker delay={0}>Welcome back</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <Title delay={at(1.74)} size={68} align="left">
        For years, the story of AI has been the story of{" "}
        <Highlight delay={at(3.4)}>one company</Highlight>.
      </Title>
      <div style={{ height: 56 }} />
      <Reveal delay={at(7.98)} x={-30} y={0} style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Icon name="gpu" size={54} color={C.neon} />
        <Sub size={38} color={C.white} align="left">
          Nvidia's GPUs — the undisputed heavyweights of the AI revolution.
        </Sub>
      </Reveal>
      <div style={{ height: 46 }} />
      <Reveal delay={at(14.28)} style={{ display: "flex", gap: 18 }}>
        {["Build", "Train", "Run"].map((w) => (
          <div
            key={w}
            style={{
              padding: "14px 30px",
              borderRadius: 999,
              fontFamily: F.bold,
              fontSize: 26,
              color: C.gray,
              border: `1px solid ${C.panel}`,
              background: `${C.panel}55`,
            }}
          >
            {w}
          </div>
        ))}
        <div
          style={{
            padding: "14px 30px",
            fontFamily: F.regular,
            fontSize: 26,
            color: C.white,
            alignSelf: "center",
          }}
        >
          → stand in line, pay top dollar.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The provocation the whole video answers. */
export const TheQuestion: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26, alignItems: "center" }}>
        <Reveal delay={at(0)}>
          <Sub size={36} color={C.gray} align="center">
            What happens when the biggest AI company in the world
          </Sub>
        </Reveal>
        <Reveal delay={at(1.1)}>
          <Title delay={0} size={64} align="center">
            gets tired of <Highlight delay={at(1.6)} accent={C.danger}>waiting in line</Highlight>?
          </Title>
        </Reveal>
        <Reveal delay={at(5.16)}>
          <Sub size={34} color={C.white} align="center">
            What happens when the creator of ChatGPT builds its own silicon?
          </Sub>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The reveal: name, venue, headline claim. */
export const EnterJalapeno: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>We finally have the answer</Kicker>
      </Reveal>
      <ModelBadge
        name="Jalapeño"
        sub="OpenAI's custom AI chip"
        accent={C.neon}
        delay={at(1.9)}
        orbSize={200}
        glyph="J"
      />
      <Reveal delay={at(4.98)}>
        <Sub size={30} color={C.white} align="center">
          Unveiled at Hot Chips 2026 — the performance numbers, official.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The SemiAnalysis claim: real hardware, beating Nvidia now. */
export const SemiAnalysisReport: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>SemiAnalysis report</Kicker>
      </Reveal>
      <div style={{ height: 34 }} />
      <Title delay={at(1.38)} size={56} align="left">
        Not a prototype. It is{" "}
        <Highlight delay={at(3)}>beating Nvidia's flagship</Highlight> today.
      </Title>
      <div style={{ height: 60 }} />
      <BarCompare
        delays={[at(9.84), at(9.84) + 16, at(9.84) + 32]}
        items={[
          { label: "Speed", value: 1.9, display: "faster", accent: C.neon },
          { label: "Power efficiency", value: 1.9, display: "higher", accent: C.neon },
          { label: "Dev timeline", value: 1.9, display: "supercharged by AI", accent: C.qwen },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The map of the episode. */
export const WhatWeWillExplore: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={at(0)} size={54} align="left">
        Today, the full SemiAnalysis breakdown.
      </Title>
      <div style={{ height: 48 }} />
      <Ledger
        delay={at(5.36)}
        items={[
          { label: "Outperforms Nvidia's GB300" },
          { label: "Runs on half the power" },
          { label: "Designed by AI, in record time" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The billion-dollar question, deliberately left undecided. */
export const BillionDollarQuestion: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0} accent={C.qwen}>
          The billion-dollar question
        </Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <BranchFork
        delay={at(0.7)}
        trunk={{ label: "Jalapeño", sub: "the verdict" }}
        branches={[
          { label: "End of Nvidia's monopoly", accent: C.neon },
          { label: "The reality is more complicated", accent: C.gray },
        ]}
        active={null}
        width={1300}
        height={340}
      />
      <div style={{ height: 20 }} />
      <Reveal delay={at(6.2)}>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 30,
            color: C.gray,
            textShadow: textGlow(C.neon, 0.4),
          }}
        >
          Grab a coffee, settle in.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
