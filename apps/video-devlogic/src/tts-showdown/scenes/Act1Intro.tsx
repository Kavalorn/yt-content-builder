import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Chip, ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { rel, type SceneComponent } from "../timeline";

const OSS_MODELS = [
  "XTTS-v2",
  "Bark",
  "Kokoro",
  "F5-TTS",
  "Fish Speech",
  "StyleTTS 2",
  "Piper",
  "MeloTTS",
  "Parler-TTS",
  "OpenVoice",
  "Orpheus",
  "Sesame CSM",
];

/** Chips bursting outward from the centre — "the landscape exploded". */
const Burst: React.FC<{ items: string[]; at: number }> = ({ items, at }) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      {items.map((item, i) => {
        const angle = (i / items.length) * Math.PI * 2 + 0.35;
        const radius = 400 + random(`r-${item}`) * 240;
        const x = Math.cos(angle) * radius * 1.55;
        const y = Math.sin(angle) * radius * 0.82;
        const d = at + i * 2;
        const p = interpolate(frame, [d, d + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

        return (
          <div
            key={item}
            style={{
              position: "absolute",
              translate: `${x * p}px ${y * p}px`,
              opacity: p * 0.9,
              scale: interpolate(p, [0, 1], [0.4, 1], {
                output: "perceptual-scale",
              }),
            }}
          >
            <Chip accent={i % 3 === 0 ? C.neon : C.teal} size={21}>
              {item}
            </Chip>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 0:00 — the AI voice space has exploded. */
export const Hook: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const burst = at(3.9);
  const boom = interpolate(frame, [burst, burst + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Burst items={OSS_MODELS} at={burst + 4} />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
          zIndex: 1,
        }}
      >
        <Kicker delay={at(0.9)}>The AI voice space</Kicker>

        <div style={{ position: "relative", width: 980, height: 190 }}>
          <AbsoluteFill style={{ opacity: 1 - boom }}>
            <Waveform
              bars={54}
              height={190}
              robotic
              color={C.gray}
              amplitude={0.42}
              glowStrength={0.2}
            />
          </AbsoluteFill>
          <AbsoluteFill style={{ opacity: boom }}>
            <Waveform
              bars={54}
              height={190}
              color={C.neon}
              amplitude={0.5 + boom * 0.55}
              speed={1.5}
              seed="hook"
            />
          </AbsoluteFill>
        </div>

        <Title delay={at(2.0)} size={112} name="HookTitle">
          TEXT-TO-SPEECH
        </Title>
        <Title
          delay={burst}
          size={86}
          accent={C.neon}
          name="HookPunch"
          style={{ letterSpacing: 12 }}
        >
          EXPLODED
        </Title>
      </div>
    </AbsoluteFill>
  );
};

/** 0:07 — closed-source APIs held a near-monopoly. */
export const Monopoly: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const growth = interpolate(frame, [at(12.6), at(15.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 90,
      }}
    >
      <Panel
        delay={at(7.9)}
        width={520}
        accent={C.gray}
        style={{ alignItems: "center", gap: 24, paddingTop: 52, paddingBottom: 52 }}
      >
        <Icon name="lock" size={92} color={C.gray} strokeWidth={1.2} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 42,
            color: C.white,
            textAlign: "center",
          }}
        >
          CLOSED SOURCE
        </div>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.gray,
          }}
        >
          API ACCESS ONLY
        </div>
        <ChipRow
          items={["$ PER CHARACTER", "CLOUD ONLY"]}
          delay={at(9.6)}
          accent={C.gray}
          size={20}
          style={{ marginTop: 10 }}
        />
      </Panel>

      <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 40 }}>
        <Kicker delay={at(9.0)} accent={C.gray}>
          High quality voices
        </Kicker>
        <BulletList
          items={[
            { text: "Expressive", icon: <Icon name="sliders" size={20} /> },
            { text: "Human-sounding", icon: <Icon name="ear" size={20} /> },
            { text: "Locked behind a paywall", icon: <Icon name="dollar" size={20} /> },
          ]}
          delays={[at(11.0), at(11.9), at(13.2)]}
          accent={C.gray}
          size={34}
        />

        <div style={{ marginTop: 14 }}>
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 21,
              letterSpacing: 4,
              color: C.gray,
              marginBottom: 14,
            }}
          >
            MARKET GRIP
          </div>
          <div
            style={{
              height: 44,
              borderRadius: 10,
              background: `${C.panel}88`,
              overflow: "hidden",
              border: `1px solid ${C.gray}22`,
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${growth * 94}%`,
                background: `linear-gradient(90deg, ${C.gray}33, ${C.gray}bb)`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/** 0:17 — the open-source community caught up. */
export const OpenSource: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [at(19.3), at(21.6)], [6, 100], {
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
        gap: 40,
        width: 1180,
      }}
    >
      <Icon
        name="unlock"
        size={96}
        color={C.neon}
        strokeWidth={1.2}
        style={{
          filter: `drop-shadow(0 0 24px ${C.neon}88)`,
          opacity: interpolate(frame, [at(18.0), at(18.8)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <Title delay={at(18.2)} size={92}>
        OPEN SOURCE <Highlight delay={at(19.6)}>CAUGHT UP</Highlight>
      </Title>

      <div
        style={{
          width: "100%",
          height: 46,
          borderRadius: 12,
          background: `${C.panel}88`,
          overflow: "hidden",
          border: `1px solid ${C.neon}33`,
          marginTop: 22,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${fill}%`,
            background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
            boxShadow: `0 0 40px ${C.neon}66`,
          }}
        />
      </div>

      <ChipRow
        items={["RUN LOCALLY", "YOUR OWN HARDWARE", "FREE"]}
        delay={at(22.2)}
        stagger={7}
        size={28}
      />
    </div>
  );
};

/** 0:26 — the two heavyweights enter the ring. */
export const Versus: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const side = (
    label: string,
    name: string,
    sub: string,
    accent: string,
    delay: number,
    glyph: string,
  ) => (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 30,
      }}
    >
      <Chip delay={delay} accent={accent} size={22}>
        {label}
      </Chip>
      <ModelBadge
        name={name}
        sub={sub}
        accent={accent}
        delay={delay + 6}
        orbSize={210}
        glyph={glyph}
        nameSize={52}
      />
      <Waveform
        bars={26}
        height={70}
        width={340}
        color={accent}
        seed={name}
        speed={1.2}
        amplitude={interpolate(frame, [delay + 10, delay + 30], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        })}
      />
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        gap: 40,
        position: "relative",
      }}
    >
      {side("RED CORNER", "Qwen 3 TTS", "Alibaba Cloud", C.qwen, at(26.6), "Q")}

      <div
        style={{
          fontFamily: F.bold,
          fontSize: 80,
          color: C.white,
          textShadow: textGlow(C.neon, 2),
          opacity: interpolate(frame, [at(32.6), at(33.6)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          scale: interpolate(frame, [at(32.6), at(34.0)], [0.5, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
            output: "perceptual-scale",
          }),
        }}
      >
        VS
      </div>

      {side(
        "BLUE CORNER",
        "Chatterbox",
        "Resemble AI",
        C.chatterbox,
        at(33.8),
        "C",
      )}
    </div>
  );
};

/** 0:40 — what the deep dive covers. */
export const Agenda: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 44, width: 1300 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <Kicker delay={at(41.0)}>Deep dive comparison</Kicker>
        <Title delay={at(41.6)} size={74} align="left" name="AgendaTitle">
          WHAT WE COVER
        </Title>
      </div>

      <BulletList
        items={[
          { text: "Architecture", icon: <Icon name="layers" size={22} /> },
          { text: "Voice cloning", icon: <Icon name="fingerprint" size={22} /> },
          { text: "Emotion & expressiveness", icon: <Icon name="sliders" size={22} /> },
          { text: "Performance & hardware", icon: <Icon name="cpu" size={22} /> },
          { text: "Which one you should choose", icon: <Icon name="target" size={22} /> },
        ]}
        delays={[at(49.6), at(52.2), at(54.0), at(56.2), at(58.4)]}
        size={38}
        gap={26}
      />

      <ChipRow
        items={["CONVERSATIONAL AGENTS", "VIDEO GAMES", "AUDIOBOOKS"]}
        delay={at(60.8)}
        stagger={26}
        justify="flex-start"
        size={24}
        accent={C.teal}
        style={{ marginTop: 8 }}
      />
    </div>
  );
};

/** 1:05 — the robotic era is over. */
export const RoboticOver: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(69.1)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
            width: 1100,
          }}
        >
          <div style={{ position: "relative", width: "100%" }}>
            <Waveform
              bars={44}
              height={150}
              robotic
              color={C.gray}
              amplitude={0.5}
              glowStrength={0.2}
            />
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: 0,
                height: 5,
                borderRadius: 4,
                background: C.danger,
                boxShadow: `0 0 22px ${C.danger}`,
                width: `${interpolate(frame, [at(66.6), at(67.6)], [0, 100], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                })}%`,
                rotate: "-2deg",
              }}
            />
          </div>
          <Title delay={at(65.4)} size={78} name="RoboticTitle">
            THE ROBOTIC ERA
          </Title>
          <Chip delay={at(67.4)} accent={C.danger} size={30} solid>
            OVER
          </Chip>
        </div>
      </Beat>

      <Beat from={at(69.1)} duration={at(80.94) - at(69.1)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
            width: 1400,
          }}
        >
          <Title delay={at(69.6) - at(69.1)} size={72}>
            CAN YOU HEAR THE DIFFERENCE?
          </Title>

          <div style={{ display: "flex", width: "100%", gap: 60 }}>
            {[
              { label: "AI GENERATED", seed: "ai", color: C.neon },
              { label: "HUMAN RECORDING", seed: "human", color: C.white },
            ].map((item, i) => (
              <div key={item.label} style={{ flex: 1 }}>
                <Waveform
                  bars={30}
                  height={140}
                  color={item.color}
                  seed={item.seed}
                  speed={1.1 + i * 0.05}
                  glowStrength={0.7}
                />
                <div
                  style={{
                    marginTop: 22,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 3,
                    color: C.gray,
                    opacity: interpolate(
                      frame,
                      [at(72.0), at(73.0)],
                      [0, 1],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    ),
                  }}
                >
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          <Chip delay={at(74.4) - at(69.1)} size={30} solid>
            INDISTINGUISHABLE
          </Chip>
          <Sub delay={at(76.8) - at(69.1)} size={30}>
            Two very different roads to the same result
          </Sub>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 1:21 — the two design philosophies. */
export const Philosophies: SceneComponent = ({ start }) => {
  const at = rel(start);

  const column = (
    name: string,
    accent: string,
    items: string[],
    delay: number,
  ) => (
    <Panel
      delay={delay}
      accent={accent}
      active
      width={620}
      style={{ gap: 26, padding: 46 }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 44, color: accent }}>
        {name}
      </div>
      <div style={{ height: 1, background: `${accent}44` }} />
      <BulletList
        items={items}
        delay={delay + 8}
        stagger={9}
        accent={accent}
        size={30}
        gap={18}
      />
    </Panel>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
      <Kicker delay={at(81.2)}>Different philosophies</Kicker>
      <div style={{ display: "flex", gap: 60 }}>
        {column("Qwen 3 TTS", C.qwen, ["Raw parameter scale", "Voice Design"], at(81.6))}
        {column("Chatterbox", C.chatterbox, [
          "Extreme efficiency",
          "Ultra-low latency",
          "Programmatic emotion",
        ], at(86.6))}
      </div>
    </div>
  );
};

/** 1:32 — what you get by the end. */
export const Payoff: SceneComponent = ({ start }) => {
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
      <Icon name="clock" size={72} color={C.neon} strokeWidth={1.2} />
      <StatCard value="20 MIN" label="Full breakdown" delay={at(92.8)} size={112} />
      <ChipRow
        items={["STRENGTHS", "WEAKNESSES", "FINAL VERDICT"]}
        delay={at(95.2)}
        stagger={12}
        size={28}
      />
      <Sub delay={at(98.4)} size={34} color={C.white}>
        Grab a coffee. Let us get into it.
      </Sub>
    </div>
  );
};

/** 1:44 — subscribe beat. */
export const Subscribe: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame / 7) * 0.02;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 38,
      }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: interpolate(frame, [at(104.4), at(105.4)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 260,
            height: 260,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${C.neon}33 0%, transparent 68%)`,
            scale: pulse,
          }}
        />
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 190,
            height: 190,
            objectFit: "contain",
            borderRadius: 38,
            border: `1px solid ${C.neon}44`,
            boxShadow: `0 0 40px ${C.neon}44`,
          }}
        />
      </div>

      <Title delay={at(105.4)} size={72}>
        LIKE & SUBSCRIBE
      </Title>
      <Sub delay={at(107.0)} size={30}>
        Deep dives into open-source AI, every week
      </Sub>
      <Chip delay={at(112.8)} size={30} solid>
        NEXT · UNDER THE HOOD OF QWEN 3 TTS
      </Chip>
    </div>
  );
};
