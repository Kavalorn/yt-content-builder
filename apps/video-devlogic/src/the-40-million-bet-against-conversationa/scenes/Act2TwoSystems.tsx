import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { TokenStream } from "../../shared/TokenStream";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Shared layout for the two system cards, so they read as one comparison. */
const SystemPanel: React.FC<{
  index: string;
  name: string;
  accent: string;
  traits: { title: string; value: string; at: number }[];
  delay: number;
}> = ({ index, name, accent, traits, delay }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
    <Reveal delay={delay} y={22}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 120,
            lineHeight: 1,
            color: "transparent",
            WebkitTextStroke: `2px ${accent}99`,
          }}
        >
          {index}
        </span>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 64,
            color: C.white,
            textShadow: textGlow(accent, 0.9),
          }}
        >
          {name}
        </span>
      </div>
    </Reveal>

    <div style={{ display: "flex", gap: 26 }}>
      {traits.map((t) => (
        <FeatureCard
          key={t.title}
          title={t.title}
          value={t.value}
          accent={accent}
          delay={t.at}
          width={420}
        />
      ))}
    </div>
  </div>
);

/**
 * The framework, with the one piece of context the narration leaves out: this
 * is not a new idea from an AI lab, it is fifty-year-old psychology.
 */
export const TwoSystems: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(28.43)} to={at(36.45)}>
        <div style={{ padding: 130, width: "100%" }}>
          <Kicker delay={at(29.6)}>Where the design comes from</Kicker>
          <div style={{ height: 40 }} />
          <Title delay={at(30.0)} size={78} align="left">
            Before the model, <Highlight delay={at(31.6)}>the brain</Highlight>
          </Title>
          <div style={{ height: 34 }} />
          <Reveal delay={at(33.0)} y={20}>
            <Sub size={40}>
              The architecture argument is borrowed from psychology, not from
              machine learning — and it is about fifty years old.
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(36.45)} to={at(41.99)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "stretch", gap: 60 }}>
            {[
              { n: "1", label: "recognise", accent: C.neon, d: at(36.7) },
              { n: "2", label: "work it out", accent: C.qwen, d: at(38.4) },
            ].map((s) => (
              <Reveal key={s.n} delay={s.d} y={26}>
                <Panel accent={s.accent} delay={0} width={560} padding={48}>
                  <div
                    style={{
                      fontFamily: F.bold,
                      fontSize: 148,
                      lineHeight: 1,
                      color: s.accent,
                      textShadow: textGlow(s.accent, 1.1),
                    }}
                  >
                    {s.n}
                  </div>
                  <div
                    style={{
                      marginTop: 18,
                      fontFamily: F.regular,
                      fontSize: 38,
                      color: C.white,
                    }}
                  >
                    {s.label}
                  </div>
                </Panel>
              </Reveal>
            ))}
          </div>

          <Reveal delay={at(40.0)} y={18}>
            <div
              style={{
                marginTop: 52,
                fontFamily: F.mono,
                fontSize: 26,
                color: C.gray,
                letterSpacing: 1,
              }}
            >
              dual-process theory · popularised by Daniel Kahneman, 2011
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** System 1 with the numbers attached — it is fast in a measurable way. */
export const SystemOne: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <SystemPanel
        index="1"
        name="the reflex"
        accent={C.neon}
        delay={at(42.2)}
        traits={[
          { title: "effort", value: "none", at: at(45.0) },
          { title: "control", value: "automatic", at: at(45.9) },
          { title: "output", value: "a verdict", at: at(46.8) },
        ]}
      />

      <div style={{ height: 66 }} />

      <div style={{ display: "flex", gap: 30 }}>
        {[
          { what: "gist of a photo", ms: "≈ 13 ms", d: at(48.4) },
          { what: "a face is a face", ms: "≈ 170 ms", d: at(50.2) },
          { what: "that voice is angry", ms: "< 1 s", d: at(52.0) },
        ].map((e) => (
          <Reveal key={e.what} delay={e.d} y={20}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 18,
                padding: "20px 30px",
                borderRadius: 12,
                background: `${C.neon}12`,
                border: `1px solid ${C.neon}55`,
                boxShadow: glow(C.neon, 0.3),
              }}
            >
              <span style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>
                {e.what}
              </span>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 32,
                  color: C.neon,
                  textShadow: textGlow(C.neon, 0.8),
                }}
              >
                {e.ms}
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** System 2, same layout, opposite numbers — and Kahneman's own example. */
export const SystemTwo: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const steps = [
    { text: "17 × 24", d: at(61.4) },
    { text: "17 × 20 = 340", d: at(62.6) },
    { text: "17 × 4 = 68", d: at(63.8) },
    { text: "340 + 68 = 408", d: at(65.0) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <SystemPanel
        index="2"
        name="the worker"
        accent={C.qwen}
        delay={at(55.7)}
        traits={[
          { title: "effort", value: "full attention", at: at(58.5) },
          { title: "control", value: "deliberate", at: at(59.3) },
          { title: "output", value: "a chain of steps", at: at(60.1) },
        ]}
      />

      <div style={{ height: 66 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        {steps.map((s, i) => (
          <React.Fragment key={s.text}>
            {i > 0 ? (
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.gray,
                  opacity: interpolate(frame, [s.d - 6, s.d], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  }),
                }}
              >
                →
              </span>
            ) : null}
            <Reveal delay={s.d} y={16}>
              <div
                style={{
                  padding: "20px 28px",
                  borderRadius: 12,
                  background: `${C.qwen}12`,
                  border: `1px solid ${C.qwen}55`,
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: i === steps.length - 1 ? C.white : C.gray,
                  textShadow: i === steps.length - 1 ? textGlow(C.qwen, 0.9) : "none",
                }}
              >
                {s.text}
              </div>
            </Reveal>
          </React.Fragment>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * What a language model actually computes, and the thing we bolt onto it to
 * fake the second system: more tokens, in order, each one a full pass.
 */
export const OneArchitecture: SceneComponent = ({ start }) => {
  const at = rel(start);

  const cot = [
    "is",
    "this",
    "ticket",
    "urgent",
    "?",
    "Let",
    "me",
    "think",
    "step",
    "by",
    "step",
    ".",
    "The",
    "customer",
    "mentions",
    "a",
    "failed",
    "payment",
    ",",
    "which",
    "usually",
    "means",
    "...",
    "Therefore",
    "the",
    "answer",
    "is",
    "yes",
  ];

  return (
    <AbsoluteFill>
      <Phase from={at(67.59)} to={at(78.61)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 100,
          }}
        >
          <Kicker delay={at(68.0)}>One architecture, two jobs</Kicker>
          <div style={{ height: 46 }} />

          <div style={{ display: "flex", alignItems: "center", gap: 46 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {[
                { t: "recognise", d: at(69.4), tone: C.neon },
                { t: "work it out", d: at(70.6), tone: C.qwen },
              ].map((j) => (
                <Reveal key={j.t} delay={j.d} x={-30} y={0}>
                  <div
                    style={{
                      padding: "18px 26px",
                      borderRadius: 999,
                      border: `1px solid ${j.tone}88`,
                      color: j.tone,
                      fontFamily: F.bold,
                      fontSize: 30,
                    }}
                  >
                    {j.t}
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={at(72.2)} y={0} x={-20}>
              <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray }}>→</div>
            </Reveal>

            <Reveal delay={at(73.9)} y={24}>
              <Panel accent={C.ai} delay={0} width={780} padding={44}>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    color: C.gray,
                  }}
                >
                  what the model actually computes
                </div>
                <div
                  style={{
                    marginTop: 22,
                    fontFamily: F.mono,
                    fontSize: 46,
                    color: C.white,
                    textShadow: textGlow(C.ai, 0.9),
                  }}
                >
                  P(next token | everything so far)
                </div>
                <div
                  style={{
                    marginTop: 20,
                    fontFamily: F.regular,
                    fontSize: 28,
                    color: C.gray,
                  }}
                >
                  a pattern matcher, running once per word
                </div>
              </Panel>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={at(78.61)} to={at(84.63)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 110,
          }}
        >
          <TokenStream
            tokens={cot}
            prompt={5}
            label="'reason step by step' — the second system, faked with more tokens"
            emitAt={at(79.0)}
            emitEvery={6}
            recompute
            width={1560}
            size={27}
            accent={C.ai}
          />
          <Reveal delay={at(82.6)} y={20}>
            <div
              style={{
                marginTop: 54,
                fontFamily: F.bold,
                fontSize: 42,
                color: C.white,
              }}
            >
              every token is another full pass through the network
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The mismatch, made arithmetic: a forward pass costs roughly two floating
 * point operations per parameter per token, so a 600B-parameter model spends
 * about a trillion of them to answer a question worth one multiplication.
 */
export const RestaurantTip: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(84.63)} to={at(93.65)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 100,
          }}
        >
          <Reveal delay={at(85.0)} y={22}>
            <Panel accent={C.ai} delay={0} width={900} padding={38}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 46,
                    color: C.white,
                    textShadow: textGlow(C.ai, 0.9),
                  }}
                >
                  reasoning model
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>
                  600B params · seconds per answer
                </span>
              </div>
            </Panel>
          </Reveal>

          <Reveal delay={at(88.6)} y={0}>
            <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray, margin: "26px 0" }}>
              ↓
            </div>
          </Reveal>

          <div style={{ display: "flex", gap: 34 }}>
            {[
              { title: "route this ticket", value: "1 of 4", d: at(89.4) },
              { title: "is this spam?", value: "true / false", d: at(90.8) },
              { title: "needs a human?", value: "true / false", d: at(92.0) },
            ].map((t) => (
              <FeatureCard
                key={t.title}
                title={t.title}
                value={t.value}
                sub="answer space, in full"
                accent={C.neon}
                delay={t.d}
                width={470}
              />
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={at(93.65)} to={at(103.77)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 90,
          }}
        >
          <MagnitudeScale
            delay={at(94.0)}
            stagger={34}
            from={0}
            to={13}
            unit="floating point operations"
            width={1600}
            height={430}
            items={[
              {
                label: "the actual question",
                sub: "$64.20 × 0.18",
                value: 1,
                display: "1 multiply",
                accent: C.neon,
                at: at(94.4),
              },
              {
                label: "one token from a 600B model",
                sub: "≈ 2 × parameters",
                value: 1.2e12,
                display: "1.2 TFLOP",
                accent: C.danger,
                at: at(96.6),
              },
            ]}
            gap={{ from: 0, to: 1, label: "12 orders of magnitude", at: at(99.8) }}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Where the company comes from, and the structural fact it is built on. */
export const Founders: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(103.77)} to={at(107.83)}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <Reveal delay={at(104.0)} y={22}>
            <div
              style={{
                padding: "26px 40px",
                borderRadius: 14,
                border: `1px solid ${C.qwen}88`,
                background: `${C.qwen}12`,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
              }}
            >
              a system 2 engine
            </div>
          </Reveal>
          <Reveal delay={at(104.9)} y={0}>
            <Icon name="cross" size={54} color={C.danger} />
          </Reveal>
          <Reveal delay={at(105.4)} y={22}>
            <div
              style={{
                padding: "26px 40px",
                borderRadius: 14,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}12`,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
              }}
            >
              on a system 1 job
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(107.83)} to={at(114.65)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 110,
          }}
        >
          <Kicker delay={at(108.0)}>Who is making the bet</Kicker>
          <div style={{ height: 56 }} />
          <FlowChain
            delays={[at(108.4), at(111.3), at(112.7)]}
            nodeWidth={400}
            nodes={[
              { label: "OpenAI", sub: "core research" },
              { label: "left", sub: "for enterprise backends", accent: C.gray },
              { label: "TypeSafe AI", sub: "$40M seed", accent: C.neon },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(114.65)} to={at(119.81)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            {[
              { icon: "server" as const, label: "service", tone: C.teal },
              { icon: "cpu" as const, label: "model", tone: C.neon },
              { icon: "server" as const, label: "service", tone: C.teal },
            ].map((n, i) => (
              <React.Fragment key={`${n.label}-${i}`}>
                {i > 0 ? (
                  <Reveal delay={at(114.9) + i * 6} y={0}>
                    <span style={{ fontFamily: F.mono, fontSize: 38, color: C.gray }}>
                      →
                    </span>
                  </Reveal>
                ) : null}
                <Reveal delay={at(114.9) + i * 8} y={20}>
                  <div
                    style={{
                      width: 250,
                      padding: "34px 0",
                      borderRadius: 16,
                      background: C.panelSoft,
                      border: `1px solid ${n.tone}66`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 16,
                    }}
                  >
                    <Icon name={n.icon} size={46} color={n.tone} />
                    <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
                      {n.label}
                    </span>
                  </div>
                </Reveal>
              </React.Fragment>
            ))}
          </div>

          <Reveal delay={at(116.6)} y={24}>
            <div
              style={{
                marginTop: 60,
                display: "flex",
                alignItems: "center",
                gap: 22,
                opacity: 0.9,
              }}
            >
              <Icon name="users" size={42} color={C.danger} />
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 46,
                  color: C.gray,
                  textDecoration: "line-through",
                  textDecorationColor: `${C.danger}99`,
                }}
              >
                nobody is reading the output
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
