import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const Tier: React.FC<{
  gb: string;
  picks: { name: string; why: string }[];
  delay: number;
  note?: string;
  accent?: string;
}> = ({ gb, picks, delay, note, accent = C.neon }) => (
  <>
    <Reveal delay={delay} y={18}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 48,
          color: accent,
          textShadow: textGlow(accent, 0.7),
        }}
      >
        {gb}
      </div>
    </Reveal>
    <div style={{ height: 30 }} />
    <div style={{ display: "flex", gap: 30 }}>
      {picks.map((p, i) => (
        <Reveal key={p.name} delay={delay + 26 + i * 26} y={20}>
          <div
            style={{
              width: 500,
              padding: 34,
              borderRadius: 16,
              background: `${accent}10`,
              border: `1px solid ${accent}55`,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{p.name}</div>
            <div style={{ height: 14 }} />
            <div style={{ fontFamily: F.regular, fontSize: 28, color: C.gray }}>{p.why}</div>
          </div>
        </Reveal>
      ))}
    </div>
    {note ? (
      <>
        <div style={{ height: 34 }} />
        <Reveal delay={delay + 110} y={16}>
          <span style={{ fontFamily: F.regular, fontSize: 30, color: C.qwen }}>{note}</span>
        </Reveal>
      </>
    ) : null}
  </>
);

export const FourGB: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>The configurations</Kicker>
    <div style={{ height: 40 }} />
    <Tier
      gb="4 GB · or no GPU at all"
      delay={off(1.6)}
      picks={[
        { name: "Kokoro", why: "neutral narration, runs on CPU" },
        { name: "Qwen 3 TTS · 0.6B", why: "cloning and expression" },
      ]}
    />
    <div style={{ height: 40 }} />
    <Reveal delay={off(12.4)}>
      <Sub size={30} color={C.gray}>
        Science fiction eighteen months ago.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

export const EightGB: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Tier
      gb="8 GB"
      delay={off(0.4)}
      picks={[
        { name: "Qwen 3 TTS · 1.7B", why: "voice design" },
        { name: "Chatterbox", why: "the exaggeration dial" },
      ]}
      note="IndexTTS 2 has the best emotion control here — read bilibili's license first"
    />
    <div style={{ height: 34 }} />
    <Reveal delay={off(6.6)}>
      <Chip accent={C.neon} solid size={28}>
        both clean to publish
      </Chip>
    </Reveal>
  </AbsoluteFill>
);

/** The two-stage loop, drawn as a pipeline because that is what it is. */
export const TwelveGB: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Reveal delay={off(0.3)} y={16}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 48,
          color: C.neon,
          textShadow: textGlow(C.neon, 0.7),
        }}
      >
        12 GB and up
      </div>
    </Reveal>
    <div style={{ height: 46 }} />
    <FlowChain
      delay={off(5.6)}
      nodes={[
        { label: "narrate", sub: "8 GB model" },
        { label: "listen", sub: "find the misses" },
        { label: "repair", sub: "Step-Audio-EditX" },
      ]}
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(13.4)}>
      <Sub size={32} color={C.white}>
        Loaded one after the other, not together — each wants most of the card.
      </Sub>
    </Reveal>
    <div style={{ height: 26 }} />
    <Reveal delay={off(18.8)}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name="lock" size={30} color={C.qwen} />
        <span style={{ fontFamily: F.regular, fontSize: 30, color: C.qwen }}>
          for anything monetized, the weights carry no license — that is a conversation,
          not a download
        </span>
      </div>
    </Reveal>
  </AbsoluteFill>
);

export const AboveSixteen: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Title delay={off(0.3)} size={56} align="center">
      Above sixteen you are buying{" "}
      <Highlight delay={off(2.2)} accent={C.gray}>
        comfort
      </Highlight>
      , not capability.
    </Title>
    <div style={{ height: 34 }} />
    <Reveal delay={off(3.2)}>
      <Sub size={40} color={C.white} align="center">
        No local model today needs 24 GB and repays it for narration.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

export const OneHabit: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)} accent={C.neon}>
      One habit worth more than any of it
    </Kicker>
    <div style={{ height: 42 }} />
    <Reveal delay={off(2.2)} y={20}>
      <div
        style={{
          padding: 40,
          borderRadius: 16,
          background: `${C.neon}12`,
          border: `1px solid ${C.neon}66`,
          boxShadow: glow(C.neon, 0.6),
          display: "inline-block",
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
          one sample · your hardest paragraph · before you batch three hours
        </span>
      </div>
    </Reveal>
    <div style={{ height: 48 }} />
    <Reveal delay={off(6.6)}>
      <Sub size={40} color={C.white}>
        Find that out on one paragraph, not on chapter twelve.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

export const Close: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 130 }}>
    <Reveal delay={off(0.2)}>
      <Sub size={46} color={C.white} align="center">
        The gap between local and cloud closed while nobody was announcing it.
      </Sub>
    </Reveal>
    <div style={{ height: 44 }} />
    <Reveal delay={off(4.0)}>
      <Title delay={0} size={62} align="center">
        The gap between a model that <Highlight delay={off(6.4)}>reads</Highlight> and one
        that <Highlight delay={off(7.4)}>performs</Highlight> is the one you are choosing
        between now.
      </Title>
    </Reveal>
  </AbsoluteFill>
);
