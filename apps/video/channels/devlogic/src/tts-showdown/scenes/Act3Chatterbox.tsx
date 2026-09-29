import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Beat } from "../../shared/Scene";
import { C, EASE } from "../../shared/theme";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { rel, type SceneComponent } from "../timeline";

/** 4:12 — chapter card for Chatterbox. */
export const CbChapter: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <ChapterCard
        index="02"
        title="CHATTERBOX"
        subtitle="Resemble AI"
        accent={C.neon}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 150,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 22,
        }}
      >
        <ChipRow
          items={["DEVELOPER-FIRST", "HIGHLY OPTIMIZED"]}
          delay={at(257.4)}
          stagger={12}
          size={24}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 4:25 — small backbone, big stability. */
export const CbEfficiency: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(278.0)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 48,
          }}
        >
          <Kicker delay={at(265.6)}>Chatterbox Multilingual V3</Kicker>
          <BarCompare
            items={[
              {
                label: "QWEN 3 TTS · FLAGSHIP",
                value: 1.7,
                display: "1.7B",
                accent: C.qwen,
              },
              {
                label: "CHATTERBOX · BACKBONE",
                value: 0.5,
                display: "0.5B",
                accent: C.neon,
              },
            ]}
            delay={at(267.0)}
            stagger={26}
            width={1000}
          />
          <Chip delay={at(273.0)} size={30} solid>
            LESS THAN A THIRD OF THE SIZE
          </Chip>
          <Sub delay={at(275.4)} size={30}>
            Do not let the smaller size fool you.
          </Sub>
        </div>
      </Beat>

      <Beat from={at(278.0)} duration={at(289.0) - at(278.0)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <Title delay={4} size={62}>
            ENGINEERED FOR <Highlight delay={20}>STABILITY</Highlight>
          </Title>
          <div style={{ display: "flex", gap: 36 }}>
            <FeatureCard
              title="No hallucinations"
              sub="The model does not invent audio that was never in the text"
              delay={at(279.8) - at(278.0)}
              width={400}
              height={330}
              icon={<Icon name="check" size={40} />}
            />
            <FeatureCard
              title="No repetition loops"
              sub="Unwanted repeats are actively suppressed"
              delay={at(282.0) - at(278.0)}
              width={400}
              height={330}
              icon={<Icon name="check" size={40} />}
            />
            <FeatureCard
              title="Conversational"
              sub="Among the most stable open speech available today"
              delay={at(284.6) - at(278.0)}
              width={400}
              height={330}
              icon={<Icon name="check" size={40} />}
            />
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 4:49 — the three deployment models. */
export const CbFamily: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const cards = [
    {
      title: "Multilingual V3",
      value: "23+",
      sub: "Languages covered by the main model",
      icon: "globe" as const,
      delay: at(294.0),
      from: at(293.7),
      to: at(299.6),
    },
    {
      title: "Turbo",
      value: "< 200 ms",
      sub: "Ultra-low latency real-time generation",
      icon: "bolt" as const,
      delay: at(300.4),
      from: at(299.7),
      to: at(307.4),
    },
    {
      title: "Nano",
      value: "110M",
      sub: "On-device and CPU inference, 3× faster than real time",
      icon: "cpu" as const,
      delay: at(308.0),
      from: at(307.5),
      to: at(323.08),
    },
  ];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 52,
      }}
    >
      <Kicker delay={at(289.4)}>One family, three deployments</Kicker>

      <div style={{ display: "flex", gap: 40 }}>
        {cards.map((card) => {
          const spotlight = frame >= card.from && frame < card.to;
          return (
            <div
              key={card.title}
              style={{
                display: "flex",
                opacity: spotlight ? 1 : 0.62,
                translate: `0px ${spotlight ? -10 : 0}px`,
              }}
            >
              <FeatureCard
                title={card.title}
                value={card.value}
                sub={card.sub}
                delay={card.delay}
                active={spotlight}
                width={410}
                height={430}
                icon={<Icon name={card.icon} size={46} />}
              />
            </div>
          );
        })}
      </div>

      <Chip delay={at(318.4)} size={28} solid>
        3× FASTER THAN REAL TIME ON AN 8-CORE CPU
      </Chip>
      <div
        style={{
          opacity: interpolate(frame, [at(318.4), at(319.6)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <Waveform
          bars={40}
          width={900}
          height={70}
          color={C.neon}
          seed="nano"
          speed={2.4}
          glowStrength={0.8}
        />
      </div>
    </div>
  );
};

/** 5:23 — the local developer payoff. */
export const CbLocalDream: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 44,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ position: "relative", opacity: 0.45 }}>
          <Icon name="gpu" size={96} color={C.gray} strokeWidth={1.2} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: C.danger,
            }}
          >
            <Icon name="cross" size={96} strokeWidth={1.2} />
          </div>
        </div>
        <div style={{ fontSize: 40, color: C.gray }}>→</div>
        <Icon name="cpu" size={110} color={C.neon} strokeWidth={1.2} />
      </div>
      <Title delay={at(323.6)} size={72}>
        A DREAM FOR LOCAL DEVS
      </Title>
      <Mono delay={at(325.4)} size={24}>
        NO MASSIVE GRAPHICS CARD REQUIRED
      </Mono>
    </div>
  );
};

/** 5:28 — the PerTh neural watermark. */
export const Watermark: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(334.7)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Icon name="shield" size={96} color={C.neon} strokeWidth={1.1} />
          <Title delay={at(329.4)} size={78}>
            RESPONSIBLE BY DESIGN
          </Title>
          <Sub delay={at(331.4)} size={32}>
            Safety is not an afterthought here
          </Sub>
        </div>
      </Beat>

      <Beat from={at(334.7)} duration={at(351.02) - at(334.7)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
            width: 1250,
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Waveform
              bars={52}
              height={170}
              color={C.neon}
              seed="watermarked"
              speed={1.2}
            />
            <div
              style={{
                position: "absolute",
                color: C.neon,
                opacity:
                  0.25 +
                  0.2 *
                    Math.sin(frame / 9) *
                    interpolate(frame, [at(335.6) - at(334.7), at(337.0) - at(334.7)], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
              }}
            >
              <Icon name="fingerprint" size={200} strokeWidth={0.9} />
            </div>
          </div>

          <Chip delay={at(335.8) - at(334.7)} size={30} solid>
            PerTh NEURAL WATERMARK
          </Chip>

          <BulletList
            items={[
              { text: "Imperceptible to the human ear", icon: <Icon name="ear" size={20} /> },
              { text: "No degradation in audio quality", icon: <Icon name="check" size={20} /> },
              { text: "Machine-detectable as AI generated", icon: <Icon name="target" size={20} /> },
            ]}
            delays={[
              at(341.0) - at(334.7),
              at(344.0) - at(334.7),
              at(346.6) - at(334.7),
            ]}
            size={30}
            gap={18}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 5:51 — why that matters commercially. */
export const Deepfake: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 46,
      }}
    >
      <Kicker delay={at(351.4)} accent={C.danger}>
        Voice cloning deepfakes
      </Kicker>
      <Title delay={at(352.4)} size={74}>
        SECURITY <Highlight delay={at(354.4)}>AT MODEL LEVEL</Highlight>
      </Title>
      <div style={{ display: "flex", gap: 36, marginTop: 10 }}>
        <FeatureCard
          title="Enterprise ready"
          sub="Fits procurement and legal review"
          delay={at(356.6)}
          width={380}
          height={280}
          icon={<Icon name="server" size={40} />}
        />
        <FeatureCard
          title="Compliance"
          sub="Provenance you can prove after the fact"
          delay={at(358.6)}
          width={380}
          height={280}
          icon={<Icon name="shield" size={40} />}
        />
        <FeatureCard
          title="Commercial use"
          sub="Safety expectations met by default"
          delay={at(360.6)}
          width={380}
          height={280}
          icon={<Icon name="check" size={40} />}
        />
      </div>
    </div>
  );
};
