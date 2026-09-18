import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { RoundVerdict } from "../../shared/RoundVerdict";
import { Beat } from "../../shared/Scene";
import { Slider } from "../../shared/Slider";
import { Terminal } from "../../shared/Terminal";
import { C, EASE, F } from "../../shared/theme";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { rel, type SceneComponent } from "../timeline";

/** 7:45 — where the real magic happens. */
export const EmotionChapter: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(470.8)}>
        <ChapterCard
          index="04"
          title="EMOTION & PACING"
          subtitle="Where the real magic happens"
        />
      </Beat>

      <Beat from={at(470.8)} duration={at(484.04) - at(470.8)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
            width: 1300,
          }}
        >
          <div style={{ display: "flex", width: "100%", gap: 70 }}>
            <div style={{ flex: 1 }}>
              <Waveform
                bars={30}
                height={130}
                robotic
                color={C.gray}
                amplitude={0.4}
                glowStrength={0.2}
              />
              <Mono delay={at(472.4) - at(470.8)} size={21} style={{ textAlign: "center", marginTop: 20 }}>
                AUTOMATED SERVICE BOT
              </Mono>
            </div>
            <div style={{ flex: 1 }}>
              <Waveform
                bars={30}
                height={130}
                color={C.neon}
                seed="dramatic"
                speed={1.8}
              />
              <Mono
                delay={at(474.4) - at(470.8)}
                size={21}
                color={C.neon}
                style={{ textAlign: "center", marginTop: 20 }}
              >
                DRAMATIC DELIVERY
              </Mono>
            </div>
          </div>

          <Sub delay={at(476.0) - at(470.8)} size={34} color={C.white}>
            Perfectly human is not enough — it has to <em>perform</em>.
          </Sub>

          <Chip delay={at(481.2) - at(470.8)} size={30} solid>
            CHATTERBOX SHINES HERE
          </Chip>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 8:04 — exaggeration and CFG weight. */
export const CbControls: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const exaggeration = interpolate(frame, [at(495.6), at(501.0)], [0.25, 1.4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const cfg = interpolate(frame, [at(504.6), at(509.0)], [0.75, 0.25], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
      <Kicker delay={at(484.4)}>Programmatic emotion control</Kicker>
      <Title delay={at(485.0)} size={62}>
        RARE IN <Highlight delay={at(487.0)}>OPEN SOURCE</Highlight>
      </Title>

      <div style={{ display: "flex", gap: 80, alignItems: "center", marginTop: 10 }}>
        <Panel delay={at(490.2)} active width={720} style={{ gap: 46, padding: 46 }}>
          <Slider
            label="exaggeration"
            fromValue={0.25}
            toValue={1.4}
            min={0}
            max={2}
            delay={at(490.6)}
            moveAt={at(495.6)}
            moveDuration={at(501.0) - at(495.6)}
            fromLabel="flat / monotone"
            toLabel="highly dramatic"
            width={620}
          />
          <Slider
            label="cfg_weight"
            fromValue={0.75}
            toValue={0.25}
            min={0}
            max={1}
            delay={at(492.2)}
            moveAt={at(504.6)}
            moveDuration={at(509.0) - at(504.6)}
            fromLabel="fast pacing"
            toLabel="deliberate, thoughtful"
            width={620}
          />
        </Panel>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Waveform
            bars={22}
            width={420}
            height={230}
            color={C.neon}
            seed="emotion"
            amplitude={0.35 + exaggeration * 0.45}
            speed={0.6 + cfg * 1.8}
          />
          <Mono delay={at(491.0)} size={21}>
            LIVE OUTPUT
          </Mono>
        </div>
      </div>
    </div>
  );
};

/** 8:31 — paralinguistic tags. */
export const ParaTags: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(526.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
          <Kicker delay={at(511.4)}>Chatterbox Turbo</Kicker>
          <Title delay={at(512.0)} size={64}>
            NATIVE PARALINGUISTIC TAGS
          </Title>

          <Terminal
            title="script.txt"
            lines={["Honestly? [laugh] I did not expect that. [breath] Let us look again."]}
            delay={at(514.6)}
            typeAt={at(515.4)}
            cps={22}
            width={1180}
            fontSize={30}
            promptSymbol="›"
          />

          <ChipRow
            items={["[laugh]", "[sigh]", "[breath]"]}
            delay={at(519.4)}
            stagger={22}
            size={30}
          />
        </div>
      </Beat>

      <Beat from={at(526.8)} duration={at(533.74) - at(526.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Title delay={4} size={62}>
            GRANULAR CONTROL
          </Title>
          <div style={{ display: "flex", gap: 40 }}>
            <FeatureCard
              title="Game developers"
              sub="Reactive character lines, generated on demand"
              delay={at(528.6) - at(526.8)}
              width={440}
              height={250}
              icon={<Icon name="target" size={40} />}
            />
            <FeatureCard
              title="App creators"
              sub="Emotion as a parameter, not a re-record"
              delay={at(530.4) - at(526.8)}
              width={440}
              height={250}
              icon={<Icon name="sliders" size={40} />}
            />
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 8:53 — Qwen's instruction-driven expressiveness. */
export const QwenExpression: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
      <Kicker delay={at(534.2)} accent={C.qwen}>
        Qwen does it differently
      </Kicker>

      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <div style={{ opacity: 0.55 }}>
          <Panel delay={at(537.4)} accent={C.gray} width={420} style={{ gap: 18 }}>
            <Icon name="sliders" size={44} color={C.gray} />
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.gray }}>
              Slider values
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray }}>
              Not the Qwen way
            </div>
          </Panel>
        </div>

        <div style={{ fontSize: 40, color: C.qwen }}>→</div>

        <Panel delay={at(539.0)} accent={C.qwen} active width={720} style={{ gap: 20 }}>
          <Mono delay={at(539.4)} size={20} color={C.qwen}>
            STYLE INSTRUCTION
          </Mono>
          <div style={{ fontFamily: F.regular, fontSize: 36, color: C.white, lineHeight: 1.3 }}>
            “Read this like a late-night radio host — slow, warm, close to the mic.”
          </div>
        </Panel>
      </div>

      <ChipRow
        items={["INSTRUCTION CONTROL", "MASSIVE TRAINING SET", "DISCRETE TOKENIZER"]}
        delay={at(546.2)}
        stagger={30}
        accent={C.qwen}
        size={26}
        style={{ marginTop: 10 }}
      />

      <Sub delay={at(552.0)} size={32} color={C.white}>
        Cadence and emotional undertone baked into the generation
      </Sub>
    </div>
  );
};

/** 9:18 — emotion straight from the prompt, and the round verdict. */
export const QwenEmotionPrompt: SceneComponent = ({ start }) => {
  const at = rel(start);

  const moods = [
    { label: "ANXIOUS", speed: 2.6, amp: 0.55, delay: at(560.4) },
    { label: "EXCITED", speed: 3.4, amp: 1.0, delay: at(562.0) },
    { label: "WHISPERING", speed: 0.9, amp: 0.28, delay: at(563.6) },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 48 }}>
      <Kicker delay={at(558.8)} accent={C.qwen}>
        Emotion baked into the prompt
      </Kicker>

      <div style={{ display: "flex", gap: 40 }}>
        {moods.map((mood) => (
          <Panel
            key={mood.label}
            delay={mood.delay}
            accent={C.qwen}
            active
            width={400}
            padding={34}
            style={{ gap: 22, alignItems: "center" }}
          >
            <Waveform
              bars={18}
              height={110}
              width={320}
              color={C.qwen}
              seed={mood.label}
              speed={mood.speed}
              amplitude={mood.amp}
            />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 30,
                letterSpacing: 3,
                color: C.white,
              }}
            >
              {mood.label}
            </div>
          </Panel>
        ))}
      </div>

      <Sub delay={at(566.4)} size={32}>
        Less dial-in precision — more organic theatre, straight out of the box
      </Sub>

      <RoundVerdict label="DIAL-IN PRECISION" winner="chatterbox" delay={at(570.6)} />
      <RoundVerdict label="ORGANIC EXPRESSION" winner="qwen" delay={at(574.4)} />
    </div>
  );
};
