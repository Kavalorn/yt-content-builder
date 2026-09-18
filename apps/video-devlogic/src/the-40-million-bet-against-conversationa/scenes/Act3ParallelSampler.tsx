import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { CodeBlock } from "../../shared/CodeBlock";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { TokenStream } from "../../shared/TokenStream";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { TypedOutput } from "../components/Outputs";
import { rel, type SceneComponent } from "../timeline";

/** The model, and the slot in a pipeline it is shaped for. */
export const MeetJev: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(119.81)} to={at(125.81)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <ModelBadge
            name="Jev"
            sub="TypeSafe AI"
            accent={C.neon}
            delay={at(120.4)}
            orbSize={150}
            nameSize={110}
          />
          <Reveal delay={at(123.8)} x={40} y={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 130,
                  lineHeight: 1,
                  color: "transparent",
                  WebkitTextStroke: `2px ${C.neon}aa`,
                }}
              >
                1
              </span>
              <span style={{ fontFamily: F.regular, fontSize: 38, color: C.gray }}>
                recognise,
                <br />
                never derive
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(125.81)} to={at(130.25)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 110,
          }}
        >
          <Kicker delay={at(126.0)}>Where it goes</Kicker>
          <div style={{ height: 50 }} />
          <FlowChain
            delay={at(126.4)}
            stagger={12}
            nodeWidth={380}
            nodes={[
              { label: "queue message", sub: "unstructured" },
              { label: "Jev", sub: "one decision", accent: C.neon },
              { label: "branch taken", sub: "typed" },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Autoregressive decoding, counted: one forward pass per token, forever. */
export const OneWordAtATime: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const tokens = [
    "decide",
    ":",
    "{",
    '"',
    "action",
    '"',
    ":",
    " ",
    '"',
    "esc",
    "al",
    "ate",
    '"',
    ",",
    '"',
    "conf",
    "idence",
    '"',
    ":",
    " ",
    "0",
    ".",
    "94",
    "}",
  ];
  const emitAt = at(134.9);
  const emitEvery = 7;
  const passes = Math.max(
    0,
    Math.min(tokens.length - 2, Math.floor((frame - emitAt) / emitEvery) + 1),
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 110 }}>
      <Title delay={at(130.5)} size={54} align="center">
        The bottleneck is not the thinking. It is the{" "}
        <Highlight delay={at(132.2)}>printing</Highlight>.
      </Title>

      <div style={{ height: 66 }} />

      <TokenStream
        tokens={tokens}
        prompt={2}
        label="autoregressive decoding"
        emitAt={emitAt}
        emitEvery={emitEvery}
        recompute
        width={1480}
        size={30}
        accent={C.ai}
      />

      <div style={{ height: 60 }} />

      <Reveal delay={at(139.2)} y={22}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Icon name="cpu" size={46} color={C.danger} />
          <span style={{ fontFamily: F.regular, fontSize: 40, color: C.gray }}>
            full passes through the network so far
          </span>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 64,
              color: C.danger,
              textShadow: textGlow(C.danger, 1),
              minWidth: 110,
            }}
          >
            {passes}
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What those passes are actually spent on, and the one that kills the job. */
export const FiftySteps: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(143.67)} to={at(152.55)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CodeBlock
            delay={at(144.0)}
            markAt={at(148.1)}
            width={1180}
            size={30}
            title="one small object, generated character by character"
            lines={[
              { text: "{" },
              { text: '"action": "escalate",', indent: 1, mark: "good" },
              { text: '"confidence": 0.94,', indent: 1 },
              { text: '"reason": "payment failed twice"', indent: 1 },
              { text: "}" },
            ]}
          />
          <Reveal delay={at(148.4)} y={22}>
            <div style={{ display: "flex", gap: 50, marginTop: 48 }}>
              {[
                { n: "48", l: "decode steps" },
                { n: "31", l: "of them punctuation" },
                { n: "1", l: "is the decision" },
              ].map((s) => (
                <div key={s.l} style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontFamily: F.bold,
                      fontSize: 70,
                      color: s.n === "1" ? C.neon : C.white,
                      textShadow: s.n === "1" ? textGlow(C.neon, 1) : "none",
                    }}
                  >
                    {s.n}
                  </div>
                  <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>
                    {s.l}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(152.55)} to={at(157.67)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CodeBlock
            delay={at(152.7)}
            markAt={at(154.2)}
            width={1180}
            size={30}
            accent={C.danger}
            title="token 27 comes out wrong"
            lines={[
              { text: "{" },
              { text: '"action": "escalate"', indent: 1, mark: "bad", note: "no comma" },
              { text: '"confidence": 0.94,', indent: 1 },
              { text: '"reason": "payment failed twice"', indent: 1 },
              { text: "}" },
            ]}
          />
          <Reveal delay={at(154.9)} y={20}>
            <div
              style={{
                marginTop: 44,
                padding: "20px 34px",
                borderRadius: 12,
                border: `1px solid ${C.danger}88`,
                background: `${C.danger}14`,
                fontFamily: F.mono,
                fontSize: 32,
                color: C.danger,
                boxShadow: glow(C.danger, 0.5),
              }}
            >
              JSONDecodeError · the pipeline stops
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The replacement: no loop to run, because the answers already exist. */
export const ParallelSampler: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const strike = interpolate(frame, [at(160.2), at(161.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill>
      <Phase from={at(157.67)} to={at(163.59)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(157.9)}>What gets deleted</Kicker>
          <div style={{ height: 44 }} />
          <div style={{ position: "relative" }}>
            <CodeBlock
              delay={at(158.1)}
              width={880}
              size={32}
              accent={C.danger}
              title="the decode loop"
              lines={[
                { text: "while not done:" },
                { text: "logits = forward(model, context)", indent: 1 },
                { text: "context += sample(logits)", indent: 1 },
              ]}
            />
            <div
              style={{
                position: "absolute",
                left: -20,
                right: -20,
                top: "58%",
                height: 5,
                background: C.danger,
                boxShadow: `0 0 20px ${C.danger}`,
                transformOrigin: "left center",
                scale: `${strike} 1`,
              }}
            />
          </div>
          <Reveal delay={at(161.6)} y={20}>
            <div
              style={{
                marginTop: 46,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
                textShadow: textGlow(C.neon, 0.8),
              }}
            >
              parallel sampler
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(163.59)} to={at(170.57)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(163.8)}>Written by the developer, before the call</Kicker>
          <div style={{ height: 46 }} />
          <CodeBlock
            delay={at(164.1)}
            markAt={at(165.2)}
            width={1240}
            size={34}
            title="the answer space, declared up front"
            lines={[
              { text: "type Decision =", mark: "good" },
              { text: '| "refund"', indent: 1, mark: "good" },
              { text: '| "escalate"', indent: 1, mark: "good" },
              { text: '| "close"', indent: 1, mark: "good" },
              { text: '| "spam"', indent: 1, mark: "good" },
            ]}
          />
          <Reveal delay={at(167.6)} y={20}>
            <Sub size={38} align="center" style={{ marginTop: 44 }}>
              Nothing is being guessed word by word. The words already exist.
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(170.57)} to={at(177.27)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 110,
          }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 26,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.neon,
              marginBottom: 42,
              opacity: interpolate(frame, [at(170.8), at(171.4)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            one forward pass · every option scored
          </div>

          <BarCompare
            delay={at(172.6)}
            stagger={0}
            width={1300}
            barHeight={62}
            max={1}
            items={[
              { label: "escalate", value: 0.94, display: "0.94", accent: C.neon },
              { label: "refund", value: 0.04, display: "0.04", accent: C.gray },
              { label: "close", value: 0.01, display: "0.01", accent: C.gray },
              { label: "spam", value: 0.01, display: "0.01", accent: C.gray },
            ]}
          />

          <Reveal delay={at(175.0)} y={20}>
            <div
              style={{
                marginTop: 44,
                fontFamily: F.regular,
                fontSize: 34,
                color: C.gray,
              }}
            >
              four probabilities, one pass, no text anywhere in the loop
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What is on the wire at the end: a value, not a message. */
export const StrictTypes: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(177.27)} to={at(184.87)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(177.5)}>What a chat model spends its tokens on</Kicker>
          <div style={{ height: 46 }} />
          <div style={{ display: "flex", width: 1360, height: 76, borderRadius: 10, overflow: "hidden", border: `1px solid ${C.panel}` }}>
            {[
              { label: "greeting", share: 8, tone: `${C.gray}33` },
              { label: "restating the question", share: 22, tone: `${C.gray}44` },
              { label: "markdown fence", share: 10, tone: `${C.gray}33` },
              { label: "field names and punctuation", share: 56, tone: `${C.gray}55` },
              { label: "the decision", share: 4, tone: `${C.neon}cc` },
            ].map((seg, i) => (
              <Reveal
                key={seg.label}
                delay={at(178.0) + i * 7}
                duration={10}
                y={0}
                style={{
                  width: `${seg.share}%`,
                  height: "100%",
                  background: seg.tone,
                  borderRight: `1px solid ${C.bg}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: 18,
                    color: seg.share > 20 ? C.white : "transparent",
                    whiteSpace: "nowrap",
                  }}
                >
                  {seg.label}
                </span>
              </Reveal>
            ))}
          </div>
          <Reveal delay={at(181.4)} y={22}>
            <div
              style={{
                marginTop: 40,
                fontFamily: F.bold,
                fontSize: 44,
                color: C.white,
              }}
            >
              4% of the output is the answer
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(184.87)} to={at(192.45)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <CodeBlock
            delay={at(185.1)}
            markAt={at(186.0)}
            width={860}
            size={24}
            title="everything Jev is allowed to return"
            lines={[
              { text: "type Out =", mark: "good" },
              { text: '| { kind: "choice"; value: Decision; p: number }', indent: 1 },
              { text: '| { kind: "bool";   value: boolean;  p: number }', indent: 1 },
            ]}
          />
          <TypedOutput
            delay={at(188.4)}
            width={620}
            size={31}
            fields={[
              { key: "kind", value: '"choice"' },
              { key: "value", value: '"escalate"', accent: C.neon },
              { key: "p", value: "0.94" },
            ]}
            cost="81 ms"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The cliffhanger: one box ticked, the one that matters still empty. */
export const SpeedNeedsTrust: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 40, [0, 20, 40], [0.3, 1, 0.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 90 }}>
        <Reveal delay={at(192.7)} y={24}>
          <div style={{ textAlign: "center" }}>
            <Icon name="bolt" size={80} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 86,
                color: C.white,
                textShadow: textGlow(C.neon, 1),
                marginTop: 18,
              }}
            >
              fast
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 28, color: C.neon, marginTop: 10 }}>
              settled
            </div>
          </div>
        </Reveal>

        <Reveal delay={at(196.2)} y={24}>
          <div style={{ textAlign: "center" }}>
            <Icon name="target" size={80} color={C.danger} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 86,
                color: C.white,
                textShadow: `0 0 ${20 * pulse}px ${C.danger}aa`,
                marginTop: 18,
              }}
            >
              right
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 28, color: C.danger, marginTop: 10 }}>
              unproven
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
