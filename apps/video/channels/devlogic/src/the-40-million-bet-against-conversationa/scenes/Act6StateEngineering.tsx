import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Chip, ChipRow } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { SemanticGate } from "../components/SemanticGate";
import { rel, type SceneComponent } from "../timeline";

/** What a prompt actually is, once you look at one: supervision, in English. */
export const PromptEra: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(384.44)} to={at(389.84)}>
        <div style={{ padding: 130, width: "100%" }}>
          <Kicker delay={at(385.3)}>What this costs the job</Kicker>
          <div style={{ height: 42 }} />
          <Title delay={at(385.6)} size={80} align="left">
            Prompt engineering was a{" "}
            <Highlight delay={at(387.4)}>workaround</Highlight>
          </Title>
          <div style={{ height: 30 }} />
          <Reveal delay={at(388.2)} y={20}>
            <Sub size={38}>for a model that was never built to be called by code</Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(389.84)} to={at(399.2)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CodeBlock
            delay={at(390.1)}
            markAt={at(394.5)}
            width={1400}
            size={29}
            accent={C.ai}
            title="system prompt · shipped to production, by everyone"
            lines={[
              { text: "You are a helpful assistant that classifies support tickets." },
              { text: "You MUST respond with valid JSON. Do NOT use markdown.", mark: "bad" },
              { text: 'Do NOT explain yourself. ALWAYS include a "confidence" key.', mark: "bad" },
              { text: "If you are unsure, still pick one of the allowed values.", mark: "bad" },
              { text: "I will tip you $200 for a correctly formatted answer.", mark: "bad", note: "people ship this" },
            ]}
          />
          <Reveal delay={at(397.0)} y={20}>
            <div
              style={{
                marginTop: 44,
                fontFamily: F.regular,
                fontSize: 36,
                color: C.gray,
              }}
            >
              none of it is instructions to a computer. all of it is persuasion.
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The supervision loop, then the call that does not need one. */
export const StateEngineering: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(399.2)} to={at(404.0)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CodeBlock
            delay={at(399.4)}
            markAt={at(401.0)}
            width={1080}
            size={29}
            accent={C.danger}
            title="the supervision every team ends up writing"
            lines={[
              { text: "for attempt in range(3):" },
              { text: "raw = llm(prompt)", indent: 1 },
              { text: "try: return json.loads(raw)", indent: 1, mark: "bad" },
              { text: 'except: prompt += "\\nRESPOND WITH JSON ONLY"', indent: 1, mark: "bad" },
            ]}
          />
          <Reveal delay={at(402.0)} y={20}>
            <div
              style={{
                marginTop: 42,
                fontFamily: F.bold,
                fontSize: 40,
                color: C.white,
              }}
            >
              an intern you check after every sentence
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(404.0)} to={at(412.12)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(404.2)}>State engineering</Kicker>
          <div style={{ height: 44 }} />
          <CodeBlock
            delay={at(405.0)}
            markAt={at(408.2)}
            width={1300}
            size={29}
            title="the same job, with no English in it"
            lines={[
              { text: "const { value, p } = await jev({" },
              { text: "schema: Decision,", indent: 1, mark: "good" },
              { text: "state: {", indent: 1 },
              { text: "ticketAgeHours: 42,", indent: 2 },
              { text: "refundsThisMonth: 3,", indent: 2 },
              { text: 'plan: "pro",', indent: 2 },
              { text: "sentiment: -0.62,", indent: 2 },
              { text: "},", indent: 1 },
              { text: "});" },
            ]}
          />
          <Reveal delay={at(410.2)} y={20}>
            <div
              style={{
                marginTop: 38,
                fontFamily: F.mono,
                fontSize: 30,
                color: C.gray,
              }}
            >
              you are not writing a request. you are laying out the facts.
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The part, drawn as a part. */
export const LogicGate: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SemanticGate
        delay={at(412.3)}
        width={1520}
        gateLabel="Jev"
        inputs={[
          { label: "ticketAgeHours", value: "42", at: at(412.7) },
          { label: "refundsThisMonth", value: "3", at: at(413.2) },
          { label: "plan", value: '"pro"', at: at(413.7) },
          { label: "sentiment", value: "-0.62", at: at(414.2) },
        ]}
        output={{ label: "Decision × p", value: '"escalate" · 0.94', at: at(415.0) }}
      />
    </AbsoluteFill>
  );
};

/** Both roads are real, and they are not the same road. */
export const TwoDirections: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <BranchFork
        delay={at(418.2)}
        width={1560}
        height={440}
        nodeWidth={440}
        trunk={{ label: "the field", sub: "from here" }}
        branches={[
          {
            label: "scale the reasoning",
            sub: "longer chains, bigger runs, the AGI bet",
            accent: C.ai,
          },
          {
            label: "machine intuition",
            sub: "milliseconds, no text, no audience",
            accent: C.neon,
          },
        ]}
      />
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 60 }}>
        <Reveal delay={at(422.2)} y={20}>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.ai }}>
            capex in the billions · answers in seconds
          </div>
        </Reveal>
        <Reveal delay={at(430.0)} y={20}>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>
            almost nobody is building here
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Where the decisions actually are, and what comes back instead of words. */
export const ProbabilitiesNotText: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [at(439.0), at(440.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const words = ["Based", "on", "the", "customer's", "history", "I", "would", "recommend"];
  const dist = [
    { k: "approve", v: "0.03", tone: C.gray },
    { k: "deny", v: "0.11", tone: C.gray },
    { k: "review", v: "0.86", tone: C.neon },
  ];

  return (
    <AbsoluteFill>
      <Phase from={at(430.18)} to={at(436.54)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(430.4)}>Decisions already in your codebase</Kicker>
          <div style={{ height: 50 }} />
          <ChipRow
            delay={at(430.9)}
            stagger={7}
            size={32}
            style={{ maxWidth: 1400, justifyContent: "center" }}
            items={[
              "is this fraud?",
              "which queue?",
              "retry or fail?",
              "moderate?",
              "cache or compute?",
              "escalate?",
              "duplicate?",
              "which index?",
            ]}
          />
          <Reveal delay={at(434.3)} y={20}>
            <div
              style={{
                marginTop: 56,
                fontFamily: F.bold,
                fontSize: 44,
                color: C.white,
              }}
            >
              none of them has a reader
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(436.54)} to={at(445.46)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              justifyContent: "center",
              maxWidth: 1200,
              opacity: 1 - swap,
            }}
          >
            {words.map((w, i) => (
              <Reveal key={w} delay={at(436.8) + i * 4} y={12}>
                <span
                  style={{
                    fontFamily: F.regular,
                    fontSize: 42,
                    color: C.gray,
                    padding: "10px 18px",
                    borderRadius: 8,
                    background: `${C.panel}77`,
                  }}
                >
                  {w}
                </span>
              </Reveal>
            ))}
          </div>

          <div
            style={{
              marginTop: 60,
              display: "flex",
              gap: 44,
              opacity: swap,
            }}
          >
            {dist.map((d) => (
              <div key={d.k} style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 96,
                    color: d.tone,
                    textShadow: d.tone === C.neon ? textGlow(C.neon, 1.1) : "none",
                  }}
                >
                  {d.v}
                </div>
                <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>
                  {d.k}
                </div>
              </div>
            ))}
          </div>

          <Reveal delay={at(442.2)} y={20}>
            <div
              style={{
                marginTop: 56,
                fontFamily: F.regular,
                fontSize: 34,
                color: C.gray,
              }}
            >
              three numbers your code can branch on, and nothing to parse
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The call site changes, the request changes, and the viewer gets the bill. */
export const TheQuestion: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(445.46)} to={at(456.14)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <CodeBlock
            delay={at(445.8)}
            width={1180}
            size={30}
            accent={C.ai}
            title="a human substitute"
            lines={[
              { text: 'const raw = await ask(model, "Please answer with ...");', mark: "bad" },
              { text: "const parsed = tryParse(raw) ?? retry();", mark: "bad" },
            ]}
          />
          <CodeBlock
            delay={at(449.4)}
            markAt={at(450.4)}
            width={1180}
            size={30}
            title="a logic gate"
            lines={[
              { text: "if ((await jev(state)).value === \"spam\") drop(msg);", mark: "good" },
            ]}
          />
          <Reveal delay={at(452.9)} y={20}>
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>
              one line, one branch, no prose anywhere in it
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(456.14)} to={at(463.98)}>
        <div style={{ width: "100%", padding: 110 }}>
          <Kicker delay={at(456.4)}>The same request, the same axis</Kicker>
          <div style={{ height: 46 }} />
          <ScheduleLanes
            delay={at(456.8)}
            stagger={8}
            span={3300}
            width={1660}
            laneHeight={64}
            labelWidth={330}
            lanes={[
              { label: "auth", sub: "12 ms", spans: [{ from: 0, to: 14 }], accent: C.teal },
              { label: "postgres", sub: "28 ms", spans: [{ from: 14, to: 42 }], accent: C.teal },
              {
                label: "Jev",
                sub: "80 ms",
                accent: C.neon,
                spans: [{ from: 42, to: 122, at: at(458.4) }],
              },
              {
                label: "parse + write",
                sub: "60 ms",
                spans: [{ from: 122, to: 182, at: at(459.0) }],
                accent: C.teal,
              },
            ]}
            ticks={["0", "1 s", "2 s", "3 s"]}
          />
          <Reveal delay={at(460.4)} y={20}>
            <div
              style={{
                marginTop: 50,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
              }}
            >
              3,200 ms of English, deleted
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(463.98)} to={at(467.08)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", gap: 26 }}>
            {["refund", "escalate", "close"].map((o, i) => (
              <Chip key={o} delay={at(464.1) + i * 5} size={44} solid={o === "escalate"}>
                {o}
              </Chip>
            ))}
          </div>
          <Reveal delay={at(465.0)} y={20}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 58,
                color: C.white,
                textShadow: textGlow(C.neon, 0.9),
              }}
            >
              that was the whole answer
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
