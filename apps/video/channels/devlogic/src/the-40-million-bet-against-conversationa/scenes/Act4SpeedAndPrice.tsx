import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CircuitGraph } from "../../shared/CircuitGraph";
import { ControlLoop } from "../../shared/ControlLoop";
import { CostSheet } from "../../shared/CostSheet";
import { Icon } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { TypedOutput } from "../components/Outputs";
import { rel, type SceneComponent } from "../timeline";

/** The channel ask. One beat, then straight back to the argument. */
export const Subscribe: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 54, [0, 27, 54], [0.45, 1, 0.45], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(200.1)} y={26}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "28px 52px",
              borderRadius: 999,
              border: `1px solid ${C.neon}88`,
              fontFamily: F.bold,
              fontSize: 54,
              color: C.neon,
            }}
          >
            <Icon name="sparkle" size={44} color={C.neon} />
            Like
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "28px 58px",
              borderRadius: 999,
              background: `${C.neon}1f`,
              border: `1px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.4 + pulse * 0.7),
              fontFamily: F.bold,
              fontSize: 54,
              color: C.white,
              textShadow: textGlow(C.neon, 1),
            }}
          >
            <Icon name="check" size={44} color={C.neon} />
            Subscribe
          </div>
        </div>
      </Reveal>

      <Reveal delay={at(203.4)} y={20}>
        <Sub size={38} align="center" style={{ marginTop: 52 }}>
          deep dives into AI and software, every week
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The latency claim on a log axis, because the two ends are not comparable. */
export const LatencyScale: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Kicker delay={at(207.1)}>Time to one decision</Kicker>
      <div style={{ height: 40 }} />
      <MagnitudeScale
        delay={at(207.4)}
        from={1}
        to={6}
        unit="milliseconds"
        width={1620}
        height={470}
        items={[
          {
            label: "chat model",
            sub: "simple structured reply",
            value: 3000,
            display: "3 s",
            accent: C.ai,
            at: at(211.4),
          },
          {
            label: "chat model",
            sub: "long or complex output",
            value: 300000,
            display: "5 min",
            accent: C.danger,
            at: at(213.6),
          },
          {
            label: "Jev",
            sub: "any decision it is allowed to make",
            value: 200,
            display: "70–500 ms",
            accent: C.neon,
            at: at(216.6),
          },
        ]}
        gap={{ from: 2, to: 1, label: "up to 1,500×", at: at(218.2) }}
      />
    </AbsoluteFill>
  );
};

/**
 * The DOOM demo is a latency claim disguised as a stunt: a loop that closes ten
 * times a second gives every stage inside it 100 ms, total.
 */
export const DoomLoop: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(220.09)} to={at(239.65)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            padding: 90,
          }}
        >
          <Kicker delay={at(220.3)}>The demo: Doom, played by a model that cannot speak</Kicker>
          <div style={{ height: 54 }} />
          <ControlLoop
            delay={at(220.6)}
            stagger={105}
            returnAt={at(228.1)}
            width={1560}
            height={280}
            active={2}
            stages={[
              { label: "frame", sub: "what is on screen" },
              { label: "state → text", sub: "enemies, health, ammo" },
              { label: "Jev", sub: "one combat decision" },
              { label: "key press", sub: "typed action" },
            ]}
            rateLabel="10 × per second"
            returnLabel="the world it just changed is the next input"
            budget={{
              total: 100,
              spent: 80,
              totalLabel: "100 ms budget",
              spentLabel: "80 ms · sense, decide, act",
              at: at(231.8),
            }}
            runAt={at(228.1)}
            runEvery={44}
          />
          <Reveal delay={at(237.4)} y={20}>
            <div
              style={{
                marginTop: 34,
                fontFamily: F.bold,
                fontSize: 40,
                color: C.white,
              }}
            >
              nothing in that loop writes a word of English
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(239.65)} to={at(244.59)}>
        <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 150,
                lineHeight: 1,
                color: C.neon,
                textShadow: textGlow(C.neon, 1.2),
              }}
            >
              <CountUp to={7} prefix="$" delay={at(239.9)} duration={26} />
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, marginTop: 14 }}>
              one hour of play
            </div>
          </div>

          <Reveal delay={at(241.6)} x={40} y={0}>
            <div style={{ fontFamily: F.mono, fontSize: 32, color: C.gray, lineHeight: 1.9 }}>
              10 decisions / s × 3,600 s
              <br />
              <span style={{ color: C.white }}>= 36,000 decisions</span>
              <br />
              <span style={{ color: C.neon }}>≈ $0.0002 each</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Two bills for the same work. The second one is missing a line. */
export const Economics: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={at(244.59)} to={at(255.09)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CostSheet
            title="typical chat API · what you are billed for"
            delay={at(244.9)}
            width={1240}
            accent={C.ai}
            lines={[
              {
                label: "tokens in",
                unit: "the prompt you send",
                price: "$2.50",
                weight: 0.25,
                accent: C.ai,
                at: at(248.6),
              },
              {
                label: "tokens out",
                unit: "every word it writes back",
                price: "$10.00",
                note: "4× the input rate",
                weight: 1,
                accent: C.danger,
                at: at(252.1),
              },
            ]}
            note="per million tokens"
            noteAt={at(253.4)}
          />
        </div>
      </Phase>

      <Phase from={at(255.09)} to={at(271.89)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <CostSheet
            title="TypeSafe AI · the same bill"
            delay={at(255.3)}
            width={1240}
            accent={C.neon}
            lines={[
              {
                label: "tokens in",
                unit: "per million tokens",
                price: "$0.04",
                note: "$42 per billion",
                accent: C.neon,
                at: at(255.6),
              },
              {
                label: "tokens out",
                unit: "what every other API meters",
                price: "$10.00",
                accent: C.gray,
                at: at(260.4),
                zeroAt: at(266.5),
                zeroPrice: "$0",
              },
            ]}
            note="the answer comes out of the pass you have already paid for"
            noteAt={at(268.6)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Many candidate routes, one scored pass, no invented links. */
export const WikipediaPaths: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
      <Kicker delay={at(272.1)}>Second test: chains of Wikipedia links</Kicker>
      <div style={{ height: 30 }} />
      <CircuitGraph
        delay={at(272.4)}
        stagger={8}
        width={1500}
        height={430}
        nodeRadius={10}
        fan={3}
        pathAt={at(276.0)}
        pulseAt={at(277.4)}
        pulseEvery={48}
        path={[0, 3, 7, 2, 0]}
        pathLabels={["start", null, null, null, "target"]}
        layers={[
          { label: "article", nodes: 1 },
          { label: "hop 1", nodes: 9 },
          { label: "hop 2", nodes: 14 },
          { label: "hop 3", nodes: 9 },
          { label: "article", nodes: 1 },
        ]}
      />
      <div style={{ height: 34 }} />
      <div style={{ display: "flex", gap: 70 }}>
        <Reveal delay={at(276.2)} y={20}>
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 64,
                color: C.neon,
                textShadow: textGlow(C.neon, 1),
              }}
            >
              255
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 25, color: C.gray }}>
              candidate paths, scored together
            </div>
          </div>
        </Reveal>
        <Reveal delay={at(280.3)} y={20}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>0</div>
            <div style={{ fontFamily: F.mono, fontSize: 25, color: C.gray }}>
              links it invented on the way
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The failure that speed cannot fix, drawn as a perfectly valid answer. */
export const HalfTheBattle: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const stamp = interpolate(frame, [at(287.4), at(288.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(283.6)} size={54} align="center">
        Half the battle
      </Title>

      <div style={{ height: 56 }} />

      <div style={{ position: "relative" }}>
        <TypedOutput
          delay={at(285.0)}
          width={760}
          size={33}
          fields={[
            { key: "value", value: '"refund"', accent: C.neon },
            { key: "p", value: "0.99" },
          ]}
          cost="63 ms"
        />
        <div
          style={{
            position: "absolute",
            right: -70,
            top: -34,
            padding: "14px 34px",
            borderRadius: 10,
            border: `3px solid ${C.danger}`,
            color: C.danger,
            fontFamily: F.bold,
            fontSize: 46,
            letterSpacing: 4,
            background: `${C.bg}dd`,
            boxShadow: glow(C.danger, 0.7),
            opacity: stamp,
            rotate: "-7deg",
          }}
        >
          WRONG
        </div>
      </div>

      <Reveal delay={at(288.6)} y={20}>
        <div style={{ marginTop: 52, fontFamily: F.regular, fontSize: 38, color: C.gray }}>
          the schema held. the answer did not.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
