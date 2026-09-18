import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChapterCard } from "../../shared/ChapterCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { TopKGate } from "../../shared/TopKGate";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** One slab of act 2 is replaced, and nothing else about the block changes. */
export const Conditional: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(173.5)}>Conditional computation</Kicker>

      <div style={{ height: 56 }} />

      <FlowChain
        nodeWidth={250}
        delays={[t(174.0), t(174.7), t(179.8), t(180.9), t(182.0)]}
        nodes={[
          { label: "token", sub: "one word" },
          { label: "attention", sub: "unchanged" },
          { label: "router", sub: "scores every expert", accent: C.qwen },
          { label: "2 experts", sub: "out of eight", accent: C.neon },
          { label: "next layer" },
        ]}
      />

      <div style={{ height: 64 }} />

      <Reveal delay={t(183.6)} y={18}>
        <Sub delay={0} size={38} color={C.gray}>
          The knowledge stays. The bill does not.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Two halves of the same block, now obeying two different rules. */
export const Triage: SceneComponent = ({ start }) => {
  const t = rel(start);

  const routed = [
    { token: "photosynthesis", to: "biology", tone: C.neon },
    { token: "∮ dz", to: "mathematics", tone: C.qwen },
    { token: "def __init__", to: "code", tone: C.neon },
  ];

  return (
    <AbsoluteFill>
      <Phase from={t(186.33)} to={t(192.8)}>
        <SplitCompare
          delay={t(186.7)}
          centerGlyph={<span style={{ fontFamily: F.mono, fontSize: 40 }}>vs</span>}
          left={
            <Panel delay={t(186.9)} width={620} height={330} accent={C.gray}>
              <Icon name="layers" size={52} color={C.gray} />
              <div style={{ height: 22 }} />
              <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
                attention
              </div>
              <div style={{ height: 14 }} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
                still sees the whole sequence
              </div>
            </Panel>
          }
          right={
            <Panel delay={t(187.7)} width={620} height={330} accent={C.neon} active>
              <Icon name="branch" size={52} color={C.neon} />
              <div style={{ height: 22 }} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 46,
                  color: C.white,
                  textShadow: textGlow(C.neon, 0.7),
                }}
              >
                feed-forward
              </div>
              <div style={{ height: 14 }} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
                chosen per token
              </div>
            </Panel>
          }
        />
      </Phase>

      <Phase from={t(192.8)} to={t(197.75)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(193.1)}>The router, in one picture</Kicker>
          <div style={{ height: 50 }} />
          {routed.map((r, i) => (
            <Reveal
              key={r.token}
              delay={t(193.6 + i * 0.9)}
              duration={11}
              x={-30}
              y={0}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                marginBottom: 24,
              }}
            >
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.white,
                  width: 420,
                  textAlign: "right",
                }}
              >
                {r.token}
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>
                ▸
              </span>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 34,
                  color: r.tone,
                  padding: "12px 26px",
                  borderRadius: 999,
                  border: `1px solid ${r.tone}77`,
                  background: `${r.tone}12`,
                  width: 300,
                  textAlign: "center",
                }}
              >
                {r.to}
              </span>
            </Reveal>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The gate itself: scores, a cut at k, and weights that come from the raw
 * scores of the survivors. */
export const TopK: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopKGate
        delay={t(198.0)}
        width={1400}
        rowHeight={60}
        input="∮ dz"
        inputSub="one token"
        k={2}
        label="router score · trainable matrix"
        scoreAt={t(198.7)}
        pickAt={t(204.1)}
        weightAt={t(209.6)}
        note="the six that were not picked cost nothing"
        noteAt={t(206.2)}
        candidates={[
          { label: "E1", score: 0.31 },
          { label: "E2", score: 0.74 },
          { label: "E3", score: 0.18 },
          { label: "E4", score: 0.52 },
          { label: "E5", score: 0.91 },
          { label: "E6", score: 0.27 },
          { label: "E7", score: 0.44 },
          { label: "E8", score: 0.12 },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The first design that shipped, and the number that made everyone look. */
export const Mixtral: SceneComponent = ({ start }) => {
  const t = rel(start);
  const lit = [1, 4];

  return (
    <AbsoluteFill>
      <Phase from={t(214.17)} to={t(224.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Title delay={t(214.5)} size={54}>
            Mixtral 8×7B
          </Title>
          <div style={{ height: 56 }} />
          <div style={{ display: "flex", gap: 22 }}>
            {Array.from({ length: 8 }).map((_, i) => {
              const on = lit.includes(i);
              return (
                <Reveal key={i} delay={t(215.3 + i * 0.16)} duration={12} y={16}>
                  <div
                    style={{
                      width: 148,
                      height: 190,
                      borderRadius: 12,
                      background: on ? `${C.neon}1e` : `${C.panel}55`,
                      border: `1px solid ${on ? C.neon : C.panel}`,
                      boxShadow: on ? glow(C.neon, 0.5) : "none",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 12,
                      opacity: on ? 1 : 0.5,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 30,
                        color: on ? C.neon : C.gray,
                      }}
                    >
                      {`E${i + 1}`}
                    </span>
                    <span
                      style={{
                        fontFamily: F.regular,
                        fontSize: 22,
                        color: C.gray,
                      }}
                    >
                      7B
                    </span>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <div style={{ height: 46 }} />
          <Reveal delay={t(220.4)} y={16}>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
              two of them per word
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(224.6)} to={t(230.99)}>
        <BarCompare
          delay={t(225.3)}
          stagger={18}
          width={1120}
          barHeight={78}
          max={50}
          items={[
            { label: "parameters held", value: 47, display: "47B", accent: C.gray },
            {
              label: "parameters run per token",
              value: 13,
              display: "13B",
              accent: C.neon,
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The one call to action in the film, parked on the sentence written for it. */
export const Subscribe: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(230.99)} to={t(235.9)}>
        <div style={{ display: "flex", gap: 46 }}>
          <Panel delay={t(231.3)} width={540} height={300} accent={C.neon} active>
            <Icon name="bolt" size={54} color={C.neon} />
            <div style={{ height: 18 }} />
            <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
              runs like 13B
            </div>
          </Panel>
          <Panel delay={t(232.1)} width={540} height={300} accent={C.gray}>
            <Icon name="database" size={54} color={C.gray} />
            <div style={{ height: 18 }} />
            <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
              remembers like 47B
            </div>
          </Panel>
        </div>
      </Phase>

      <Phase from={t(235.9)} to={t(245.21)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Reveal delay={t(236.3)} y={24}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "26px 56px",
                borderRadius: 999,
                background: `${C.neon}18`,
                border: `1px solid ${C.neon}88`,
                boxShadow: glow(C.neon, 0.8),
              }}
            >
              <Icon name="check" size={42} color={C.neon} />
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 54,
                  color: C.neon,
                  letterSpacing: 1,
                }}
              >
                Subscribe
              </span>
            </div>
          </Reveal>
          <div style={{ height: 40 }} />
          <Reveal delay={t(241.0)} y={18}>
            <Sub delay={0} size={36} color={C.gray}>
              The physics of these machines, one film at a time.
            </Sub>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What eight big experts do with the boring half of a language. */
export const Duplication: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(245.5)} size={52}>
        Eight experts, <Highlight delay={t(250.3)}>eight copies</Highlight> of the same
        grammar
      </Title>

      <div style={{ height: 58 }} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 300px)", gap: 24 }}>
        {[
          "biology",
          "code",
          "maths",
          "history",
          "law",
          "physics",
          "music",
          "medicine",
        ].map((topic, i) => (
          <Reveal key={topic} delay={t(246.4 + i * 0.18)} duration={12} y={16}>
            <div
              style={{
                padding: "20px 22px",
                borderRadius: 12,
                background: `${C.panel}55`,
                border: `1px solid ${C.panel}`,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: C.gray,
                  marginBottom: 16,
                }}
              >
                {topic}
              </div>
              <Reveal delay={t(250.6 + i * 0.1)} duration={10} y={8}>
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: `${C.qwen}1e`,
                    border: `1px solid ${C.qwen}99`,
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.qwen,
                    textAlign: "center",
                  }}
                >
                  plurals · commas · “the”
                </div>
              </Reveal>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 50 }} />

      <Reveal delay={t(253.4)} y={18}>
        <Sub delay={0} size={34} color={C.gray}>
          Paid for eight times over, in memory that could have held something else.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const ActFourCard: SceneComponent = () => (
  <ChapterCard
    index="04"
    showKicker={false}
    title="Fine-grained experts"
    subtitle="hundreds of specialists, and one that never sleeps"
  />
);
