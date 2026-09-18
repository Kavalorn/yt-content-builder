import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { ENV, Envelope } from "../../shared/Envelope";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { TrackLanes } from "../../shared/TrackLanes";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { LANGUAGES } from "../numbers";
import { MINIMAX, SUNO, UDIO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 4 has to establish something the previous two acts never needed: an
   input that is not a sentence. Every scene here is built around a file
   arriving from outside the model, because that single difference is what
   the pricing, API and workflow acts all end up depending on.
   ──────────────────────────────────────────────────────────────────────── */

export const MiniMaxChapter: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ChapterCard
      index="03"
      kicker="The processor"
      title="MINIMAX"
      subtitle="reference-based generation, built for integration"
      accent={C.minimax}
    />
  </AbsoluteFill>
);

/** The bottleneck drawn as a bottleneck: the text path loses information at
 * every joint, and `lossy` is exactly the mode `FlowChain` has for that. */
export const BypassTheBottleneck: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 26, alignItems: "center" }}>
      <Mono size={22} color={C.gray} style={{ letterSpacing: 5 }}>
        {`${SUNO.name} · ${UDIO.name}`}
      </Mono>
      <FlowChain
        nodes={[
          { label: "WHAT YOU HEAR", sub: "in your head" },
          { label: "TEXT PROMPT", sub: "the bottleneck" },
          { label: "AUDIO" },
        ]}
        accent={C.gray}
        lossy
        delay={off(0.4)}
        stagger={18}
        nodeWidth={300}
        compact
      />
    </div>

    <div style={{ height: 74 }} />

    <div style={{ display: "flex", flexDirection: "column", gap: 26, alignItems: "center" }}>
      <Mono delay={off(5.0)} size={22} color={C.minimax} style={{ letterSpacing: 5 }}>
        {MINIMAX.name}
      </Mono>
      <FlowChain
        nodes={[
          { label: "RAW AUDIO", sub: "your stems" },
          { label: "AUDIO" },
        ]}
        accent={C.minimax}
        delay={off(5.4)}
        stagger={18}
        nodeWidth={300}
        compact
      />
    </div>

    <div style={{ height: 60 }} />
    <Reveal delay={off(8.6)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 50,
          letterSpacing: 4,
          color: C.minimax,
          textShadow: textGlow(C.minimax, 1),
        }}
      >
        SKIP THE DESCRIPTION ENTIRELY
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The arrangement is literally built on top of the reference lane, on the
 * same clock — which is the claim, not a metaphor for it. */
export const PhoneToOrchestra: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", gap: 22, marginBottom: 30 }}>
      <Chip delay={off(0.3)} accent={C.gray} size={26}>
        acoustic guitar, recorded on a phone
      </Chip>
      <Chip delay={off(2.6)} accent={C.gray} size={26}>
        upload .wav
      </Chip>
    </div>

    <TrackLanes
      lanes={[
        { label: "your reference", accent: C.white, density: 0.5 },
        { label: "strings", accent: C.minimax, density: 0.7 },
        { label: "brass", accent: C.minimax, density: 0.55 },
        { label: "woodwind", accent: C.minimax, density: 0.4 },
        { label: "percussion", accent: C.minimax, density: 0.8 },
      ]}
      ruler={["bar 1", "bar 5", "bar 9", "bar 13"]}
      width={1460}
      laneHeight={72}
      delay={off(4.6)}
      stagger={26}
    />

    <div style={{ height: 44 }} />
    <Reveal delay={off(12.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 4,
          color: C.white,
          textAlign: "center",
        }}
      >
        BUILT AROUND YOUR CHORD PROGRESSION
      </div>
    </Reveal>
  </AbsoluteFill>
);

/**
 * 6 s. Two tick rows snapping into register.
 *
 * No BPM number and no key name appear, because the narration gives neither
 * and a plausible-looking "128 BPM · A minor" readout would be a fabricated
 * measurement. Alignment is the whole claim, and alignment is visible without
 * a value.
 */
export const LockBpmKey: SceneComponent = () => {
  const frame = useCurrentFrame();
  const snap = interpolate(frame, [off(2.6), off(3.1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const ticks = (color: string, drift: number, label: string, delay: number) => (
    <div>
      <Mono size={20} color={C.gray} style={{ letterSpacing: 4 }}>
        {label}
      </Mono>
      <div style={{ height: 12 }} />
      <div style={{ display: "flex", width: 1200, position: "relative", height: 70 }}>
        {new Array(17).fill(0).map((_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: i * 75 + drift * (i % 3 === 0 ? 26 : -18),
              width: 5,
              height: 70,
              borderRadius: 3,
              background: color,
              boxShadow: drift === 0 ? glow(color, 0.7) : undefined,
              opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          />
        ))}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      {ticks(C.white, 0, "REFERENCE FILE", off(0.3))}
      <div style={{ height: 50 }} />
      {ticks(C.minimax, 1 - snap, "GENERATED AUDIO", off(1.0))}
      <div style={{ height: 56 }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          opacity: snap,
        }}
      >
        <Icon name="lock" size={44} color={C.minimax} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 56,
            letterSpacing: 6,
            color: C.minimax,
            textShadow: textGlow(C.minimax, 1.2),
          }}
        >
          BPM AND KEY, LOCKED
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The failure state gets shown first and in the same typeface, so the five
 * languages land as a correction rather than as a feature list. */
export const Multilingual: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Panel delay={off(0.3)} accent={C.danger} width={1300} padding={44}>
        <Mono size={21} color={C.gray} style={{ letterSpacing: 5 }}>
          OTHER MODELS, NON-ENGLISH
        </Mono>
        <div style={{ height: 22 }} />
        <div style={{ display: "flex", gap: 30 }}>
          <Chip delay={off(1.2)} accent={C.danger} size={30}>
            heavy accent
          </Chip>
          <Chip delay={off(2.4)} accent={C.danger} size={30}>
            phonetic gibberish
          </Chip>
        </div>
      </Panel>

      <div style={{ height: 58 }} />

      <Mark platform={MINIMAX} delay={off(5.4)} size={72} sub="native pronunciation" />
      <div style={{ height: 40 }} />

      <div style={{ display: "flex", gap: 26 }}>
        {LANGUAGES.map((lang, i) => {
          const at = off(7.4 + i * 1.5);
          return (
            <div
              key={lang}
              style={{
                padding: "22px 38px",
                borderRadius: 14,
                border: `1px solid ${C.minimax}55`,
                background: `${C.minimax}14`,
                fontFamily: F.bold,
                fontSize: 34,
                letterSpacing: 2,
                color: C.minimax,
                boxShadow: frame >= at ? glow(C.minimax, 0.8) : undefined,
                opacity: interpolate(frame, [at, at + 12], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }),
                translate: `0px ${interpolate(frame, [at, at + 12], [16, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                })}px`,
              }}
            >
              {lang}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Three diagnoses, one per engine, in the accents established in act 1. This
 * is the first time all three are judged on the same line — the shape the
 * rest of the film reuses. */
export const OrganicRealism: SceneComponent = () => {
  const cards = [
    { p: SUNO, verdict: "compressed artifacting", at: 1.0, good: false },
    { p: UDIO, verdict: "synthetic sheen", at: 3.2, good: false },
    { p: MINIMAX, verdict: "organic realism", at: 5.6, good: true },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)}>Acoustic piano · cello · brass</Kicker>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 50 }}>
        {cards.map((c) => (
          <Reveal key={c.p.name} delay={off(c.at)} duration={16} y={26}>
            <div
              style={{
                width: 440,
                padding: "42px 30px",
                borderRadius: 20,
                border: `1px solid ${c.good ? c.p.accent : C.panel}`,
                background: c.good ? `${c.p.accent}12` : `${C.panel}44`,
                boxShadow: c.good ? glow(c.p.accent, 1) : undefined,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 26,
                opacity: c.good ? 1 : 0.72,
              }}
            >
              <Mark platform={c.p} delay={off(c.at)} size={64} dim={!c.good} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 32,
                  letterSpacing: 2,
                  textAlign: "center",
                  color: c.good ? c.p.accent : C.gray,
                }}
              >
                {c.verdict.toUpperCase()}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 5.5 s. A room, drawn as the one thing a room actually leaves behind. */
export const PhysicalInstruments: SceneComponent = () => {
  const frame = useCurrentFrame();
  const tail = 60;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 300 }}>
        {new Array(tail).fill(0).map((_, i) => {
          const at = off(0.4) + i * 0.9;
          const decay = Math.exp(-i / 16);
          const n = Math.abs(Math.sin((i + 1) * 33.7) * 43758.5453) % 1;
          return (
            <div
              key={i}
              style={{
                width: 18,
                height: Math.max(4, (i === 0 ? 1 : decay * (0.4 + n * 0.6)) * 300),
                borderRadius: 3,
                background: i === 0 ? C.white : C.minimax,
                opacity: interpolate(frame, [at, at + 5], [0, i === 0 ? 1 : 0.85], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            />
          );
        })}
      </div>
      <div style={{ height: 46 }} />
      <Mono delay={off(1.2)} size={24} color={C.gray} style={{ letterSpacing: 5 }}>
        NATURAL REVERBERATION
      </Mono>
      <div style={{ height: 26 }} />
      <Reveal delay={off(2.6)} duration={14} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 62,
            letterSpacing: 5,
            color: C.white,
          }}
        >
          RECORDED IN A ROOM
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The cost of that realism, shown against the engine that pays the opposite
 * price. Suno's envelope is the wild one here — same component, opposite
 * conclusion from act 2, and that inversion is the point. */
export const SafeVocals: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      Vocal styling plays it safe
    </Kicker>
    <div style={{ height: 46 }} />

    <Envelope
      points={[...ENV.dynamic]}
      accent={C.suno}
      label="SUNO"
      tag="extreme emotional variance"
      width={1380}
      height={190}
      delay={off(1.0)}
    />
    <div style={{ height: 30 }} />
    <Envelope
      points={ENV.squashed.map((v) => v * 0.62)}
      accent={C.minimax}
      label="MINIMAX"
      tag="even, controlled"
      width={1380}
      height={190}
      delay={off(4.4)}
      note="schematic — shape, not measurement"
    />

    <div style={{ height: 42 }} />
    <div style={{ display: "flex", gap: 26 }}>
      {["a spontaneous run", "a scream", "a dramatic whisper"].map((t, i) => (
        <div
          key={t}
          style={{
            padding: "14px 30px",
            borderRadius: 999,
            border: `1px solid ${C.gray}44`,
            fontFamily: F.regular,
            fontSize: 27,
            color: C.gray,
            textDecoration: "line-through",
            opacity: 0.85,
          }}
        >
          <Reveal delay={off(8.6 + i * 0.8)} duration={12} y={12}>
            {t}
          </Reveal>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

/** The act's honest close: accurate is not the same as good, and the film says
 * so while MiniMax is still the subject. */
export const AccurateNotRaw: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", gap: 44 }}>
      <Panel delay={off(0.3)} accent={C.minimax} active width={620} padding={44}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="check" size={40} color={C.minimax} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 38,
              letterSpacing: 2,
              color: C.minimax,
            }}
          >
            PERFECTLY ON PITCH
          </div>
        </div>
      </Panel>
      <Panel delay={off(3.0)} accent={C.danger} width={620} padding={44}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="cross" size={40} color={C.danger} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 38,
              letterSpacing: 2,
              color: C.danger,
            }}
          >
            NO RAW HUMAN EDGE
          </div>
        </div>
      </Panel>
    </div>

    <div style={{ height: 54 }} />
    <ChipRow
      items={["punk", "emotional soul"]}
      delay={off(6.0)}
      accent={C.danger}
      size={34}
      justify="center"
    />
  </AbsoluteFill>
);
