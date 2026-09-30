import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Chip } from "../../shared/Chip";
import { EffortCurve } from "../../shared/EffortCurve";
import { Icon } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { RepoTree, type RepoNode } from "../../shared/RepoTree";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { EffortPicker } from "../components/EffortPicker";
import { Hero, MONEY, ModelTag, OLD, OpenAIMark, SOL, Struck } from "../components/kit";
import { PointRuler } from "../components/PointRuler";
import { rel, type SceneComponent } from "../timeline";

const col: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const REPO: RepoNode[] = [
  { name: "services", depth: 0, dir: true },
  { name: "checkout", depth: 1, dir: true },
  { name: "cart.py", depth: 2 },
  { name: "pricing.py", depth: 2 },
  { name: "inventory", depth: 1, dir: true },
  { name: "stock.py", depth: 2 },
  { name: "sync_jobs.py", depth: 2 },
  { name: "shared", depth: 0, dir: true },
  { name: "db.py", depth: 1 },
  { name: "events.py", depth: 1 },
  { name: "tests", depth: 0, dir: true },
  { name: "test_pricing.py", depth: 1 },
  { name: "pyproject.toml", depth: 0 },
];

/** 69.95 — the benchmark by name, then what it is not, then what it is. */
export const TheTest: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(79.1)}>
        <div style={{ ...col, gap: 44 }}>
          <Kicker delay={r(70.4)}>the test itself</Kicker>
          <Hero delay={r(72.3)} size={230} unit="version 1.1">
            Deep SWE
          </Hero>
          <Sub delay={r(75.2)} size={42} align="center">
            complex software engineering tasks · real codebases
          </Sub>
        </div>
      </Phase>

      <Phase from={r(79.1)} to={r(86.87) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <div style={{ ...col, alignItems: "flex-start", gap: 36 }}>
            <Kicker delay={r(79.2)}>Deep SWE v1.1 · not</Kicker>
            <Struck delay={r(79.3)} at={r(80.0)} size={66}>
              toy puzzles
            </Struck>
            <Struck delay={r(80.3)} at={r(81.0)} size={66}>
              single functions
            </Struck>
            <Reveal delay={r(84.4)} y={14}>
              <Chip accent={SOL} solid size={32}>
                code it didn’t write
              </Chip>
            </Reveal>
          </div>
          <RepoTree
            delay={r(82.0)}
            title="~/someone-elses-repo"
            agentLabel="model under test"
            width={820}
            rowHeight={44}
            nodes={REPO}
            path={[12, 3, 9, 6, 8, 11, 3]}
            pathAt={r(83.2)}
            pathEvery={16}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** 86.87 — the vendor's sentence, with the two words that carry it underlined. */
export const ExactWording: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 64 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <OpenAIMark size={64} delay={r(87.0)} />
        <Kicker delay={r(87.1)}>the exact wording</Kicker>
      </div>
      <QuoteBlock delay={r(90.1)} source="OpenAI · GPT-6.1 Sol announcement" size={68} maxWidth={1600}>
        The new Sol beats GPT-6 Sol’s <Highlight delay={r(99.3)}>best score</Highlight> by 6.4{" "}
        <Highlight delay={r(98.5)}>percentage points</Highlight>, at a lower reasoning effort and a lower cost.
      </QuoteBlock>
      <Reveal delay={r(98.3)} y={14}>
        <Chip accent={SOL} size={30}>
          two details
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** 100.79 — detail one: 6.4 is a length on a 100-point scale, not a growth rate. */
export const PointsNotPercent: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strong = interpolate(frame, [r(109.0), r(109.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 40 }}>
      <Kicker delay={r(100.9)}>detail one · points, not percent</Kicker>
      <PointRuler size={6.4} label="+6.4 pts" delay={r(102.6)} blockAt={r(103.6)} strong={strong} width={1600} />
      <div style={{ display: "flex", alignItems: "center", gap: 80, minHeight: 100 }}>
        <Struck delay={r(105.8)} at={r(107.0)} size={58}>
          +6.4% of its own score
        </Struck>
        <Reveal delay={r(109.1)} y={14}>
          <Chip accent={SOL} solid size={34}>
            a big step for a .1 release
          </Chip>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** 113.17 — detail two: what the effort setting is, and what turning it up buys. */
export const EffortDial: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 70 }}>
      <Kicker delay={r(113.3)}>detail two · best score</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
        <EffortPicker delay={r(114.7)} steps={[r(115.6), r(116.6), r(117.5), r(118.4)]} width={1000} />
        <BulletList
          size={48}
          gap={38}
          delays={[r(120.4), r(121.5), r(122.8)]}
          items={[
            { text: "higher score", icon: <Icon name="target" size={42} color={C.white} /> },
            { text: "more output tokens", icon: <Icon name="layers" size={42} color={C.gray} /> },
            { text: "bigger bill", icon: <Icon name="dollar" size={42} color={MONEY} /> },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 124.21 — the old model's best as a ceiling, and where the new curve clears it. */
export const ClearsCeiling: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center" }}>
      <EffortCurve
        width={1660}
        height={820}
        delay={r(124.3)}
        models={[
          { label: "GPT-6 Sol", color: OLD, from: 0.24, to: 0.6, at: r(124.4) },
          { label: "GPT-6.1 Sol", color: SOL, from: 0.36, to: 0.8, at: r(128.5) },
        ]}
        ceilingOf={0}
        ceilingLabel="GPT-6 Sol’s best"
        ceilingAt={r(125.8)}
        crossOf={1}
        crossLabel="cleared at a lower setting"
        crossAt={r(130.4)}
        savedLabel="effort you no longer need"
      />
    </AbsoluteFill>
  );
};

/** 133.23 — not more thinking: a better model. */
export const TheModelItself: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 70 }}>
      <Kicker delay={r(133.4)}>worth underlining</Kicker>
      <Reveal delay={r(135.3)} y={16}>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <Icon name="clock" size={84} color={C.gray} />
          <Struck at={r(136.9)} size={84}>
            thinking longer
          </Struck>
        </div>
      </Reveal>
      <Title delay={r(138.0)} size={124} align="center">
        the <Highlight delay={r(138.4)}>model itself</Highlight>
      </Title>
      <ModelTag name="GPT-6.1 Sol" color={SOL} delay={r(138.6)} size={48} glowing />
    </AbsoluteFill>
  );
};
