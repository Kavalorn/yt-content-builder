import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { RoundVerdict } from "../../shared/RoundVerdict";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { C, EASE, F } from "../../shared/theme";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { rel, type SceneComponent } from "../timeline";

/** 6:04 — what zero-shot voice cloning actually is. */
export const CloneChapter: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(372.3)}>
        <ChapterCard
          index="03"
          title="VOICE CLONING"
          subtitle="Both are capable — for different reasons"
        />
      </Beat>

      <Beat from={at(372.3)} duration={at(385.72) - at(372.3)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 50,
          }}
        >
          <Kicker delay={4}>Zero-shot generation</Kicker>
          <FlowChain
            nodes={[
              { label: "SHORT CLIP", sub: "a few seconds" },
              { label: "MODEL", sub: "no fine-tuning" },
              { label: "ANY TEXT", sub: "in that exact voice" },
            ]}
            delay={at(374.4) - at(372.3)}
            stagger={16}
            nodeWidth={330}
          />
          <ChipRow
            items={["NO TRAINING", "NO HOURS OF DATA", "INSTANT"]}
            delay={at(380.6) - at(372.3)}
            stagger={14}
            size={26}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 6:25 — Qwen only needs three seconds. */
export const QwenClone: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
          width: 620,
        }}
      >
        <Kicker delay={at(386.2)} accent={C.qwen}>
          Qwen 3 TTS
        </Kicker>
        <StatCard
          value="3 s"
          label="Reference audio"
          accent={C.qwen}
          delay={at(390.6)}
          size={150}
        />
        <div style={{ width: "100%", position: "relative" }}>
          <Waveform
            bars={26}
            height={110}
            color={C.qwen}
            seed="ref-clip"
            speed={1.1}
            amplitude={interpolate(frame, [at(390.6), at(392.4)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            })}
          />
          <div
            style={{
              marginTop: 16,
              height: 2,
              background: `${C.qwen}66`,
              width: `${interpolate(frame, [at(391.0), at(393.0)], [0, 100], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              })}%`,
            }}
          />
          <div
            style={{
              marginTop: 12,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            THAT IS ALL IT TAKES
          </div>
        </div>
      </div>

      <BulletList
        items={[
          "Remarkable speaker similarity",
          "Captures subtle timbre and resonance",
          "Reads the acoustic environment",
          "Even picks up breathiness",
        ]}
        delays={[at(396.4), at(399.6), at(405.6), at(409.4)]}
        accent={C.qwen}
        size={34}
        gap={26}
        style={{ width: 720 }}
      />
    </div>
  );
};

/** 6:52 — the catch: it clones the noise too. */
export const CloneNoise: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const noise = interpolate(frame, [at(416.8), at(418.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 44,
        width: 1200,
      }}
    >
      <Title delay={at(413.2)} size={70}>
        CLEAN INPUT <Highlight delay={at(414.6)} accent={C.danger}>REQUIRED</Highlight>
      </Title>

      <div style={{ position: "relative", width: "100%" }}>
        <Waveform
          bars={46}
          height={150}
          color={C.qwen}
          seed="noisy"
          speed={1.3}
        />
        <AbsoluteFill style={{ opacity: noise * 0.75 }}>
          <Waveform
            bars={92}
            height={150}
            color={C.danger}
            seed="hiss"
            speed={4}
            amplitude={0.3}
            gap={2}
            glowStrength={0.3}
          />
        </AbsoluteFill>
      </div>

      <ChipRow
        items={["BACKGROUND NOISE IN", "BACKGROUND NOISE OUT"]}
        delay={at(418.0)}
        stagger={20}
        accent={C.danger}
        size={26}
      />
    </div>
  );
};

/** 7:03 — Chatterbox wants five seconds, and travels across languages. */
export const CbClone: SceneComponent = ({ start }) => {
  const at = rel(start);

  const LANGS = [
    "JAPANESE",
    "GERMAN",
    "SPANISH",
    "FRENCH",
    "CHINESE",
    "ITALIAN",
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(434.8)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Kicker delay={at(423.4)}>Chatterbox</Kicker>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 60 }}>
            <StatCard
              value="5 s"
              label="Reference audio"
              delay={at(424.0)}
              size={150}
            />
            <Chip delay={at(427.2)} accent={C.gray} size={24}>
              +2 SECONDS VS QWEN
            </Chip>
          </div>
          <Sub delay={at(429.6)} size={34} color={C.white}>
            Traded for stability across every supported language
          </Sub>
        </div>
      </Beat>

      <Beat from={at(434.8)} duration={at(447.94) - at(434.8)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <div
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}
            >
              <VoiceOrb accent={C.neon} size={200} delay={4}>
                EN
              </VoiceOrb>
              <Mono delay={10} size={20}>
                ONE 5s CLIP
              </Mono>
            </div>

            <div style={{ fontSize: 46, color: C.neon, opacity: 0.7 }}>→</div>

            <div style={{ width: 720 }}>
              <ChipRow
                items={LANGS}
                delay={at(437.0) - at(434.8)}
                stagger={8}
                size={30}
                justify="flex-start"
              />
            </div>
          </div>

          <Chip delay={at(443.0) - at(434.8)} size={30} solid>
            SAME SPEAKER IDENTITY · 23 LANGUAGES
          </Chip>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 7:27 — language packs and the round verdict. */
export const ClonePacks: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 48,
      }}
    >
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <FeatureCard
          title="Single Language Packs"
          sub="Specialised fine-tunes for priority languages"
          delay={at(448.4)}
          width={480}
          height={300}
          icon={<Icon name="layers" size={44} />}
        />
        <FeatureCard
          title="Tight quality control"
          sub="Regional dialect precision where it matters most"
          delay={at(452.0)}
          width={480}
          height={300}
          icon={<Icon name="target" size={44} />}
        />
      </div>

      <div
        style={{
          height: 1,
          width: 900,
          background: `linear-gradient(90deg, transparent, ${C.neon}55, transparent)`,
        }}
      />

      <RoundVerdict
        label="CROSS-LINGUAL CLONING"
        winner="chatterbox"
        delay={at(458.6)}
      />
    </div>
  );
};
