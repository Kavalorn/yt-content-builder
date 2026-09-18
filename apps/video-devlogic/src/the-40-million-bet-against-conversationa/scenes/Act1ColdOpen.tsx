import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { ProseOutput, TypedOutput } from "../components/Outputs";
import { rel, type SceneComponent } from "../timeline";

/**
 * Cold open. One figure, then the assumption the figure is betting against —
 * stated as a sentence the industry would actually agree with, so the strike
 * through it has something to land on.
 */
export const FortyMillion: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const strike = interpolate(frame, [at(6.9), at(7.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={at(0.3)}>The bet</Kicker>

      <div style={{ height: 34 }} />

      <Reveal delay={at(0.68)} y={30} duration={14}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 188,
            lineHeight: 1,
            color: C.white,
            textShadow: textGlow(C.neon, 1.4),
            letterSpacing: -2,
          }}
        >
          <CountUp to={40000000} delay={at(0.7)} duration={64} prefix="$" group />
        </div>
      </Reveal>

      <div style={{ height: 26 }} />

      <Reveal delay={at(2.9)} y={20}>
        <Sub size={44} color={C.gray}>
          one seed round, aimed at the part of AI everybody agrees on
        </Sub>
      </Reveal>

      <div style={{ height: 66 }} />

      <Reveal delay={at(5.24)} y={22}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 18,
          }}
        >
          the assumption it is betting against
        </div>
        <div style={{ position: "relative", display: "inline-block" }}>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: strike > 0.5 ? C.gray : C.white,
            }}
          >
            a better model is a better talker
          </span>
          {/* Painted only once it has length: a zero-width box still draws its
              glow, which left a red dot sitting on the line for two seconds. */}
          {strike > 0 ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: "52%",
                right: 0,
                height: 4,
                background: C.danger,
                boxShadow: `0 0 16px ${C.danger}`,
                transformOrigin: "left center",
                scale: `${strike} 1`,
              }}
            />
          ) : null}
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The bottleneck, as a request waterfall — the one chart every backend
 * engineer already knows how to read. The model's bar is not big because it is
 * important; it is big because that is where the request sits and waits.
 */
export const Bottleneck: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Kicker delay={at(9.1)}>One backend request</Kicker>
      <div style={{ height: 46 }} />

      <ScheduleLanes
        delay={at(9.4)}
        stagger={10}
        span={3300}
        width={1660}
        laneHeight={64}
        labelWidth={330}
        lanes={[
          {
            label: "auth",
            sub: "12 ms",
            spans: [{ from: 0, to: 14 }],
            accent: C.teal,
          },
          {
            label: "postgres",
            sub: "28 ms",
            spans: [{ from: 14, to: 42 }],
            accent: C.teal,
          },
          {
            label: "LLM call",
            sub: "3,200 ms",
            accent: C.danger,
            spans: [
              {
                from: 42,
                to: 3240,
                label: "composing a sentence nobody will read",
                at: at(11.2),
              },
            ],
          },
          {
            label: "parse + write",
            sub: "60 ms",
            spans: [{ from: 3240, to: 3300, at: at(12.4) }],
            accent: C.teal,
          },
        ]}
        ticks={["0", "1 s", "2 s", "3 s"]}
      />

      <div style={{ height: 54 }} />

      <Reveal delay={at(13.3)} y={20}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="clock" size={40} color={C.danger} />
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
            97% of the request is <Highlight delay={at(13.9)}>English</Highlight>
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The same ticket, answered twice. The rhyme the rest of the film reuses. */
export const RefusesToWrite: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Reveal delay={at(15.8)} y={16}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 27,
            color: C.gray,
            marginBottom: 40,
            textAlign: "center",
          }}
        >
          ticket #4821 → refund | escalate | close
        </div>
      </Reveal>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 54 }}>
        <ProseOutput
          delay={at(16.1)}
          width={700}
          lines={4}
          lineEvery={8}
          preamble="Sure! Based on the customer's message, I'd suggest…"
          cost="412 tokens"
        />
        <TypedOutput
          delay={at(18.4)}
          width={700}
          fields={[
            { key: "action", value: '"escalate"', accent: C.neon },
            { key: "confidence", value: "0.94" },
          ]}
          cost="0 tokens written"
        />
      </div>
    </AbsoluteFill>
  );
};

/** What the model will not emit, and the title card the act hands over to. */
export const NoExplanation: SceneComponent = ({ start }) => {
  const at = rel(start);

  const never = ["prose", "explanations", "chain of thought", "markdown"];
  const only = ["enum", "boolean", "probability"];

  return (
    <AbsoluteFill>
      <Phase from={at(20.7)} to={at(23.68)}>
        <div style={{ display: "flex", gap: 130, alignItems: "flex-start" }}>
          <div>
            {never.map((n, i) => (
              <Reveal
                key={n}
                delay={at(20.9) + i * 5}
                duration={9}
                x={-26}
                y={0}
                style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24 }}
              >
                <Icon name="cross" size={38} color={C.danger} />
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 52,
                    color: C.gray,
                    textDecoration: "line-through",
                    textDecorationColor: `${C.danger}88`,
                  }}
                >
                  {n}
                </span>
              </Reveal>
            ))}
          </div>
          <div>
            {only.map((o, i) => (
              <Reveal
                key={o}
                delay={at(22.1) + i * 6}
                duration={9}
                x={26}
                y={0}
                style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24 }}
              >
                <Icon name="check" size={38} color={C.neon} />
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 52,
                    color: C.white,
                    textShadow: textGlow(C.neon, 0.8),
                  }}
                >
                  {o}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={at(23.68)} to={at(28.43)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <Kicker delay={at(23.8)} accent={C.neon}>
            TypeSafe AI
          </Kicker>
          <div style={{ height: 40 }} />
          <Title delay={at(24.1)} size={92} align="center">
            The $40M bet against
            <br />
            <Highlight delay={at(25.4)}>conversational AI</Highlight>
          </Title>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
