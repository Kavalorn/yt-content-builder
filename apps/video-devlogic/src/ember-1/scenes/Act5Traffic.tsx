import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { RankClimb } from "../../shared/RankClimb";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { CountUp, StatCard } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Highlight, Kicker, Mono, Title } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow } from "../../shared/theme";
import { Frame, Gap, note } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * Two live tests, on one axis, with the band where they overlap — because the
 * claim is not that a test happened but that both customers ran it at the same
 * time on their own production traffic.
 */
export const ProxyToTraffic: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(335.03)}>Benchmarks are a proxy</Kicker>
      <Gap h={10} />
      <Reveal delay={t(336.69)} y={14}>
        <Title size={62} align="left">
          The harder test is <Highlight delay={t(337.4)}>traffic</Highlight>
        </Title>
      </Reveal>
      <Gap h={52} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ScheduleLanes
          width={1520}
          span={6}
          laneHeight={88}
          labelWidth={380}
          delay={t(338.83)}
          stagger={22}
          ticks={["week 1", "week 2", "week 3", "week 4", "week 5", "week 6"]}
          overlap={{
            from: 1.5,
            to: 4.6,
            label: "both live · same weeks",
            at: t(342.4),
          }}
          lanes={[
            {
              label: "Customer A",
              sub: "production coding traffic",
              accent: C.neon,
              spans: [
                {
                  from: 1.5,
                  to: 5.2,
                  label: "Ember-1 vs base, live",
                  at: t(339.6),
                },
              ],
            },
            {
              label: "Customer B",
              sub: "production coding traffic",
              accent: C.teal,
              spans: [
                {
                  from: 1.5,
                  to: 4.6,
                  label: "Ember-1 vs base, live",
                  at: t(340.8),
                },
              ],
            },
          ]}
        />
      </div>
      <Gap h={26} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <Mono size={23}>
          not a lab · their own workloads, their own traffic
        </Mono>
      </div>
    </Frame>
  );
};

/** The three downstream numbers, drawn small and equal, because "held or moved
 * in the right direction" is a statement about all three at once. */
const MetricTile: React.FC<{
  label: string;
  state: string;
  ok: number;
  delay: number;
}> = ({ label, state, ok, delay }) => (
  <Panel delay={delay} width={340} padding={24}>
    <div style={{ ...note, letterSpacing: 3, color: C.gray }}>{label}</div>
    <Gap h={16} />
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        opacity: ok,
      }}
    >
      <Icon name="check" size={26} color={C.neon} />
      <span style={{ fontFamily: F.bold, fontSize: 30, color: C.neon }}>
        {state}
      </span>
    </div>
  </Panel>
);

/**
 * Two customers, one result each. The percentage is the same on both cards on
 * purpose — the release reports it as the same finding twice, so the picture
 * repeats it rather than averaging it into one bigger number.
 */
export const BothCustomers: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const card = (name: string, accent: string, at: number) => (
    <Panel delay={at} width={640} padding={32}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name="users" size={28} color={accent} />
        <span style={{ ...note, letterSpacing: 3, color: accent }}>
          {name}
        </span>
      </div>
      <Gap h={22} />
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 20,
        }}
      >
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 92,
            lineHeight: 1,
            color: C.white,
            textShadow: glow(accent, 0.7),
          }}
        >
          <CountUp to={35} delay={at + 6} duration={22} prefix="−" suffix="%" />
        </span>
        <span
          style={{
            fontFamily: F.regular,
            fontSize: 28,
            color: C.gray,
            paddingBottom: 12,
          }}
        >
          tokens per task
        </span>
      </div>
      <Gap h={20} />
      <Chip delay={at + 22} accent={accent} size={23}>
        quality: comparable
      </Chip>
    </Panel>
  );

  return (
    <Frame>
      <Kicker delay={t(343.97)}>Both tests, same shape</Kicker>
      <Gap h={34} />
      <div style={{ display: "flex", gap: 36, justifyContent: "center" }}>
        {card("CUSTOMER A", C.neon, t(344.6))}
        {card("CUSTOMER B", C.teal, t(348.4))}
      </div>
      <Gap h={46} />
      <div style={{ display: "flex", gap: 26, justifyContent: "center" }}>
        <MetricTile
          label="TASK COMPLETION"
          state="held"
          ok={interpolate(frame, [t(350.8), t(351.8)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}
          delay={t(350.8)}
        />
        <MetricTile
          label="SUCCESS SCORE"
          state="held"
          ok={interpolate(frame, [t(352.4), t(353.4)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}
          delay={t(352.4)}
        />
        <MetricTile
          label="FAILURE RATE"
          state="down"
          ok={interpolate(frame, [t(354.0), t(355.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}
          delay={t(354.0)}
        />
      </div>
    </Frame>
  );
};

/**
 * A tie and two collapse — which is the shape of the whole claim, so the duel
 * is zoomed onto a hundredth of a point while the two token cuts get their own
 * figures next to it.
 */
export const TieTest: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(356.81)}>One of those live tests</Kicker>
      <Gap h={30} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ScoreDuel
          title="Quality score"
          sub="live traffic · one customer"
          entries={[
            {
              label: "base model",
              value: 0.751,
              display: "0.751",
              accent: C.gray,
              at: t(357.6),
            },
            {
              label: "Ember-1",
              value: 0.753,
              display: "0.753",
              accent: C.neon,
              at: t(359.4),
            },
          ]}
          min={0.74}
          max={0.76}
          width={1560}
          barHeight={74}
          labelWidth={420}
          gap={{ a: 0, b: 1, label: "essentially a tie", at: t(361.4) }}
          lead={1}
          leadAt={t(363.4)}
          delay={t(357.6)}
          accent={C.neon}
        />
      </div>
      <Gap h={44} />
      <div style={{ display: "flex", gap: 40, justifyContent: "center" }}>
        <StatCard
          value={<CountUp to={71} delay={t(364.4)} duration={26} prefix="−" suffix="%" />}
          label="reasoning tokens"
          delay={t(364.4)}
          size={104}
        />
        <StatCard
          value={<CountUp to={39} delay={t(366.6)} duration={26} prefix="−" suffix="%" />}
          label="total tokens"
          delay={t(366.6)}
          accent={C.teal}
          size={104}
        />
      </div>
    </Frame>
  );
};

/**
 * Fewer tokens, and fewer steps to the same place. The steps matter because a
 * shorter answer that took more turns would not be a saving, so the two panels
 * sit side by side and are read together.
 */
export const FewerSteps: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(382.33), t(383.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <div style={{ position: "relative", minHeight: 700 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 1 - swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(371.19)}>Per task, on live work</Kicker>
          <Gap h={40} />
          <div
            style={{
              display: "flex",
              gap: 40,
              justifyContent: "center",
              alignItems: "flex-start",
            }}
          >
            <Panel delay={t(371.8)} width={700} padding={30}>
              <div style={{ ...note, letterSpacing: 3 }}>
                OUTPUT PER TASK
              </div>
              <Gap h={26} />
              <BarCompare
                width={620}
                barHeight={46}
                delay={t(372.2)}
                stagger={16}
                items={[
                  {
                    label: "base model",
                    value: 49,
                    display: "49k tokens",
                    accent: C.gray,
                  },
                  {
                    label: "Ember-1",
                    value: 29,
                    display: "under 30k",
                    accent: C.neon,
                  },
                ]}
                max={49}
              />
            </Panel>
            <Panel delay={t(375.4)} width={700} padding={30}>
              <div style={{ ...note, letterSpacing: 3 }}>
                STEPS TO THE ANSWER
              </div>
              <Gap h={26} />
              <BarCompare
                width={620}
                barHeight={46}
                delay={t(375.8)}
                stagger={16}
                items={[
                  {
                    label: "base model",
                    value: 23.8,
                    display: "23.8 steps",
                    accent: C.gray,
                  },
                  {
                    label: "Ember-1",
                    value: 21.4,
                    display: "21.4 steps",
                    accent: C.neon,
                  },
                ]}
                max={23.8}
              />
            </Panel>
          </div>
          <Gap h={40} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <ChipRow
              items={["fewer tokens", "fewer turns", "same destination"]}
              delay={t(378.6)}
              stagger={12}
              accent={C.neon}
              size={25}
            />
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(382.33)}>Adoption, in the order it happened</Kicker>
          <Gap h={30} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <StepLadder
              width={1240}
              height={440}
              delay={t(383.0)}
              stagger={26}
              openTop
              steps={[
                {
                  label: "live AB test",
                  sub: "two customers, real traffic",
                  accent: C.teal,
                },
                {
                  label: "in production",
                  sub: "one customer, running it now",
                  accent: C.neon,
                },
                {
                  label: "replaces the base model",
                  sub: "the plan they are scaling toward",
                  accent: C.qwen,
                },
              ]}
            />
          </div>
        </div>
      </div>
    </Frame>
  );
};

/**
 * A clinical benchmark, not a coding one: five hundred cases drawn as five
 * hundred cells, and then the leaderboard it produced. The leaderboard carries
 * no figures — the source reports a frontier for cost per task, so the claim
 * on screen is the order, not a score.
 */
export const Bedside: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(400.89), t(401.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const coda = interpolate(frame, [t(412.91), t(413.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <div style={{ position: "relative", minHeight: 700 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 1 - swap,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 70,
          }}
        >
          <UnitGrid
            cols={25}
            rows={20}
            cell={20}
            gap={5}
            unit="one clinical case"
            label="500"
            sub="physician-validated cases"
            litOver={48}
            delay={t(390.2)}
            marks={[
              { index: 42, color: C.qwen, at: t(396.4), label: "specialty" },
              { index: 137, color: C.qwen, at: t(396.8) },
              { index: 231, color: C.qwen, at: t(397.2) },
              { index: 318, color: C.qwen, at: t(397.6) },
              { index: 404, color: C.qwen, at: t(398.0) },
            ]}
          />
          <div style={{ width: 620 }}>
            <Kicker delay={t(389.43)}>Built by doctors</Kicker>
            <Gap h={16} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 56,
                color: C.white,
                lineHeight: 1.15,
              }}
            >
              Bedside Bench
            </div>
            <Gap h={20} />
            <Reveal delay={t(396.4)} y={12}>
              <div
                style={{
                  fontFamily: F.regular,
                  fontSize: 30,
                  color: C.gray,
                  lineHeight: 1.35,
                }}
              >
                ten medical specialties, and not one of the benchmarks written
                for coding models
              </div>
            </Reveal>
            <Gap h={28} />
            <Reveal delay={t(398.6)} y={10}>
              <ChipRow
                items={["clinical cases", "cost per task"]}
                delay={t(398.6)}
                stagger={12}
                accent={C.qwen}
                size={24}
                justify="flex-start"
              />
            </Reveal>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(400.89)}>A new frontier for cost per task</Kicker>
          <Gap h={34} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <RankClimb
              width={1300}
              rowHeight={92}
              title="Bedside Bench · cost per task"
              badge="new frontier"
              delay={t(401.6)}
              stagger={18}
              moveAt={t(405.4)}
              moveDuration={56}
              valueAt={t(407.6)}
              mover={3}
              to={0}
              entries={[
                { label: "GPT-5.6 Sol", sub: "closed", accent: C.gray },
                { label: "GPT-6 Astra", sub: "closed", accent: C.gray },
                { label: "Claude Opus 5", sub: "closed", accent: C.gray },
                { label: "Ember-1", sub: "open, on Serverless", accent: C.neon },
              ]}
            />
          </div>
          <Gap h={40} />
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              opacity: coda,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "16px 34px",
                borderRadius: 999,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}14`,
                boxShadow: glow(C.neon, 0.7),
              }}
            >
              <Icon name="target" size={30} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>
                the edge three labs had been trading
              </span>
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
};