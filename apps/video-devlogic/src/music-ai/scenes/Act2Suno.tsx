import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { ENV, Envelope } from "../../shared/Envelope";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Spectrum, fullSpectrum } from "../../shared/Spectrum";
import { Kicker, Mono } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { SUNO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 2 is Suno's case for and against itself, and it is deliberately
   argued in that order: everything it wins is a consequence of the same
   decision that loses it the second half — the engine masters for you.
   ──────────────────────────────────────────────────────────────────────── */

export const SunoChapter: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ChapterCard
      index="01"
      kicker="The songwriter"
      title="SUNO"
      subtitle="optimised for musicality and lyrical adherence"
      accent={C.suno}
    />
  </AbsoluteFill>
);

/** The single most actionable thing in the act, so it is shown as the thing
 * you would actually paste, wrong version first. */
export const Metatags: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.suno}>
      Suno parses metatags, not sentences
    </Kicker>
    <div style={{ height: 40 }} />
    <CodeBlock
      title="prompt"
      accent={C.suno}
      delay={off(1.2)}
      markAt={off(4.4)}
      width={1380}
      size={30}
      lines={[
        {
          text: "a sad pop song about leaving a city at night",
          mark: "bad",
          note: "nothing structural to act on",
        },
        { text: "" },
        { text: "[Intro]", mark: "good" },
        { text: "[Verse]", mark: "good" },
        { text: "[Pre-Chorus]", mark: "good" },
        { text: "[Chorus]", mark: "good" },
        { text: "[Bridge]", mark: "good" },
        { text: "[Outro]", mark: "good", note: "commands, not description" },
      ]}
    />
  </AbsoluteFill>
);

/** Density in, tempo out. Both rows are the same width on purpose: the bar is
 * the verse block, and the only variable is how much you crammed into it. */
export const Pacing: SceneComponent = () => {
  const frame = useCurrentFrame();

  const row = (count: number, at: number, accent: string) => {
    const e = interpolate(frame, [off(at), off(at) + 20], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <div
        style={{
          width: 1180,
          height: 92,
          borderRadius: 12,
          border: `1px solid ${accent}44`,
          background: `${accent}0E`,
          display: "flex",
          alignItems: "center",
          gap: 5,
          padding: "0 16px",
        }}
      >
        {new Array(count).fill(0).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 46,
              borderRadius: 4,
              background: accent,
              opacity: i / count < e ? 0.85 : 0,
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.suno}>
        One [Verse] block, two lyric loads
      </Kicker>
      <div style={{ height: 44 }} />

      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <div>
          <Mono size={22} color={C.gray} style={{ letterSpacing: 3 }}>
            LIGHT LYRICS
          </Mono>
          <div style={{ height: 12 }} />
          {row(14, 1.4, C.gray)}
        </div>
        <div>
          <Mono size={22} color={C.gray} style={{ letterSpacing: 3 }}>
            HEAVY LYRICS · SAME BLOCK
          </Mono>
          <div style={{ height: 12 }} />
          {row(64, 4.8, C.suno)}
        </div>
      </div>

      <div style={{ height: 46 }} />
      <Reveal delay={off(9.2)} duration={12} y={18}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 52,
            letterSpacing: 5,
            color: C.suno,
            textShadow: textGlow(C.suno, 1),
          }}
        >
          TEMPO GOES UP BY ITSELF
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The flaws are the feature. Each imperfection is pinned to the waveform so
 * the claim reads as "here, in the signal", not as a bullet list. */
export const VocalEngine: SceneComponent = () => {
  const frame = useCurrentFrame();
  const flaws = [
    { label: "breath intake", x: 0.16, at: 3.0 },
    { label: "pitch drift", x: 0.46, at: 4.6 },
    { label: "vocal fry", x: 0.78, at: 6.2 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.suno}>
        The vocal engine is the asset
      </Kicker>
      <div style={{ height: 56 }} />

      <div style={{ position: "relative", width: 1400 }}>
        <Waveform width={1400} height={230} color={C.suno} amplitude={0.9} />
        {flaws.map((f) => (
          <div
            key={f.label}
            style={{
              position: "absolute",
              top: -46,
              left: `${f.x * 100}%`,
              opacity: interpolate(frame, [off(f.at), off(f.at) + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 2,
                color: C.suno,
                whiteSpace: "nowrap",
                translate: "-50% 0",
              }}
            >
              {f.label}
            </div>
            <div
              style={{
                width: 2,
                height: 300,
                background: `${C.suno}55`,
                margin: "10px auto 0",
              }}
            />
          </div>
        ))}
      </div>

      <div style={{ height: 70 }} />
      <Reveal delay={off(8.0)} duration={14} y={20}>
        <div
          style={{
            padding: "20px 52px",
            borderRadius: 14,
            border: `2px solid ${C.suno}`,
            fontFamily: F.bold,
            fontSize: 46,
            letterSpacing: 6,
            color: C.suno,
            boxShadow: glow(C.suno, 1.1),
          }}
        >
          THE EAR HEARS A PERSON
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The limiter, stated as a trade rather than a defect: the same decision
 * produces the radio-ready loudness and destroys the range. */
export const MasterCompressor: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      An aggressive master compressor, applied for you
    </Kicker>
    <div style={{ height: 46 }} />

    <Envelope
      points={[...ENV.dynamic]}
      accent={C.gray}
      label="THE PERFORMANCE"
      tag="as generated"
      width={1400}
      height={200}
      delay={off(1.4)}
    />
    <div style={{ height: 34 }} />
    <Envelope
      points={[...ENV.squashed]}
      accent={C.suno}
      label="WHAT YOU DOWNLOAD"
      tag="loud · radio-ready"
      ceiling={0.9}
      ceilingLabel="limiter ceiling"
      width={1400}
      height={200}
      delay={off(6.4)}
      note="schematic — shape, not measurement"
    />
  </AbsoluteFill>
);

/** Where the trade stops being acceptable. The two callouts sit at almost the
 * same height, which is the entire argument. */
export const SquashedDynamics: SceneComponent = () => {
  const frame = useCurrentFrame();
  const marks = [
    { label: "quietest part", x: 0.08, at: 3.4 },
    { label: "the climax", x: 0.78, at: 5.0 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow
        items={["classical", "jazz", "anything with dynamics"]}
        delay={off(0.2)}
        accent={C.danger}
        size={28}
        justify="center"
      />
      <div style={{ height: 50 }} />

      <div style={{ position: "relative", width: 1420 }}>
        <Envelope
          points={[...ENV.squashed]}
          accent={C.danger}
          width={1420}
          height={260}
          delay={off(1.0)}
        />
        {marks.map((m) => (
          <div
            key={m.label}
            style={{
              position: "absolute",
              top: -44,
              left: `${m.x * 100}%`,
              translate: "-50% 0",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2,
              color: C.danger,
              whiteSpace: "nowrap",
              opacity: interpolate(frame, [off(m.at), off(m.at) + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            ↓ {m.label}
          </div>
        ))}
      </div>

      <div style={{ height: 54 }} />
      <Reveal delay={off(7.0)} duration={14} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 58,
            letterSpacing: 5,
            color: C.white,
          }}
        >
          SAME LOUDNESS. NO PERFORMANCE.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** 6 s. One picture: the top octave, and what is wrong with it. */
export const MetallicHighs: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Spectrum
      bins={fullSpectrum(46, 9).map((v, i) => (i > 33 ? v * (i % 2 ? 0.25 : 1.1) : v))}
      accent={C.suno}
      label="ON STUDIO MONITORS"
      tag="high-frequency phase cancellation"
      axis={["low", "mid", "high", "air"]}
      ghost={{ from: 0.72, to: 1, label: "cymbals · hi-hats", at: off(2.2) }}
      width={1400}
      height={330}
      delay={off(0.3)}
      note="schematic — shape, not measurement"
    />
  </AbsoluteFill>
);

/** The act closes by conceding the point rather than winning it: the flaws are
 * real and Suno is still the default. */
export const SunoStillWins: SceneComponent = () => {
  const frame = useCurrentFrame();
  const tip = interpolate(frame, [off(6.0), off(8.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Panel
          delay={off(0.4)}
          accent={C.gray}
          width={560}
          padding={40}
          style={{ opacity: 1 - tip * 0.55 }}
        >
          <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
            TECHNICAL SPECIFICATION
          </Mono>
          <div style={{ height: 20 }} />
          <ChipRow
            items={["dynamic range", "phase", "headroom"]}
            delay={off(0.9)}
            accent={C.gray}
            size={26}
            justify="flex-start"
          />
        </Panel>

        <div
          style={{
            fontFamily: F.bold,
            fontSize: 64,
            color: C.suno,
            opacity: tip,
            textShadow: textGlow(C.suno, 1.2),
          }}
        >
          &lt;
        </div>

        <Panel
          delay={off(2.6)}
          accent={C.suno}
          active
          width={560}
          padding={40}
          style={{ boxShadow: tip > 0.5 ? glow(C.suno, 1.3) : undefined }}
        >
          <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
            EMOTIONAL DELIVERY
          </Mono>
          <div style={{ height: 20 }} />
          <ChipRow
            items={["the singer", "the hook", "the take"]}
            delay={off(3.1)}
            accent={C.suno}
            size={26}
            justify="flex-start"
          />
        </Panel>
      </div>

      <div style={{ height: 58 }} />
      <div style={{ display: "flex", gap: 22 }}>
        {["infectious pop", "country anthems", "vocal-led acoustic"].map(
          (g, i) => (
            <Chip key={g} delay={off(9.4 + i * 0.7)} accent={C.suno} solid size={30}>
              {g}
            </Chip>
          ),
        )}
      </div>
      <div style={{ height: 22 }} />
      <Mono delay={off(11.6)} size={24} color={C.gray} style={{ letterSpacing: 4 }}>
        {`${SUNO.name} REMAINS THE INDUSTRY DEFAULT`}
      </Mono>
    </AbsoluteFill>
  );
};
