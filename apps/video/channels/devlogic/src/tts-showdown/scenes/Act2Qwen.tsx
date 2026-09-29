import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { C, EASE, F } from "../../shared/theme";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { rel, type SceneComponent } from "../timeline";

/** 1:57 — chapter card for Qwen 3 TTS. */
export const QwenChapter: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <ChapterCard
        index="01"
        title="QWEN 3 TTS"
        subtitle="Alibaba Cloud"
        accent={C.qwen}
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
        <Mono delay={at(120.4)} size={22} color={C.gray}>
          NOT A SINGLE MODEL — A WHOLE SERIES
        </Mono>
        <ChipRow
          items={["VOICE DESIGN", "CUSTOM VOICE", "BASE CLONING", "MULTI-SPEAKER"]}
          delay={at(122.6)}
          stagger={9}
          accent={C.qwen}
          size={22}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 2:09 — end-to-end architecture. */
export const QwenArch: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 54,
      }}
    >
      <Kicker delay={at(129.4)} accent={C.qwen}>
        Architecture
      </Kicker>

      <FlowChain
        nodes={[
          { label: "TEXT" },
          { label: "QWEN 3 TTS", sub: "end-to-end" },
          { label: "AUDIO" },
        ]}
        delay={at(130.0)}
        stagger={11}
        accent={C.qwen}
        nodeWidth={280}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 70, marginTop: 10 }}>
        <StatCard
          value="12.5 Hz"
          label="Speech tokenizer"
          accent={C.qwen}
          delay={at(134.6)}
          size={76}
        />
        <Chip delay={at(135.6)} accent={C.qwen} size={24}>
          DISCRETE · MULTI-CHANNEL
        </Chip>
      </div>

      <Sub delay={at(139.0)} size={34} color={C.white}>
        Sounds technical? Here is what it actually means.
      </Sub>
    </div>
  );
};

/** 2:23 — the lossy traditional pipeline. */
export const Pipeline: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 60,
      }}
    >
      <Kicker delay={at(144.0)} accent={C.gray}>
        Traditional text-to-speech
      </Kicker>

      <FlowChain
        nodes={[{ label: "TEXT" }, { label: "PHONEMES" }, { label: "SOUND" }]}
        delay={at(147.9)}
        stagger={14}
        accent={C.gray}
        lossy
        nodeWidth={280}
      />

      <ChipRow
        items={["LOST INFORMATION", "STRANGE PRONUNCIATION", "ROBOTIC CADENCE"]}
        delay={at(153.2)}
        stagger={26}
        accent={C.danger}
        size={26}
        style={{ marginTop: 20 }}
      />
    </div>
  );
};

/** 2:39 — Qwen bypasses the chain. */
export const QwenDirect: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [at(160.0), at(161.4)], [0, 100], {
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
        gap: 60,
      }}
    >
      <div style={{ position: "relative", opacity: 0.42 }}>
        <FlowChain
          nodes={[{ label: "TEXT" }, { label: "PHONEMES" }, { label: "SOUND" }]}
          delay={0}
          stagger={0}
          accent={C.gray}
          compact
          nodeWidth={230}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 0,
            height: 4,
            width: `${strike}%`,
            background: C.danger,
            boxShadow: `0 0 20px ${C.danger}`,
          }}
        />
      </div>

      <div
        style={{
          fontFamily: F.regular,
          fontSize: 22,
          letterSpacing: 6,
          color: C.qwen,
          opacity: interpolate(frame, [at(162.6), at(163.6)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        QWEN 3 TTS
      </div>

      <FlowChain
        nodes={[
          { label: "TEXT" },
          { label: "AUDIO TOKENS", sub: "direct · unified" },
        ]}
        delay={at(163.2)}
        stagger={16}
        accent={C.qwen}
        nodeWidth={340}
      />

      <ChipRow
        items={["NATURAL FLOW", "HUMAN RHYTHM PRESERVED"]}
        delay={at(167.6)}
        stagger={22}
        accent={C.qwen}
        size={26}
      />
    </div>
  );
};

/** 2:52 — model sizes, and the Voice Design tease. */
export const QwenSizes: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 56,
      }}
    >
      <Kicker delay={at(172.8)} accent={C.qwen}>
        The family
      </Kicker>

      <div style={{ display: "flex", gap: 50 }}>
        <FeatureCard
          title="Flagship"
          value="1.7B"
          sub="Parameters · richest acoustic depth"
          accent={C.qwen}
          delay={at(175.4)}
          width={440}
          align="center"
          icon={<Icon name="layers" size={44} />}
        />
        <FeatureCard
          title="Lightweight"
          value="0.6B"
          sub="Parameters · leaner deployment"
          accent={C.qwenDeep}
          delay={at(179.4)}
          width={440}
          align="center"
          icon={<Icon name="layers" size={44} />}
        />
      </div>

      <Chip delay={at(183.4)} accent={C.qwen} size={30} solid>
        NEXT · VOICE DESIGN
      </Chip>
    </div>
  );
};

/** 3:07 — Voice Design: type a description, get a voice. */
export const VoiceDesign: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(196.1)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 34,
          }}
        >
          <Icon name="sparkle" size={82} color={C.qwen} strokeWidth={1.2} />
          <Title delay={at(188.2)} size={98} accent={C.qwen} name="VoiceDesign">
            VOICE DESIGN
          </Title>
          <Sub delay={at(190.4)} size={38} color={C.white}>
            Describe a voice in words — get that voice.
          </Sub>
          <Chip delay={at(193.2)} accent={C.qwen} size={24}>
            1.7B PARAMETER MODEL
          </Chip>
        </div>
      </Beat>

      <Beat from={at(196.1)} duration={at(207.9) - at(196.1)}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 60,
          }}
        >
          <Terminal
            title="voice_design.prompt"
            lines={[
              "Young female voice, warm and",
              "friendly, speaking with enthusiasm",
            ]}
            delay={4}
            typeAt={20}
            cps={17}
            accent={C.qwen}
            width={760}
            fontSize={28}
            promptSymbol="›"
          />

          <div
            style={{
              fontSize: 54,
              color: C.qwen,
              opacity: 0.8,
            }}
          >
            →
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
            }}
          >
            <VoiceOrb accent={C.qwen} size={210} delay={at(203.8) - at(196.1)} />
            <Waveform
              bars={22}
              width={300}
              height={70}
              color={C.qwen}
              seed="designed"
              speed={1.4}
            />
            <Mono delay={at(205.2) - at(196.1)} size={20} color={C.qwen}>
              SYNTHESIZED FROM TEXT
            </Mono>
          </div>
        </div>
      </Beat>

      <Beat from={at(207.9)} duration={at(215.07) - at(207.9)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Title delay={4} size={70}>
            <Highlight delay={16} accent={C.qwen}>
              NO REFERENCE AUDIO
            </Highlight>{" "}
            NEEDED
          </Title>
          <ChipRow
            items={["UNIQUE CHARACTER VOICES", "OUT OF THIN AIR"]}
            delay={at(211.0) - at(207.9)}
            stagger={16}
            accent={C.qwen}
            size={26}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 3:35 — the rest of the Qwen toolkit. */
export const QwenFeatures: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(225.6)}>
        <div style={{ display: "flex", gap: 40 }}>
          <FeatureCard
            title="Voice Design"
            sub="Generate a brand-new voice from a text description"
            accent={C.qwen}
            delay={at(215.6)}
            width={400}
            height={400}
            icon={<Icon name="sparkle" size={44} />}
          />
          <FeatureCard
            title="Custom Voice"
            sub="Style control through user instructions"
            accent={C.qwen}
            delay={at(217.6)}
            width={400}
            height={400}
            icon={<Icon name="sliders" size={44} />}
          />
          <FeatureCard
            title="Base"
            value="3 s"
            sub="Rapid voice cloning from a short sample"
            accent={C.qwen}
            delay={at(221.6)}
            width={400}
            height={400}
            icon={<Icon name="fingerprint" size={44} />}
          />
        </div>
      </Beat>

      <Beat from={at(225.6)} duration={at(232.7) - at(225.6)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Icon name="globe" size={76} color={C.qwen} strokeWidth={1.2} />
          <StatCard
            value="10+"
            label="Languages out of the box"
            accent={C.qwen}
            delay={6}
            size={96}
          />
          <ChipRow
            items={[
              "English",
              "Chinese",
              "Japanese",
              "French",
              "German",
              "Russian",
              "Spanish",
            ]}
            delay={at(227.6) - at(225.6)}
            stagger={7}
            accent={C.qwenDeep}
            size={24}
            style={{ maxWidth: 1100 }}
          />
        </div>
      </Beat>

      <Beat from={at(232.7)} duration={at(243.07) - at(232.7)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 34,
            width: 1150,
          }}
        >
          <Kicker delay={4} accent={C.qwen}>
            Multi-speaker mode
          </Kicker>
          {[
            { who: "SPEAKER 0", text: "So how does the multi-speaker mode work?", side: "left" },
            { who: "SPEAKER 1", text: "One prompt. Both voices. One pass.", side: "right" },
          ].map((line, i) => (
            <Panel
              key={line.who}
              delay={at(234.6 + i * 2.6) - at(232.7)}
              accent={i === 0 ? C.qwen : C.qwenDeep}
              active
              width={780}
              padding={30}
              style={{
                alignSelf: line.side === "left" ? "flex-start" : "flex-end",
                gap: 10,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 19,
                  letterSpacing: 3,
                  color: i === 0 ? C.qwen : C.gray,
                }}
              >
                {line.who}
              </div>
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>
                {line.text}
              </div>
            </Panel>
          ))}
          <Chip delay={at(239.4) - at(232.7)} accent={C.qwen} size={26} solid>
            SINGLE GENERATION PASS
          </Chip>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 4:03 — podcasts and dialogue without manual stitching. */
export const MultiSpeaker: SceneComponent = ({ start }) => {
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
      <Icon name="users" size={76} color={C.qwen} strokeWidth={1.2} />
      <Title delay={at(243.6)} size={72}>
        PODCASTS & DIALOGUE SCENES
      </Title>
      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <Chip delay={at(246.4)} accent={C.danger} size={26}>
          ✕ STITCHING CLIPS BY HAND
        </Chip>
        <div style={{ fontSize: 34, color: C.gray }}>→</div>
        <Chip delay={at(248.0)} accent={C.qwen} size={26} solid>
          ✓ ONE GENERATION
        </Chip>
      </div>
    </div>
  );
};
