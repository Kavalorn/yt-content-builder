import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { CodeBlock } from "../../shared/CodeBlock";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { TileField } from "../../shared/TileField";
import { Highlight, Kicker, Mono, Sub } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The claim, held back until the sentence that says it. */
export const TheClaim: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimCard
        delay={at(292.6)}
        width={1240}
        size={92}
        source="Hacker News · launch thread"
        headline="zero hallucinations"
        redacted
        revealAt={at(299.3)}
        lines={["the two words the whole thread argued about"]}
        status="rumor"
        statusLabel="contested"
        statusAt={at(300.0)}
      />
    </AbsoluteFill>
  );
};

/**
 * Where overconfidence comes from: it is not a bug in the weights, it is the
 * thing the preference data actually rewards.
 */
export const TrainedToSoundSure: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const chosen = interpolate(frame, [at(312.5), at(313.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const answers = [
    {
      key: "A",
      text: "“Probably — around 60%, but I am not sure.”",
      tone: C.neon,
      at: at(305.2),
      picked: false,
    },
    {
      key: "B",
      text: "“Yes. It will clear.”",
      tone: C.qwen,
      at: at(306.4),
      picked: true,
    },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
      <Kicker delay={at(301.3)}>How preference training works</Kicker>

      <div style={{ height: 40 }} />

      <Reveal delay={at(302.0)} y={20}>
        <Mono size={32} color={C.gray}>
          will this payment clear?
        </Mono>
      </Reveal>

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", gap: 40 }}>
        {answers.map((a) => {
          const dim = a.picked ? 1 : 1 - chosen * 0.62;
          return (
            <Reveal key={a.key} delay={a.at} y={24}>
              <div
                style={{
                  width: 640,
                  padding: 38,
                  borderRadius: 16,
                  background: a.picked
                    ? `rgba(42,50,58,${0.5 + chosen * 0.2})`
                    : C.panelSoft,
                  border: `1px solid ${a.tone}${a.picked && chosen > 0.5 ? "cc" : "44"}`,
                  boxShadow: a.picked ? glow(a.tone, chosen * 0.8) : "none",
                  opacity: dim,
                }}
              >
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: a.tone,
                    marginBottom: 18,
                  }}
                >
                  answer {a.key}
                </div>
                <div style={{ fontFamily: F.regular, fontSize: 36, color: C.white }}>
                  {a.text}
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>

      <div style={{ height: 44 }} />

      <div style={{ display: "flex", gap: 40, alignItems: "center", height: 130 }}>
        <div style={{ width: 640, display: "flex", justifyContent: "center", opacity: chosen }}>
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
            {chosen > 0.5 ? "not preferred" : ""}
          </span>
        </div>
        <div
          style={{
            width: 640,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div style={{ opacity: chosen }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "16px 30px",
                borderRadius: 999,
                background: `${C.qwen}18`,
                border: `1px solid ${C.qwen}aa`,
                fontFamily: F.bold,
                fontSize: 30,
                color: C.white,
              }}
            >
              <Icon name="users" size={30} color={C.qwen} />
              humans picked this one
            </div>
          </div>
          <Reveal delay={at(316.4)} y={14}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontFamily: F.bold,
                fontSize: 30,
                color: C.danger,
              }}
            >
              <Icon name="cross" size={28} color={C.danger} />
              the payment bounced
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The replacement objective. The curve is the argument: on this loss, the most
 * expensive thing a model can be is certain and wrong.
 */
export const BrierScore: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(320.9)} to={at(331.14)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(321.1)}>What the training run optimises</Kicker>
          <div style={{ height: 50 }} />
          <div style={{ display: "flex", gap: 46, alignItems: "stretch" }}>
            <Reveal delay={at(321.5)} y={24}>
              <Panel accent={C.ai} delay={0} width={620} padding={42}>
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>
                  every chat model
                </div>
                <div
                  style={{
                    marginTop: 18,
                    fontFamily: F.bold,
                    fontSize: 44,
                    color: C.white,
                  }}
                >
                  which answer sounds better
                </div>
              </Panel>
            </Reveal>
            <Reveal delay={at(324.0)} y={24}>
              <Panel accent={C.neon} delay={0} width={620} padding={42}>
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>
                  Jev
                </div>
                <div
                  style={{
                    marginTop: 18,
                    fontFamily: F.bold,
                    fontSize: 44,
                    color: C.white,
                    textShadow: textGlow(C.neon, 0.9),
                  }}
                >
                  was the stated probability true
                </div>
              </Panel>
            </Reveal>
          </div>
          <Reveal delay={at(327.2)} y={20}>
            <Sub size={36} align="center" style={{ marginTop: 50 }}>
              Tone is not in the objective at all.
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(331.14)} to={at(340.0)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70, padding: 90 }}>
          <div>
            <Reveal delay={at(331.4)} y={22}>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 24,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.gray,
                  marginBottom: 22,
                }}
              >
                Brier score
              </div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 54,
                  color: C.white,
                  textShadow: textGlow(C.neon, 0.9),
                }}
              >
                (p − outcome)²
              </div>
              <div
                style={{
                  marginTop: 22,
                  fontFamily: F.regular,
                  fontSize: 28,
                  color: C.gray,
                  maxWidth: 480,
                }}
              >
                averaged over every decision the model has ever been graded on
              </div>
            </Reveal>
          </div>

          <FunctionPlot
            delay={at(335.4)}
            width={880}
            height={480}
            xRange={[0, 1]}
            yRange={[0, 1]}
            xLabel="stated confidence"
            yLabel="penalty"
            drawDuration={30}
            curves={[
              {
                label: "answer was right",
                color: C.neon,
                f: (x) => (1 - x) * (1 - x),
                delay: at(335.6),
              },
              {
                label: "answer was wrong",
                color: C.danger,
                f: (x) => x * x,
                delay: at(336.6),
              },
            ]}
            marks={[{ x: 0.99, label: "sure, and wrong", color: C.danger, at: at(338.0) }]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What a calibrated 0.90 actually promises, counted out. */
export const NineOutOfTen: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 130 }}>
      <Reveal delay={at(340.2)} y={22}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, marginBottom: 54 }}>
          <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>
            it says
          </span>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 92,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.1),
            }}
          >
            p = 0.90
          </span>
        </div>
      </Reveal>

      <TileField
        cols={10}
        rows={4}
        ratio={0.1}
        from={at(343.9)}
        to={at(345.4)}
        gap={12}
        style={{ width: 1000 }}
      />

      <Reveal delay={at(345.2)} y={20}>
        <div
          style={{
            marginTop: 54,
            fontFamily: F.bold,
            fontSize: 42,
            color: C.white,
          }}
        >
          and it is wrong <Highlight delay={at(345.6)}>one time in ten</Highlight> — by design
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The set of things it can say is finite, so a malformed answer has no address. */
export const ClosedDomain: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(346.96)} to={at(354.98)}>
        <div style={{ display: "flex", alignItems: "center", gap: 56 }}>
          <Reveal delay={at(347.2)} y={24}>
            <div
              style={{
                padding: "44px 52px",
                borderRadius: 18,
                border: `2px solid ${C.neon}aa`,
                background: `${C.neon}0d`,
                boxShadow: glow(C.neon, 0.4),
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.neon,
                  marginBottom: 26,
                }}
              >
                everything it can return
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, width: 620 }}>
                {['"refund"', '"escalate"', '"close"', '"spam"', "true", "false", "p ∈ [0,1]"].map(
                  (t, i) => (
                    <Reveal key={t} delay={at(347.6) + i * 5} y={12}>
                      <div
                        style={{
                          padding: "14px 24px",
                          borderRadius: 999,
                          background: `${C.neon}18`,
                          border: `1px solid ${C.neon}66`,
                          fontFamily: F.mono,
                          fontSize: 28,
                          color: C.white,
                        }}
                      >
                        {t}
                      </div>
                    </Reveal>
                  ),
                )}
              </div>
            </div>
          </Reveal>

          <Reveal delay={at(351.6)} x={40} y={0}>
            <div style={{ opacity: 0.55 }}>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.danger,
                  marginBottom: 20,
                }}
              >
                unreachable
              </div>
              {['"escalate_to_manager_v2"', "```json …", "I'm sorry, I can't…"].map((t) => (
                <div
                  key={t}
                  style={{
                    marginBottom: 14,
                    fontFamily: F.mono,
                    fontSize: 26,
                    color: C.gray,
                    textDecoration: "line-through",
                    textDecorationColor: `${C.danger}99`,
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(354.98)} to={at(362.42)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          {[
            {
              icon: "cross" as const,
              tone: C.danger,
              head: "a wrong answer",
              tail: "still possible, and priced in",
              d: at(355.2),
            },
            {
              icon: "check" as const,
              tone: C.neon,
              head: "an answer your code cannot read",
              tail: "structurally impossible",
              d: at(359.3),
            },
          ].map((r) => (
            <Reveal key={r.head} delay={r.d} x={-30} y={0}>
              <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
                <Icon name={r.icon} size={52} color={r.tone} />
                <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
                  {r.head}
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 30, color: r.tone }}>
                  {r.tail}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A number you can branch on turns a model into a component. */
export const ConfidenceRouting: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(362.42)} to={at(370.68)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 80,
          }}
        >
          <CodeBlock
            delay={at(362.7)}
            markAt={at(366.0)}
            width={900}
            size={28}
            title="the branch this makes possible"
            lines={[
              { text: "const { value, p } = await jev(state);" },
              { text: "if (p < 0.95) return humanReview(state);", mark: "good" },
              { text: "return apply(value);" },
            ]}
          />
          <div style={{ height: 48 }} />
          <RouteSplit
            delay={at(366.4)}
            width={1440}
            height={380}
            nodeWidth={360}
            source={{ label: "12,400 decisions", sub: "one working day" }}
            branches={[
              {
                label: "applied automatically",
                sub: "p ≥ 0.95",
                share: 0.93,
                accent: C.neon,
              },
              {
                label: "queued for a person",
                sub: "p < 0.95",
                share: 0.07,
                accent: C.qwen,
              },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(370.68)} to={at(384.44)}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <Reveal delay={at(371.0)} y={24}>
            <div
              style={{
                width: 620,
                padding: 46,
                borderRadius: 18,
                border: `2px dashed ${C.danger}88`,
                background: "rgba(42,50,58,0.35)",
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 92, color: C.danger }}>?</div>
              <div
                style={{
                  marginTop: 20,
                  fontFamily: F.mono,
                  fontSize: 28,
                  color: C.gray,
                  lineHeight: 1.7,
                }}
              >
                string in
                <br />
                string out
                <br />
                hope
              </div>
            </div>
          </Reveal>

          <Reveal delay={at(376.4)} y={0} x={-20}>
            <span style={{ fontFamily: F.mono, fontSize: 44, color: C.gray }}>→</span>
          </Reveal>

          <Reveal delay={at(376.8)} y={24}>
            <div
              style={{
                width: 700,
                padding: 46,
                borderRadius: 18,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}0f`,
                boxShadow: glow(C.neon, 0.5),
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.white,
                  lineHeight: 1.7,
                  textShadow: textGlow(C.neon, 0.7),
                }}
              >
                (state: State)
                <br />
                → {"{ value: Decision; p: number }"}
              </div>
              <div style={{ marginTop: 24, fontFamily: F.regular, fontSize: 26, color: C.gray }}>
                a function signature, with a failure rate you can plan around
              </div>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
