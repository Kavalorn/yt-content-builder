import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono, Sub } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { LoopRing } from "../components/LoopRing";
import { Multiplier } from "../components/Multiplier";
import { ScenarioTag } from "../components/ScenarioTag";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/**
 * The compute the scenario's lab is standing on, drawn to one scale.
 *
 * Everything is measured against GPT-4 because that is the unit the narration
 * uses, and the whole row is scaled to the largest number in it. The result is
 * that the fifty-times run — the one that sounds enormous when you hear it —
 * shows up as a fifth of a bar the moment the next one is drawn. Log axes
 * would have rescued the small bars and destroyed the point.
 */
export const OpenBrain: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 56 }}>
      <ScenarioTag when="late 2025" delay={r(71.2)} />

      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={r(77.2)} y={14}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "18px 34px",
              borderRadius: 14,
              background: `${C.qwen}12`,
              border: `1px solid ${C.qwen}88`,
              boxShadow: glow(C.qwen, 0.5),
            }}
          >
            <Icon name="server" size={40} color={C.qwen} />
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 52,
                letterSpacing: 2,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 0.8),
              }}
            >
              OpenBrain
            </span>
          </div>
        </Reveal>
        <Mono delay={r(77.8)} size={24} style={{ letterSpacing: 4 }}>
          THE LEADING AMERICAN LAB
        </Mono>
      </div>

      <BarCompare
        items={[
          { label: "GPT-4", value: 1, display: "1×", accent: C.gray },
          {
            label: "the model in training",
            value: 50,
            display: "50×",
            accent: C.qwen,
          },
          {
            label: "the run they plan next",
            value: 1000,
            display: "1000×",
            accent: C.qwen,
          },
        ]}
        max={1000}
        delays={[r(78.7), r(79.5), r(84.7)]}
        width={1220}
        barHeight={58}
      />

      <Mono delay={r(85.6)} size={22} color={`${C.gray}cc`}>
        one unit of this axis = the compute that trained GPT-4
      </Mono>
    </AbsoluteFill>
  );
};

const AimCard: React.FC<{
  label: string;
  delay: number;
  accent: string;
  on: boolean;
}> = ({ label, delay, accent, on }) => (
  <Panel
    delay={delay}
    accent={accent}
    active={on}
    padding={44}
    width={470}
    style={{ alignItems: "center", gap: 22 }}
  >
    <Icon name="target" size={72} color={accent} />
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 44,
        letterSpacing: 2,
        color: on ? accent : C.gray,
        textAlign: "center",
      }}
    >
      {label}
    </div>
  </Panel>
);

/** What the run is for. One target survives the sentence. */
export const OneJob: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 50 }}>
      <ScenarioTag when="late 2025" delay={0} />
      <Kicker delay={r(86.9)} accent={C.gray}>
        what the training run is aimed at
      </Kicker>

      <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
        <Struck at={r(87.6)} color={C.gray} to={0.22}>
          <AimCard label="CHAT" delay={r(86.9)} accent={C.gray} on={false} />
        </Struck>
        <AimCard
          label="AI RESEARCH ITSELF"
          delay={r(90.5)}
          accent={C.qwen}
          on
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The public surface of the same year. Grey, because in this film grey is
 * everyone who is not in the building.
 */
export const PublicSees: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const failing = interpolate(frame, [r(96.9), r(97.6)], [0, 4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 46 }}>
      <ScenarioTag when="2026" delay={0} />
      <Kicker delay={r(92.1)} accent={C.gray}>
        what everyone else gets to see
      </Kicker>

      <div style={{ display: "flex", gap: 34 }}>
        {[
          { label: "agents that book things", icon: "clock" as const, at: r(94.3) },
          { label: "agents that write code", icon: "cpu" as const, at: r(95.6) },
        ].map((a) => (
          <Panel
            key={a.label}
            delay={a.at}
            accent={C.gray}
            padding={36}
            width={430}
            style={{ gap: 18 }}
          >
            <Icon name={a.icon} size={44} color={C.gray} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                lineHeight: 1.15,
                color: C.white,
              }}
            >
              {a.label}
            </div>
          </Panel>
        ))}
      </div>

      {/* runs that land, and runs that do not */}
      <Reveal delay={r(96.9)} y={14}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Mono size={22} color={C.gray} style={{ marginRight: 12 }}>
            10 RUNS
          </Mono>
          {Array.from({ length: 10 }).map((_, i) => {
            const dead = [1, 4, 5, 8].indexOf(i) >= 0 && failing > [1, 4, 5, 8].indexOf(i);
            return (
              <div
                key={i}
                style={{
                  width: 46,
                  height: 26,
                  borderRadius: 4,
                  background: dead ? "transparent" : `${C.gray}44`,
                  border: `1px solid ${dead ? `${C.danger}88` : `${C.gray}66`}`,
                }}
              />
            );
          })}
        </div>
      </Reveal>

      <Reveal delay={r(99)} y={14}>
        <Chip delay={r(99)} accent={C.gray} size={30}>
          the good ones · hundreds of dollars a month
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The multiplier, at the only value it ever has in act 2. The scale it is
 * drawn against runs to ten, which looks absurd here and is the reason act 4
 * lands.
 */
export const MultiplierArrives: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 60 }}>
      <ScenarioTag when="early 2026" delay={r(101.9)} accent={C.qwen} />

      <div style={{ textAlign: "center" }}>
        <Kicker delay={r(105.2)} accent={C.qwen}>
          the scenario's own metric
        </Kicker>
        <div style={{ height: 20 }} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 60,
            letterSpacing: 3,
            color: C.white,
            opacity: 1,
          }}
        >
          RESEARCH PROGRESS MULTIPLIER
        </div>
      </div>

      <Multiplier
        steps={[{ value: 1.5, at: r(116.3) }]}
        max={10}
        delay={r(108.9)}
        accent={C.qwen}
        note="the assistant is good at one job — the lab's own"
      />

      <Reveal delay={r(121.6)} y={12}>
        <Chip delay={r(121.6)} accent={C.gray} size={26}>
          reads like a productivity story
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The ring has no last node. That is the entire claim. */
export const TheLoop: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 40 }}>
      <ScenarioTag when="early 2026" delay={0} accent={C.qwen} />
      <Kicker delay={r(124.1)} accent={C.qwen}>
        compounding
      </Kicker>
      <LoopRing
        labels={["a better model", "the research that builds it"]}
        size={480}
        accent={C.qwen}
        delay={r(124.3)}
      />
    </AbsoluteFill>
  );
};

const WorldCard: React.FC<{
  title: string;
  delay: number;
  children: React.ReactNode;
}> = ({ title, delay, children }) => (
  <Panel
    delay={delay}
    accent={C.gray}
    padding={32}
    width={330}
    style={{ gap: 20, minHeight: 260, justifyContent: "space-between" }}
  >
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 20,
        letterSpacing: 3,
        color: C.gray,
      }}
    >
      {title.toUpperCase()}
    </div>
    <div style={{ display: "flex", alignItems: "center", minHeight: 96 }}>
      {children}
    </div>
  </Panel>
);

const Big: React.FC<{ children: React.ReactNode; color?: string }> = ({
  children,
  color = C.white,
}) => (
  <span style={{ fontFamily: F.bold, fontSize: 62, lineHeight: 1, color }}>
    {children}
  </span>
);

/**
 * The year the public actually lives through, and the ring turning behind it.
 * Four unrelated headlines, one cause.
 */
export const OutsideWorld: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const cut = interpolate(frame, [r(137.3), r(139.4)], [0, 8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const closing = frame >= r(146.03);

  return (
    <AbsoluteFill style={{ ...centre, gap: 50 }}>
      <ScenarioTag when="through 2026" delay={0} />
      <Kicker delay={r(130.1)} accent={C.gray}>
        meanwhile, outside the building
      </Kicker>

      <div style={{ display: "flex", gap: 24, opacity: closing ? 0.28 : 1 }}>
        <WorldCard title="a cheaper mini model" delay={r(133.7)}>
          <Big color={C.gray}>10× cheaper</Big>
        </WorldCard>

        <WorldCard title="junior software hiring" delay={r(137.3)}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: 250 }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 5,
                  background: cut > i ? "transparent" : `${C.gray}44`,
                  border: `1px solid ${cut > i ? `${C.gray}33` : `${C.gray}88`}`,
                }}
              />
            ))}
          </div>
        </WorldCard>

        <WorldCard title="the stock market" delay={r(140.2)}>
          <Big color={C.gray}>+30%</Big>
        </WorldCard>

        <WorldCard title="marching in Washington" delay={r(143)}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name="users" size={48} color={C.gray} />
            <Big color={C.gray}>10,000</Big>
          </div>
        </WorldCard>
      </div>

      {closing ? (
        <div style={{ position: "absolute", bottom: 130 }}>
          <LoopRing
            labels={["", ""]}
            size={220}
            accent={C.qwen}
            delay={r(146.1)}
            speed={2.4}
          />
        </div>
      ) : (
        <Sub delay={r(131)} size={26} color={C.gray}>
          none of these are announcements about AI research
        </Sub>
      )}
    </AbsoluteFill>
  );
};
