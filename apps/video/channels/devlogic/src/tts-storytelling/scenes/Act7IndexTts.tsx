import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Ask for anger, get a different person. Two orbs that should be one. */
export const Entangled: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Title delay={off(0.3)} size={58} align="left">
      In most models, emotion and identity are{" "}
      <Highlight delay={off(4.2)} accent={C.danger}>
        entangled
      </Highlight>
      .
    </Title>
    <div style={{ height: 60 }} />
    <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
      <Reveal delay={off(6.2)} y={0} style={{ textAlign: "center" }}>
        <VoiceOrb accent={C.neon} size={150} />
        <div style={{ height: 18 }} />
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>calm</span>
      </Reveal>
      <Icon name="bolt" size={44} color={C.gray} />
      <Reveal delay={off(8.0)} y={0} style={{ textAlign: "center" }}>
        <VoiceOrb accent={C.danger} size={150} speed={1.8} />
        <div style={{ height: 18 }} />
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>
          angry — and someone else
        </span>
      </Reveal>
    </div>
  </AbsoluteFill>
);

/** The fix: one identity, emotion moves independently. */
export const Separated: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Title delay={off(0.2)} size={70} align="center">
      IndexTTS 2 separates them.
    </Title>
    <div style={{ height: 44 }} />
    <Reveal delay={off(2.2)}>
      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>timbre fixed</span>
        <Icon name="sliders" size={40} color={C.neon} />
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 34,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          emotion free
        </span>
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** Emotion as a mixable vector, not a dropdown. */
export const EightNumbers: SceneComponent = () => {
  const frame = useCurrentFrame();
  const vec = [
    { name: "happy", v: 0.0 },
    { name: "angry", v: 0.1 },
    { name: "sad", v: 0.7 },
    { name: "fear", v: 0.3 },
    { name: "surprise", v: 0.0 },
    { name: "disgust", v: 0.0 },
    { name: "calm", v: 0.2 },
    { name: "tender", v: 0.1 },
  ];
  const grow = interpolate(frame, [off(3.0), off(7.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>Emotion input</Kicker>
      <div style={{ height: 34 }} />
      <Title delay={off(0.8)} size={50} align="left">
        Eight numbers — you mix, not choose
      </Title>
      <div style={{ height: 48 }} />
      <div style={{ display: "flex", gap: 20, alignItems: "flex-end", height: 240 }}>
        {vec.map((e) => (
          <div key={e.name} style={{ flex: 1, textAlign: "center" }}>
            <div
              style={{
                height: Math.max(6, e.v * grow * 200),
                borderRadius: 6,
                background: e.v > 0.5 ? C.neon : `${C.neon}55`,
                boxShadow: e.v > 0.5 ? textGlow(C.neon, 0.6) : "none",
              }}
            />
            <div style={{ height: 14 }} />
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{e.name}</span>
          </div>
        ))}
      </div>
      <div style={{ height: 40 }} />
      <Reveal delay={off(12.4)}>
        <Sub size={32} color={C.white}>
          Or derived from your script, line by line.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Criterion three, closed: promised in the paper, absent from the release. */
export const NotShipped: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)} accent={C.qwen}>
      Criterion three
    </Kicker>
    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 36 }}>
      <Reveal delay={off(1.6)} y={22}>
        <div
          style={{
            width: 560,
            padding: 36,
            borderRadius: 14,
            background: `${C.neon}10`,
            border: `1px solid ${C.neon}55`,
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>in the paper</div>
          <div style={{ height: 16 }} />
          <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white }}>
            precise synthesis duration control
          </span>
        </div>
      </Reveal>
      <Reveal delay={off(5.4)} y={22}>
        <div
          style={{
            width: 560,
            padding: 36,
            borderRadius: 14,
            background: `${C.danger}10`,
            border: `1px solid ${C.danger}66`,
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>in the repo</div>
          <div style={{ height: 16 }} />
          <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>
            “not yet enabled in this release”
          </span>
        </div>
      </Reveal>
    </div>
    <div style={{ height: 54 }} />
    <Reveal delay={off(11.4)}>
      <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
        No local model gives you a reliable way to say “make this line 4.2 seconds”.
      </div>
      <div style={{ height: 24 }} />
      <Sub size={40} color={C.white}>
        If someone tells you otherwise, ask them which flag.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The licence correction, on screen so it cannot be misheard. */
export const BilibiliLicense: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Reveal delay={off(0.4)} y={20} style={{ textAlign: "center" }}>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 58,
          color: C.gray,
          textDecoration: "line-through",
          textDecorationColor: C.danger,
        }}
      >
        Apache 2.0
      </span>
    </Reveal>
    <div style={{ height: 36 }} />
    <Reveal delay={off(3.2)} y={20}>
      <Chip accent={C.qwen} solid size={38}>
        bilibili Model Use License Agreement
      </Chip>
    </Reveal>
    <div style={{ height: 40 }} />
    <Reveal delay={off(5.0)}>
      <Sub size={30} color={C.gray} align="center">
        A document you read, rather than assume.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
