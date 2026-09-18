import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

export const Promised: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      Not a recommendation
    </Kicker>
    <div style={{ height: 36 }} />
    <Title delay={off(2.6)} size={62} align="center">
      The most interesting thing that happened here — and it has already{" "}
      <Highlight delay={off(5.4)} accent={C.danger}>
        ended
      </Highlight>
      .
    </Title>
  </AbsoluteFill>
);

/** One unbroken take, against the chunked bar every other model produces. */
export const NinetyMinutes: SceneComponent = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [off(2.2), off(6.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={off(0.2)} size={54} align="left">
        VibeVoice · Microsoft
      </Title>
      <div style={{ height: 46 }} />

      <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginBottom: 12 }}>
        everything else
      </div>
      <div style={{ display: "flex", gap: 5 }}>
        {Array.from({ length: 24 }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 46,
              borderRadius: 4,
              background: `${C.gray}44`,
            }}
          />
        ))}
      </div>

      <div style={{ height: 42 }} />
      <div style={{ fontFamily: F.mono, fontSize: 24, color: C.neon, marginBottom: 12 }}>
        one pass
      </div>
      <div
        style={{
          height: 46,
          width: `${draw * 100}%`,
          borderRadius: 4,
          background: `linear-gradient(90deg, ${C.neon}66, ${C.neon}22)`,
          boxShadow: glow(C.neon, 0.7),
        }}
      />

      <div style={{ height: 48 }} />
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <Chip accent={C.neon} delay={off(7.6)} size={28}>
          90 minutes
        </Chip>
        <Chip accent={C.neon} delay={off(8.4)} size={28}>
          65k tokens of context
        </Chip>
        <Chip accent={C.neon} delay={off(9.2)} size={28}>
          4 speakers
        </Chip>
        <Chip accent={C.neon} delay={off(10.0)} size={28} solid>
          MIT
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** What single-pass generation removes, item by item. */
export const WhatItDeletes: SceneComponent = () => {
  const gone = ["chunking strategy", "seams to hide", "drift between chapters"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={off(0.2)} size={56} align="left">
        Think about what that deletes
      </Title>
      <div style={{ height: 48 }} />
      {gone.map((g, i) => (
        <Reveal
          key={g}
          delay={off(1.8 + i * 1.3)}
          y={0}
          x={-30}
          style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 26 }}
        >
          <Icon name="cross" size={38} color={C.danger} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 48,
              color: C.gray,
              textDecoration: "line-through",
              textDecorationColor: `${C.danger}88`,
            }}
          >
            {g}
          </span>
        </Reveal>
      ))}
      <div style={{ height: 34 }} />
      <Reveal delay={off(9.8)}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          Everything else manages the seam problem. This one made it not exist.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The sentence itself, verbatim and attributed. */
export const TheyRemovedIt: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <QuoteBlock
      delay={off(1.4)}
      accent={C.danger}
      size={40}
      maxWidth={1400}
      source="github.com/microsoft/VibeVoice"
    >
      After release, we discovered instances where the tool was used in ways
      inconsistent with the stated intent… we have removed the VibeVoice-TTS code
      from this repository.
    </QuoteBlock>
  </AbsoluteFill>
);

/** The tradeoff stated plainly, without pretending it is easy. */
export const Impersonation: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <div style={{ display: "flex", gap: 40 }}>
      <Reveal delay={off(0.6)} y={22}>
        <div
          style={{
            width: 600,
            padding: 40,
            borderRadius: 16,
            background: `${C.neon}10`,
            border: `1px solid ${C.neon}55`,
          }}
        >
          <Icon name="ear" size={40} color={C.neon} />
          <div style={{ height: 18 }} />
          <span style={{ fontFamily: F.regular, fontSize: 34, color: C.white, lineHeight: 1.4 }}>
            a voice that holds for ninety minutes fixes audiobooks
          </span>
        </div>
      </Reveal>
      <Reveal delay={off(3.2)} y={22}>
        <div
          style={{
            width: 600,
            padding: 40,
            borderRadius: 16,
            background: `${C.danger}10`,
            border: `1px solid ${C.danger}66`,
          }}
        >
          <Icon name="fingerprint" size={40} color={C.danger} />
          <div style={{ height: 18 }} />
          <span style={{ fontFamily: F.regular, fontSize: 34, color: C.white, lineHeight: 1.4 }}>
            the same property makes impersonation easy
          </span>
        </div>
      </Reveal>
    </div>

    <div style={{ height: 54 }} />
    <Reveal delay={off(10.6)}>
      <Sub size={40} color={C.white}>
        You would be downloading a withdrawn model from strangers.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

export const ProvedCeiling: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Title delay={off(0.3)} size={64} align="center">
      It proved the ceiling.
    </Title>
    <div style={{ height: 34 }} />
    <Reveal delay={off(3.1)}>
      <Sub size={36} color={C.neon} align="center">
        Single-pass long-form works. Somebody will ship it again.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
