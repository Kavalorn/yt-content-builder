import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import {
  CONTEXT_SHORT,
  FLAGSHIP_PARAMS,
  LICENSE,
  MODEL,
  PARAMS,
} from "../numbers";

const DIR = "yt-video-qwen-3.8";

/**
 * Act 1 · The model everyone missed.
 *
 * The whole act is one colour argument, stated before a single word explains
 * it: the flagship is `C.qwen` amber — someone else's machine — and the model
 * you can actually hold is `C.neon`. Scenes 1–3 are amber and only amber, so
 * the neon ignition in `TheRealModel` is the first time the viewer sees the
 * channel's own colour in this film. Everything after it inherits that reading
 * for free.
 */

/**
 * Cold open. The voice says "let's be honest" over a hype machine running at
 * full blast — the counter is already climbing at frame 0, before the first
 * word lands. The mismatch is the joke, and it is the reason this scene does
 * not open on a title card: an honest-sounding sentence over an unbearable
 * number is a stronger hook than either one alone.
 *
 * The bars at the bottom are deliberately unlabelled. They depict "the
 * benchmark charts look impressive", which is a statement about how coverage
 * feels, not a dataset — putting names or a scale on them would be inventing
 * data the narration never gives (see FACT-CHECK.md).
 */
export const HypeMachine: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
      }}
    >
      <div style={{ position: "absolute", top: 128 }}>
        <Kicker delay={R(1.7)} accent={C.qwen}>
          Alibaba · the Qwen 3.8 family
        </Kicker>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 56,
          translate: `0px -40px`,
        }}
      >
        <Logo name="qwen" dir={DIR} size={140} delay={R(2.0)} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 300,
            lineHeight: 0.9,
            color: C.qwen,
            textShadow: textGlow(C.qwen, 2),
            opacity: interpolate(frame, [0, 10], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {/* Climbs for the whole sentence and lands exactly on the words "2.4
              trillion". A counter that finishes early then sits still for five
              seconds is a static frame wearing an animation's clothes. */}
          <CountUp to={2.4} decimals={1} delay={0} duration={R(7.5)} />T
        </div>
      </div>

      <div style={{ translate: "0px -24px" }}>
        <Mono
          delay={R(3.2)}
          size={30}
          color={C.white}
          style={{ letterSpacing: 12 }}
        >
          PARAMETERS · MAX
        </Mono>
      </div>

      {/* The headline wall arrives on sentence 3, not before. */}
      <div
        style={{
          position: "absolute",
          bottom: 122,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
        }}
      >
        <ChipRow
          items={["NEW FLAGSHIP", "BENCHMARK KING", "STATE OF THE ART"]}
          accent={C.qwen}
          delay={R(9.9)}
          stagger={7}
          size={26}
        />
        {/* The empty troughs must not sit on screen before the bars fill them —
            at frame 0 they read as a loading state, not as a chart. */}
        <div
          style={{
            display: "flex",
            gap: 18,
            alignItems: "flex-end",
            opacity: interpolate(frame, [R(10.3), R(10.7)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const d = R(10.6) + i * 5;
            return (
              <div
                key={i}
                style={{
                  width: 116,
                  height: 74,
                  borderRadius: 8,
                  background: `${C.panel}88`,
                  border: `1px solid ${C.qwen}33`,
                  display: "flex",
                  alignItems: "flex-end",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: `${interpolate(frame, [d, d + 18], [0, 100], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    })}%`,
                    background: `linear-gradient(0deg, ${C.qwen}55, ${C.qwen})`,
                    boxShadow: `0 0 22px ${C.qwen}66`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The proportion is the whole argument, so the scene is nothing but the
 * proportion: one card against a wall of them. No number is attached to the
 * wall — the narration never says how many GPUs a 2.4T model takes, and
 * guessing one would be exactly the fabrication FACT-CHECK.md forbids. Forty
 * tiles read as "a lot" without claiming to be a count.
 */
export const NobodyHosts: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 54,
      }}
    >
      <Kicker delay={R(0.4)} accent={C.gray}>
        Who is actually self-hosting this
      </Kicker>

      <div
        style={{ display: "flex", alignItems: "center", gap: 90 }}
      >
        {/* your box */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
          }}
        >
          <Reveal delay={R(1.0)} y={18}>
            <div
              style={{
                width: 168,
                height: 168,
                borderRadius: 20,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}12`,
                boxShadow: glow(C.neon),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: C.neon,
              }}
            >
              <Icon name="gpu" size={92} color={C.neon} />
            </div>
          </Reveal>
          <Mono delay={R(1.3)} size={24} color={C.neon} style={{ letterSpacing: 5 }}>
            YOUR BOX
          </Mono>
        </div>

        <div
          style={{
            fontFamily: F.bold,
            fontSize: 90,
            color: C.gray,
            opacity: interpolate(frame, [R(2.0), R(2.5)], [0, 0.5], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          vs
        </div>

        {/* the cluster */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(10, 62px)",
              gap: 10,
            }}
          >
            {Array.from({ length: 40 }).map((_, i) => {
              const d = R(2.6) + i * 1.1;
              return (
                <div
                  key={i}
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: 9,
                    border: `1px solid ${C.qwen}55`,
                    background: `${C.qwen}14`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: interpolate(frame, [d, d + 10], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    }),
                  }}
                >
                  <Icon name="gpu" size={34} color={C.qwen} />
                </div>
              );
            })}
          </div>
          <Mono
            delay={R(6.2)}
            size={24}
            color={C.qwen}
            style={{ letterSpacing: 5 }}
          >
            {FLAGSHIP_PARAMS} MAX · CLUSTER SCALE
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Three cards drain to grey on their own clause. They go grey rather than red
 * on purpose: nothing here is broken, it simply is not happening. `C.danger` is
 * spent in three places in this film and all three are physical failures — see
 * the note on the palette in CLAUDE.md.
 */
export const NotYouNotMe: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  const rows: { label: string; at: number }[] = [
    { label: "You", at: R(0.6) },
    { label: "Me", at: R(2.0) },
    { label: "Enterprise IT budgets", at: R(3.2) },
  ];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 60,
      }}
    >
      <div style={{ display: "flex", gap: 34 }}>
        {rows.map((row) => {
          const drained = interpolate(
            frame,
            [row.at + 12, row.at + 24],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            },
          );
          return (
            <Panel
              key={row.label}
              delay={row.at}
              accent={C.qwen}
              width={420}
              padding={44}
              style={{
                alignItems: "center",
                gap: 22,
                filter: `saturate(${1 - drained * 0.95}) brightness(${1 - drained * 0.35})`,
              }}
            >
              <Icon name="users" size={64} color={C.qwen} />
              <div
                style={{
                  position: "relative",
                  fontFamily: F.bold,
                  fontSize: 38,
                  color: C.white,
                  textAlign: "center",
                  lineHeight: 1.15,
                }}
              >
                {row.label}
                <span
                  style={{
                    position: "absolute",
                    left: -10,
                    right: -10,
                    top: "52%",
                    height: 3,
                    background: C.gray,
                    scale: `${interpolate(
                      frame,
                      [row.at + 14, row.at + 26],
                      [0, 1],
                      {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                        easing: EASE,
                      },
                    )} 1`,
                    transformOrigin: "left center",
                  }}
                />
              </div>
              <Mono size={20} color={C.gray} delay={row.at + 16}>
                not self-hosting {FLAGSHIP_PARAMS}
              </Mono>
            </Panel>
          );
        })}
      </div>

      {/* the reason, on the last clause */}
      <Reveal delay={R(5.5)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "20px 40px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}55`,
            background: `${C.qwen}12`,
          }}
        >
          <Icon name="layers" size={40} color={C.qwen} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              color: C.qwen,
              letterSpacing: 1,
            }}
          >
            Cluster-scale orchestration
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The pivot, and the first neon in the film.
 *
 * The flagship does not slide away or shrink — it dims in place over four
 * frames while the real subject ignites underneath it. A scale ramp on a
 * 300px display figure is precisely the slow-moving element rule 5 bans, and a
 * hard swap is also the truer read: the 2.4T model has not gone anywhere, it
 * has just stopped being the thing you can use.
 */
export const TheRealModel: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const REVEAL = R(6.0);

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      {/* the flagship, still there, no longer the point */}
      <div
        style={{
          position: "absolute",
          fontFamily: F.bold,
          fontSize: 460,
          lineHeight: 1,
          color: "transparent",
          WebkitTextStroke: `2px ${C.qwen}`,
          opacity: interpolate(
            frame,
            [0, 12, REVEAL, REVEAL + 4],
            [0, 0.45, 0.45, 0.1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
        }}
      >
        {FLAGSHIP_PARAMS}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
          zIndex: 1,
          opacity: interpolate(frame, [REVEAL, REVEAL + 5], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <Logo name="qwen" dir={DIR} size={112} delay={REVEAL} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 132,
            color: C.neon,
            textShadow: textGlow(C.neon, 2.2),
            letterSpacing: -1,
          }}
        >
          {MODEL}
        </div>
        <div
          style={{
            height: 3,
            width: interpolate(frame, [REVEAL + 3, REVEAL + 20], [0, 700], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
            boxShadow: `0 0 20px ${C.neon}`,
          }}
        />
        <Mono
          delay={REVEAL + 10}
          size={28}
          color={C.gray}
          style={{ letterSpacing: 8 }}
        >
          THE ONE YOU CAN ACTUALLY RUN
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Not a screenshot of the model page — nothing was opened, so nothing may be
 * shown (MANIFEST.md). A logo, a weights row and a licence stamp read as a
 * diagram, which is what this is.
 */
export const WeightsDropped: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 46,
      }}
    >
      <Panel delay={R(0.3)} accent={C.neon} active width={1420} padding={56}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Logo name="huggingface" dir={DIR} size={82} delay={R(0.5)} />
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
                lineHeight: 1.1,
              }}
            >
              Weights are public
            </div>
            <Mono size={24} color={C.gray} delay={R(0.9)}>
              {MODEL} · {PARAMS} · open weights
            </Mono>
          </div>
          <Reveal delay={R(2.6)} x={20} y={0}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "16px 30px",
                borderRadius: 12,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}14`,
                color: C.neon,
                fontFamily: F.mono,
                fontSize: 24,
                letterSpacing: 3,
              }}
            >
              <Icon name="download" size={30} color={C.neon} />
              PULL
            </div>
          </Reveal>
        </div>
      </Panel>

      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Reveal delay={R(4.6)} y={20}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "22px 44px",
              borderRadius: 16,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}10`,
              boxShadow: glow(C.neon, 1.2),
            }}
          >
            <Logo name="apache" dir={DIR} size={54} delay={R(4.7)} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 52,
                color: C.neon,
                textShadow: textGlow(C.neon),
              }}
            >
              {LICENSE}
            </div>
            <Icon name="unlock" size={40} color={C.neon} />
          </div>
        </Reveal>
      </div>

      {/* the tease that sets up the next scene */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          opacity: interpolate(frame, [R(7.3), R(8.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <Icon name="sparkle" size={34} color={C.qwen} />
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 32,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: C.qwen,
          }}
        >
          and one surprise
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The third card names the benchmark but withholds its score. The number lands
 * 90 seconds later in `SweBench`, where it is the payoff of an act rather than
 * the third item in a list.
 */
export const ThreeSurprises: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 48,
      }}
    >
      <Kicker delay={R(0.2)} accent={C.neon}>
        Out of the box
      </Kicker>
      <div style={{ display: "flex", gap: 34, alignItems: "stretch" }}>
        <FeatureCard
          icon={<Icon name="layers" size={52} />}
          title="Vision encoder"
          value="BUILT IN"
          sub="Fully integrated, not a separate model"
          accent={C.neon}
          delay={R(0.8)}
          width={440}
        />
        <FeatureCard
          icon={<Icon name="target" size={52} />}
          title="Native context"
          value={CONTEXT_SHORT}
          sub="Tokens, with no extension tricks"
          accent={C.neon}
          delay={R(3.9)}
          width={440}
        />
        <FeatureCard
          icon={<Icon name="cpu" size={52} />}
          title="Coding benchmarks"
          value="SWE-bench Pro"
          sub="Published, and making API models sweat"
          accent={C.neon}
          delay={R(7.6)}
          width={440}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The roadmap. `FlowChain` nodes ignite on their own clause. */
export const WhatWeCover: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 70,
      }}
    >
      <Title delay={R(0.3)} size={62}>
        What this video actually covers
      </Title>
      <FlowChain
        nodes={[
          { label: "Confirmed specs", sub: "what shipped" },
          { label: "The VRAM math", sub: "what hardware you need" },
          { label: "Day-one playbook", sub: "how to run it" },
        ]}
        accent={C.neon}
        delay={R(2.3)}
        stagger={R(4.4) - R(2.3)}
        nodeWidth={400}
      />
    </AbsoluteFill>
  );
};

/**
 * The subscribe ask is in the recorded narration, so it gets a real scene
 * rather than a corner badge. Split into two beats: the three topics the voice
 * lists, then the ask itself.
 */
export const Subscribe: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 54, [0, 27, 54], [0.6, 1, 0.6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={R(6.9)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
          }}
        >
          <Kicker delay={R(0.4)} accent={C.neon}>
            On this channel
          </Kicker>
          <div style={{ display: "flex", gap: 30 }}>
            {[
              { icon: "globe" as const, label: "Open-weight AI", at: R(2.9) },
              { icon: "server" as const, label: "Local deployments", at: R(4.1) },
              { icon: "gpu" as const, label: "Hardware requirements", at: R(5.2) },
            ].map((item) => (
              <Panel
                key={item.label}
                delay={item.at}
                accent={C.neon}
                width={400}
                padding={40}
                style={{ alignItems: "center", gap: 20 }}
              >
                <Icon name={item.icon} size={62} color={C.neon} />
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 34,
                    color: C.white,
                    textAlign: "center",
                    lineHeight: 1.15,
                  }}
                >
                  {item.label}
                </div>
              </Panel>
            ))}
          </div>
        </div>
      </Beat>

      <Beat from={R(6.9)} duration={off(16.36) - R(6.9)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Reveal delay={4} y={24}>
            <Img
              src={staticFile("brand/ChannelLogo.png")}
              style={{
                width: 150,
                height: 150,
                objectFit: "contain",
                filter: `drop-shadow(0 0 30px ${C.neon}66)`,
              }}
            />
          </Reveal>
          <Reveal delay={14} y={20}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "26px 62px",
                borderRadius: 16,
                background: C.neon,
                color: C.bg,
                fontFamily: F.bold,
                fontSize: 54,
                letterSpacing: 3,
                boxShadow: `0 0 ${34 * pulse}px ${C.neon}bb`,
              }}
            >
              SUBSCRIBE
            </div>
          </Reveal>
          <Reveal delay={24} y={18}>
            <Sub size={30}>So you don&apos;t miss the next deep dive</Sub>
          </Reveal>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};
