import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { ChapterCard } from "../../shared/ChapterCard";
import { LoadBalance } from "../../shared/LoadBalance";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { TopKGate } from "../../shared/TopKGate";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const N = 32;

/** The three distributions this act walks through. Deterministic by
 * construction — the same bars have to be recognisable from scene to scene. */
const EVEN = Array.from({ length: N }, (_, i) => 1 + 0.1 * Math.sin(i * 2.3));
const SKEW = Array.from({ length: N }, (_, i) =>
  i === 5 || i === 17 || i === 26 ? 2.8 : 0.7 + 0.09 * Math.sin(i * 1.7),
);
const DEAD = Array.from({ length: N }, (_, i) =>
  i === 5 ? 9.4 : i === 17 ? 8.1 : i === 26 ? 7.2 : 0.05 + 0.02 * Math.sin(i * 3.1),
);

/** The loop that does the damage, drawn once so the next two scenes can just
 * be its consequences. */
export const Collapse: SceneComponent = ({ start }) => {
  const t = rel(start);

  const steps = [
    "picked slightly more often",
    "trained slightly harder",
    "scores slightly higher",
  ];

  return (
    <AbsoluteFill>
      <Phase from={t(355.69)} to={t(362.1)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(356.0)} accent={C.danger}>
            Expert collapse
          </Kicker>
          <div style={{ height: 44 }} />
          <LoadBalance
            delay={t(356.5)}
            width={1320}
            height={330}
            loads={EVEN}
            evenLabel="even share"
            label="tokens received · early training"
          />
        </div>
      </Phase>

      <Phase from={t(362.1)} to={t(369.73)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            {steps.map((s, i) => (
              <Reveal key={s} delay={t(362.6 + i * 0.9)} duration={13} y={18}>
                <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
                  <div
                    style={{
                      width: 320,
                      padding: "28px 26px",
                      borderRadius: 14,
                      background: `${C.panel}66`,
                      border: `1px solid ${C.danger}66`,
                      fontFamily: F.bold,
                      fontSize: 30,
                      color: C.white,
                      textAlign: "center",
                    }}
                  >
                    {s}
                  </div>
                  {i < steps.length - 1 ? (
                    <span style={{ fontFamily: F.mono, fontSize: 34, color: C.danger }}>
                      ▸
                    </span>
                  ) : null}
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={t(365.9)} duration={16} y={0}>
            <svg width={1120} height={140} viewBox="0 0 1120 140">
              <defs>
                <marker
                  id="collapse-arrow"
                  markerWidth="10"
                  markerHeight="10"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0 0 L8 4 L0 8 z" fill={C.danger} />
                </marker>
              </defs>
              <path
                d="M1060 8 C1060 90, 900 118, 560 118 C220 118, 60 90, 60 12"
                fill="none"
                stroke={C.danger}
                strokeWidth={2}
                markerEnd="url(#collapse-arrow)"
              />
              <text
                x={560}
                y={104}
                textAnchor="middle"
                style={{ fontFamily: F.mono, fontSize: 26, fill: C.danger }}
              >
                so it gets picked even more often
              </text>
            </svg>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The runaway, in place: the same bars, moving. */
export const RichGetRicher: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(370.1)} size={50}>
        A lucky start is all it takes
      </Title>

      <div style={{ height: 56 }} />

      <LoadBalance
        delay={t(370.8)}
        width={1360}
        height={380}
        loads={EVEN}
        to={SKEW}
        shiftAt={t(373.1)}
        shiftDuration={150}
        evenLabel="even share"
        label="tokens received · per expert"
        note="the ones that win early are the only ones that learn"
        noteAt={t(377.2)}
      />
    </AbsoluteFill>
  );
};

/** Where the loop ends if nothing stops it. */
export const NinetyPercent: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(383.53)} to={t(396.0)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <LoadBalance
            delay={t(383.8)}
            width={1360}
            height={400}
            loads={SKEW}
            to={DEAD}
            shiftAt={t(384.7)}
            shiftDuration={110}
            deadBelow={0.01}
            deadAt={t(389.9)}
            deadLabel="no tokens · no gradient · no function"
            evenLabel="even share"
            label="tokens received · a few epochs later"
          />
          <div style={{ height: 30 }} />
          <Reveal delay={t(386.7)} y={16}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 44,
                color: C.danger,
                textShadow: textGlow(C.danger, 0.7),
              }}
            >
              90% of everything, into three of them
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(396.0)} to={t(400.25)}>
        <div style={{ display: "flex", gap: 60 }}>
          <StatCard
            value="29"
            label="experts still in memory"
            accent={C.gray}
            delay={t(396.4)}
          />
          <StatCard
            value="0"
            label="tokens they will ever see"
            accent={C.danger}
            delay={t(397.1)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The old fix, and the price written into it. */
export const AuxLoss: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(400.5)}>The fix everyone used</Kicker>

      <div style={{ height: 40 }} />

      <Reveal delay={t(401.1)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "26px 44px",
            borderRadius: 14,
            background: `${C.panel}66`,
            border: `1px solid ${C.neon}55`,
            fontFamily: F.mono,
            fontSize: 44,
            color: C.white,
          }}
        >
          <span>loss</span>
          <span style={{ color: C.gray }}>=</span>
          <span>prediction error</span>
          <span style={{ color: C.gray }}>+</span>
          <span
            style={{
              color: C.qwen,
              textShadow: textGlow(C.qwen, 0.8),
              padding: "6px 14px",
              borderRadius: 8,
              border: `1px solid ${C.qwen}66`,
            }}
          >
            α · imbalance
          </span>
        </div>
      </Reveal>

      <div style={{ height: 54 }} />

      <LoadBalance
        delay={t(405.0)}
        width={1300}
        height={320}
        loads={DEAD}
        to={EVEN}
        shiftAt={t(406.4)}
        shiftDuration={70}
        evenLabel="even share"
        label="tokens received · with the penalty on"
      />
    </AbsoluteFill>
  );
};

/** The penalty working, and the damage it does while it works. */
export const QuotaRouting: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopKGate
        delay={t(412.3)}
        width={1400}
        rowHeight={58}
        input="∫ x² dx"
        inputSub="one token"
        k={2}
        label="routing under a balance penalty"
        scoreAt={t(412.9)}
        pickAt={t(415.4)}
        biasAt={t(419.6)}
        note="the queue decided, not the meaning"
        noteAt={t(425.6)}
        candidates={[
          { label: "calculus", score: 0.96, bias: -0.72 },
          { label: "algebra", score: 0.71, bias: -0.44 },
          { label: "poetry", score: 0.22, bias: 0.34 },
          { label: "cooking", score: 0.17, bias: 0.31 },
          { label: "law", score: 0.41, bias: 0.05 },
          { label: "biology", score: 0.33, bias: 0.12 },
          { label: "history", score: 0.28, bias: 0.09 },
          { label: "music", score: 0.19, bias: 0.11 },
        ]}
      />

      <div style={{ height: 40 }} />

      <Reveal delay={t(421.0)} y={16}>
        <Sub delay={0} size={32} color={C.qwen}>
          the specialists that fit are full — the server queues say so
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Two doors, both bad — which is why the next act exists. */
export const Stuck: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(431.0)} size={50}>
        Pick your <Highlight delay={t(437.6)}>failure</Highlight>
      </Title>

      <div style={{ height: 50 }} />

      <BranchFork
        delay={t(431.6)}
        width={1520}
        height={430}
        nodeWidth={420}
        trunk={{ label: "Train a sparse network", sub: "hundreds of experts" }}
        active={null}
        branches={[
          {
            label: "No penalty",
            sub: "three experts do all the work",
            accent: C.danger,
          },
          {
            label: "Penalty",
            sub: "tokens land at the wrong desk",
            accent: C.qwen,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

export const ActSixCard: SceneComponent = () => (
  <ChapterCard
    index="06"
    showKicker={false}
    title="Loss-free balancing"
    subtitle="move the queue, leave the mathematics alone"
  />
);
