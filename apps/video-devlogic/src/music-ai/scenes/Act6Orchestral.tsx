import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { ENV, Envelope } from "../../shared/Envelope";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { ScoreGrid } from "../../shared/ScoreGrid";
import { Spectrum, fullSpectrum } from "../../shared/Spectrum";
import { TrackLanes } from "../../shared/TrackLanes";
import { Kicker, Mono } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { COLUMNS, MINIMAX, SUNO, UDIO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   The mirror of act 5. Card layout, grid layout, row count and colour
   assignment are all identical; only the demands and the lit column change.
   Anything that differs here differs because the argument differs.
   ──────────────────────────────────────────────────────────────────────── */

export const DynamicsShift: SceneComponent = () => {
  const demands: { icon: IconName; label: string; at: number }[] = [
    { icon: "sliders", label: "MASSIVE\nDYNAMIC RANGE", at: 4.0 },
    { icon: "ear", label: "AUTHENTIC\nINSTRUMENT RESONANCE", at: 5.8 },
    { icon: "layers", label: "COMPLEX\nHARMONIC LAYERING", at: 7.6 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow
        items={["acoustic", "orchestral", "cinematic"]}
        delay={off(0.3)}
        accent={C.white}
        size={38}
        justify="center"
      />
      <div style={{ height: 20 }} />
      <Mono delay={off(2.6)} size={22} color={C.gray} style={{ letterSpacing: 5 }}>
        THE DEMANDS COMPLETELY INVERT
      </Mono>
      <div style={{ height: 54 }} />

      <div style={{ display: "flex", gap: 46 }}>
        {demands.map((d) => (
          <Reveal key={d.label} delay={off(d.at)} duration={16} y={26}>
            <div
              style={{
                width: 420,
                padding: "44px 30px",
                borderRadius: 20,
                border: `1px solid ${C.neon}33`,
                background: `${C.neon}0C`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 26,
              }}
            >
              <Icon name={d.icon} size={64} color={C.neon} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  lineHeight: 1.3,
                  letterSpacing: 2,
                  textAlign: "center",
                  color: C.white,
                  whiteSpace: "pre-line",
                }}
              >
                {d.label}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 3.5 s. The same grid as `UndisputedWinner`, three rows, third column lit.
 * Nothing about the layout moves, which is what makes the swap visible. */
export const AbsoluteDominance: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ScoreGrid
      columns={COLUMNS}
      rows={[
        { label: "Massive dynamic range", scores: [1, 2, 3] },
        { label: "Authentic instrument resonance", scores: [1, 2, 3] },
        { label: "Complex harmonic layering", scores: [1, 3, 3] },
      ]}
      delay={0}
      stagger={7}
      focus={2}
      focusAt={off(1.8)}
      width={1300}
      note="judgements from this video's listening notes — not a benchmark"
    />
  </AbsoluteFill>
);

export const CinematicSections: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div
      style={{
        fontFamily: F.regular,
        fontSize: 32,
        color: C.white,
        marginBottom: 34,
      }}
    >
      <Reveal delay={off(0.3)} duration={14} y={-14}>
        prompt: “a Hans Zimmer style cinematic score”
      </Reveal>
    </div>

    <TrackLanes
      lanes={[
        { label: "string quartet", accent: C.minimax, density: 0.72 },
        { label: "brass swells", accent: C.minimax, density: 0.5 },
        { label: "woodwinds", accent: C.minimax, density: 0.34 },
      ]}
      width={1440}
      laneHeight={96}
      delay={off(2.6)}
      stagger={30}
    />

    <div style={{ height: 46 }} />
    <Reveal delay={off(6.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 4,
          color: C.minimax,
          textShadow: textGlow(C.minimax, 1),
        }}
      >
        DISTINCT SECTIONS, NOT ONE PAD
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The detail claim: what you hear is the instrument's body and mechanism, not
 * just its note. Two pins on the signal, nothing else. */
export const PhysicalResonance: SceneComponent = () => {
  const frame = useCurrentFrame();
  const pins = [
    { label: "the cello body resonating", x: 0.24, at: 1.0 },
    { label: "piano key mechanism", x: 0.68, at: 3.2 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1420 }}>
        <Waveform width={1420} height={260} color={C.minimax} amplitude={0.75} />
        {pins.map((p) => (
          <div
            key={p.label}
            style={{
              position: "absolute",
              top: -50,
              left: `${p.x * 100}%`,
              translate: "-50% 0",
              opacity: interpolate(frame, [off(p.at), off(p.at) + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 23,
                letterSpacing: 2,
                color: C.minimax,
                whiteSpace: "nowrap",
              }}
            >
              {p.label}
            </div>
            <div
              style={{
                width: 2,
                height: 320,
                background: `${C.minimax}55`,
                margin: "10px auto 0",
              }}
            />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Direct callback to `MasterCompressor` in act 2, same component, no ceiling
 * this time. The absence of the dashed line is the whole message. */
export const RangeIntact: SceneComponent = () => {
  const frame = useCurrentFrame();
  const marks = [
    { label: "a whisper", x: 0.04, at: 2.2 },
    { label: "deafening", x: 0.77, at: 4.0 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1440 }}>
        <Envelope
          points={[...ENV.dynamic]}
          accent={C.minimax}
          label="ONE TRACK, START TO FINISH"
          tag="dynamic range intact"
          width={1440}
          height={300}
          delay={off(0.3)}
          drawDuration={110}
          note="schematic — shape, not measurement"
        />
        {marks.map((m) => (
          <div
            key={m.label}
            style={{
              position: "absolute",
              bottom: -6,
              left: `${m.x * 100}%`,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2,
              color: C.minimax,
              whiteSpace: "nowrap",
              opacity: interpolate(frame, [off(m.at), off(m.at) + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            {m.label}
          </div>
        ))}
      </div>

      <div style={{ height: 60 }} />
      <Reveal delay={off(6.0)} duration={14} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 48,
            letterSpacing: 4,
            color: C.white,
          }}
        >
          NO DIGITAL DISTORTION AT THE TOP
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Second place is still a recommendation, so the scene is built to look like
 * a win with a smaller number on it. */
export const UdioSecondPlace: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 190,
            lineHeight: 1,
            color: "transparent",
            WebkitTextStroke: `3px ${C.udio}`,
            opacity: interpolate(frame, [off(0.2), off(1.2)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          2
        </div>
        <Mark platform={UDIO} delay={off(0.6)} size={86} sub="a very strong second" />
      </div>

      <div style={{ height: 50 }} />
      <TrackLanes
        lanes={[
          { label: "violins I", accent: C.udio, density: 0.6, pan: -0.75 },
          { label: "violas", accent: C.udio, density: 0.5, pan: -0.3 },
          { label: "horns", accent: C.udio, density: 0.7, pan: 0.35 },
          { label: "percussion", accent: C.udio, density: 0.85, pan: 0.8 },
        ]}
        width={1420}
        laneHeight={70}
        delay={off(3.6)}
        stagger={16}
      />
      <div style={{ height: 28 }} />
      <Mono delay={off(7.4)} size={26} color={C.white} style={{ letterSpacing: 4 }}>
        STEREO IMAGING MAKES IT SOUND MASSIVE
      </Mono>
    </AbsoluteFill>
  );
};

/** 6.6 s. The one thing that keeps Udio out of first place, in the register
 * where it happens. */
export const SyntheticArtifacts: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Spectrum
      bins={fullSpectrum(46, 11).map((v, i) => (i > 31 ? v * (i % 3 === 0 ? 1.25 : 0.6) : v))}
      accent={C.udio}
      label="STRINGS, UPPER FREQUENCIES"
      tag="subtle synthetic artefacts"
      axis={["low", "mid", "high", "air"]}
      ghost={{ from: 0.66, to: 0.98, label: "not quite a bow on a string", at: off(2.4) }}
      width={1400}
      height={330}
      delay={off(0.3)}
      note="schematic — shape, not measurement"
    />
  </AbsoluteFill>
);

/** Same limiter as act 2, different genre, opposite verdict. The scene names
 * the callback so the viewer gets credit for remembering it. */
export const SunoFlattens: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mark platform={SUNO} delay={off(0.2)} size={62} sub="severe disadvantage" />
    <div style={{ height: 40 }} />
    <Envelope
      points={[...ENV.squashed]}
      accent={C.suno}
      label="THE SAME MASTER COMPRESSOR"
      tag="now on an orchestra"
      ceiling={0.9}
      ceilingLabel="limiter ceiling"
      width={1440}
      height={250}
      delay={off(1.6)}
      note="schematic — shape, not measurement"
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(4.6)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 52,
          letterSpacing: 4,
          color: C.danger,
        }}
      >
        IT FLATTENS THE PERFORMANCE
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The collapse is drawn as a collapse: four addressable lanes merge into one
 * undifferentiated slab, in grey, on a hard cut rather than a slow morph. */
export const WallOfSound: SceneComponent = () => {
  const frame = useCurrentFrame();
  const collapsed = frame >= off(8.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        A solo acoustic guitar, and then an orchestra
      </Kicker>
      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 40, marginBottom: 44 }}>
        <div
          style={{
            padding: "22px 38px",
            borderRadius: 12,
            border: `1px solid ${C.gray}44`,
            fontFamily: F.mono,
            fontSize: 24,
            color: C.gray,
            opacity: interpolate(frame, [off(1.4), off(2.4)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          sounds like a cheap direct-input box
        </div>
        <div
          style={{
            padding: "22px 38px",
            borderRadius: 12,
            border: `1px solid ${C.gray}44`,
            fontFamily: F.mono,
            fontSize: 24,
            color: C.gray,
            textDecoration: "line-through",
            opacity: interpolate(frame, [off(3.2), off(4.2)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          not a high-end studio microphone
        </div>
      </div>

      {collapsed ? (
        <div style={{ width: 1420 }}>
          <div
            style={{
              height: 296,
              borderRadius: 10,
              background: `linear-gradient(180deg, ${C.gray}66, ${C.gray}22)`,
              border: `1px solid ${C.danger}55`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 64,
              letterSpacing: 10,
              color: C.danger,
            }}
          >
            WALL OF SOUND
          </div>
          <div style={{ height: 16 }} />
          <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
            VIOLINS OR FLUTES? NO WAY TO TELL.
          </Mono>
        </div>
      ) : (
        <TrackLanes
          lanes={[
            { label: "violins", accent: C.suno, density: 0.6 },
            { label: "violas", accent: C.suno, density: 0.5 },
            { label: "flutes", accent: C.suno, density: 0.4 },
            { label: "horns", accent: C.suno, density: 0.7 },
          ]}
          width={1420}
          laneHeight={74}
          delay={off(5.4)}
          stagger={10}
        />
      )}
    </AbsoluteFill>
  );
};

/** The act's practical output: one platform leaves the room. */
export const ScoringChoice: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ChipRow
      items={["film", "video game", "ambient background"]}
      delay={off(0.3)}
      accent={C.white}
      size={34}
      justify="center"
    />
    <div style={{ height: 58 }} />

    <div style={{ display: "flex", gap: 90, alignItems: "center" }}>
      <Mark platform={SUNO} delay={off(1.4)} size={72} dim sub="not for this" />
      <div
        style={{
          display: "flex",
          gap: 70,
          padding: "36px 60px",
          borderRadius: 22,
          border: `1px solid ${C.neon}44`,
          background: `${C.neon}0C`,
          boxShadow: glow(C.neon, 0.8),
        }}
      >
        <Mark platform={MINIMAX} delay={off(2.4)} size={72} />
        <Mark platform={UDIO} delay={off(3.2)} size={72} />
      </div>
    </div>

    <div style={{ height: 46 }} />
    <Reveal delay={off(5.0)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 4,
          color: C.white,
        }}
      >
        THE ONLY PROFESSIONAL CHOICES
      </div>
    </Reveal>
  </AbsoluteFill>
);
