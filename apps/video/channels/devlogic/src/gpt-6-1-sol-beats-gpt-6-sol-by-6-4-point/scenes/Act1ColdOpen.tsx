import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { CostRatio } from "../../shared/CostRatio";
import { DayStrip } from "../../shared/DayStrip";
import { DeltaScale } from "../../shared/DeltaScale";
import { Icon } from "../../shared/Icons";
import { LevelGauges, type Gauge } from "../../shared/LevelGauges";
import { Panel } from "../../shared/Panel";
import { RepoTree, type RepoNode } from "../../shared/RepoTree";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { ASTRA, Hero, MONEY, ModelTag, OLD, OpenAIMark, SOL, Struck } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const col: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

/** 0.00 — the number first, then what it is the distance between. */
export const SixPointFour: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const line = interpolate(frame, [r(1.0), r(1.7)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 56 }}>
      <div style={{ ...col, gap: 18 }}>
        <Kicker delay={r(0.2)}>best coding score · beaten by</Kicker>
        <Hero delay={r(0.42)} size={280} unit="pts">
          <CountUp to={6.4} decimals={1} prefix="+" delay={r(0.42)} duration={16} />
        </Hero>
        <div
          style={{
            width: 620,
            height: 3,
            background: SOL,
            boxShadow: glow(SOL, 1),
            transformOrigin: "center",
            scale: `${line} 1`,
          }}
        />
      </div>

      <DeltaScale
        width={1560}
        stemLabel="not to scale"
        unitLabel="1 pt"
        entries={[
          {
            label: "GPT-6 Sol",
            sub: "its best score",
            offset: 0,
            accent: OLD,
            mark: <OpenAIMark size={54} delay={r(6.2)} />,
            at: r(6.2),
          },
          {
            label: "GPT-6.1 Sol",
            sub: "new",
            offset: 6.4,
            accent: SOL,
            mark: <OpenAIMark size={54} delay={r(3.0)} />,
            at: r(3.0),
          },
        ]}
        gaps={[{ a: 0, b: 1, label: "+6.4 pts", at: r(7.4) }]}
      />
    </AbsoluteFill>
  );
};

const TRADE: Gauge[] = [
  { label: "Effort", icon: "sliders", accent: C.teal },
  { label: "Tokens", icon: "layers", accent: C.gray },
  { label: "Bill", icon: "dollar", accent: MONEY },
  { label: "Score", icon: "target", accent: C.white },
];

/** 9.12 — effort and money went down; then the usual trade-off, then this one. */
export const TheDial: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const usualDim = interpolate(frame, [r(24.74), r(25.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(15.14)}>
        <div style={{ display: "flex", alignItems: "center", gap: 150 }}>
          <div style={{ ...col, gap: 26 }}>
            <Icon name="clock" size={90} color={C.gray} />
            <Struck delay={r(9.3)} at={r(10.7)} size={78}>
              thinking harder
            </Struck>
          </div>
          <LevelGauges
            delay={r(11.46)}
            title="GPT-6.1 Sol"
            titleAccent={SOL}
            width={520}
            height={520}
            gauges={[TRADE[0], TRADE[2]]}
            states={[
              [0.82, 0.82],
              [0.42, 0.82],
              [0.42, 0.4],
            ]}
            at={[r(12.2), r(13.6)]}
          />
        </div>
      </Phase>

      <Phase from={r(15.14)} to={r(29.1) + 20}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 90 }}>
          <LevelGauges
            delay={r(15.4)}
            title="usually"
            width={740}
            height={560}
            dim={usualDim}
            gauges={TRADE}
            states={[
              [0.3, 0.3, 0.3, 0.45],
              [0.3, 0.3, 0.3, 0.7],
              [0.78, 0.3, 0.3, 0.7],
              [0.78, 0.8, 0.3, 0.7],
              [0.78, 0.8, 0.84, 0.7],
            ]}
            at={[r(17.8), r(19.4), r(20.9), r(22.3)]}
          />
          <div
            style={{
              width: 2,
              height: 560,
              background: `linear-gradient(180deg, transparent, ${C.teal}, transparent)`,
            }}
          />
          <LevelGauges
            delay={r(24.74)}
            title="GPT-6.1 Sol"
            titleAccent={SOL}
            width={740}
            height={560}
            gauges={TRADE.map((g) => (g.label === "Score" ? { ...g, accent: SOL } : g))}
            states={[
              [0.78, 0.8, 0.84, 0.7],
              [0.42, 0.8, 0.84, 0.7],
              [0.42, 0.46, 0.46, 0.7],
              [0.42, 0.46, 0.46, 0.9],
            ]}
            at={[r(25.2), r(26.3), r(27.4)]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const REPO: RepoNode[] = [
  { name: "src", depth: 0, dir: true },
  { name: "api", depth: 1, dir: true },
  { name: "routes.ts", depth: 2 },
  { name: "auth.ts", depth: 2 },
  { name: "billing", depth: 1, dir: true },
  { name: "invoice.ts", depth: 2 },
  { name: "ledger.ts", depth: 2 },
  { name: "tax_rules.ts", depth: 2 },
  { name: "db", depth: 1, dir: true },
  { name: "migrations", depth: 2, dir: true },
  { name: "schema.sql", depth: 2 },
  { name: "tests", depth: 0, dir: true },
  { name: "billing.test.ts", depth: 1 },
  { name: "package.json", depth: 0 },
  { name: "README.md", depth: 0 },
];

const QuizCard: React.FC<{ delay: number; outAt: number }> = ({ delay, outAt }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [outAt, outAt + 12], [1, 0.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ opacity: fade }}>
      <Panel delay={delay} width={500} padding={34} accent={C.gray}>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3, marginBottom: 22 }}>
          QUESTION 7 / 20
        </div>
        {["A", "B", "C", "D"].map((k, i) => (
          <div
            key={k}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              marginTop: i === 0 ? 0 : 14,
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                border: `2px solid ${C.gray}88`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 22,
                color: C.gray,
              }}
            >
              {k}
            </div>
            <div style={{ height: 14, width: 180 + ((i * 67) % 140), borderRadius: 7, background: `${C.gray}33` }} />
          </div>
        ))}
      </Panel>
    </div>
  );
};

/** 29.10 — not a quiz: a repository, and an agent walking through it. */
export const RealCodebases: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 110 }}>
      <div style={{ ...col, gap: 30 }}>
        <QuizCard delay={r(29.2)} outAt={r(30.1)} />
        <Struck delay={r(29.3)} at={r(30.1)} size={52}>
          trivia quiz
        </Struck>
      </div>
      <div style={{ ...col, alignItems: "flex-start", gap: 24 }}>
        <Kicker delay={r(30.66)}>software engineering</Kicker>
        <RepoTree
          delay={r(30.9)}
          title="~/work/payments-service"
          agentLabel="coding agent"
          width={860}
          rowHeight={40}
          nodes={REPO}
          path={[14, 2, 5, 6, 10, 12, 5]}
          pathAt={r(32.2)}
          pathEvery={20}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 37.26 — the second number: the same score as the flagship, a fifth of the bill. */
export const SecondNumber: SceneComponent = ({ start }) => {
  const r = rel(start);
  const eq = useEnter(r(41.0), 12);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 80 }}>
      <Kicker delay={r(37.4)}>number two · same coding test</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <ModelTag name="GPT-6.1 Sol" color={SOL} delay={r(40.2)} size={58} glowing />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 110,
            color: C.white,
            opacity: eq,
            translate: `0 ${(1 - eq) * 20}px`,
          }}
        >
          =
        </div>
        <ModelTag
          name="GPT-6 Astra"
          color={ASTRA}
          sub="top of the GPT-6 family"
          delay={r(41.3)}
          size={58}
        />
      </div>
      <CostRatio
        rows={[
          { label: "GPT-6.1 Sol", units: 1, accent: SOL, at: r(43.5) },
          { label: "GPT-6 Astra", units: 5, accent: ASTRA, at: r(43.9) },
        ]}
        ratio="≈ 1/5"
        ratioSub="of the cost"
        ratioAt={r(45.3)}
        coin={78}
      />
    </AbsoluteFill>
  );
};

/** 47.12 — introduced on the 22nd, upgraded before the month is out. */
export const NotEvenOver: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 30 }}>
      <Kicker delay={r(47.3)}>the timing</Kicker>
      <DayStrip
        delay={r(47.6)}
        days={30}
        month="September"
        width={1680}
        marks={[{ day: 22, label: "GPT-6 Sol", sub: "introduced", color: OLD, at: r(50.6) }]}
        span={{ from: 23, to: 30, label: "GPT-6.1 Sol", sub: "same month", color: SOL, at: r(53.3) }}
      />
      <Reveal delay={r(56.6)} y={16}>
        <Chip accent={SOL} solid size={30}>
          +6.4 pts over its best
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** 58.64 — the question is not "is it good", it is how often you need the flagship. */
export const HowOften: SceneComponent = ({ start }) => {
  const r = rel(start);
  const check = useEnter(r(59.8), 10);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <ModelTag name="GPT-6.1 Sol" color={SOL} delay={r(58.9)} size={46} />
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            background: `${SOL}22`,
            border: `2px solid ${SOL}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: check,
            boxShadow: glow(SOL, 0.6),
          }}
        >
          <Icon name="check" size={34} color={SOL} />
        </div>
      </div>
      <RouteSplit
        delay={r(61.9)}
        width={1560}
        height={480}
        nodeWidth={420}
        source={{ label: "Coding work", sub: "your tasks" }}
        branches={[
          { label: "GPT-6.1 Sol", sub: "cheap default", accent: SOL, share: 0.8, shareLabel: "" },
          { label: "GPT-6 Astra", sub: "the expensive one", accent: ASTRA, share: 0.2, shareLabel: "" },
        ]}
      />
      <Reveal delay={r(65.4)} y={14}>
        <Chip accent={ASTRA} size={30}>
          Astra: less often
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};
