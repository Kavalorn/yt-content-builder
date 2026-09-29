import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Spectrum, fullSpectrum } from "../../shared/Spectrum";
import { Terminal } from "../../shared/Terminal";
import { TrackLanes } from "../../shared/TrackLanes";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { N } from "../numbers";
import { MINIMAX, SUNO, UDIO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 7 is where the film stops being about how the music sounds and starts
   being about what file you are handed. Every scene is therefore about a
   boundary — mix versus stems, lossy versus uncompressed, encoded versus
   never encoded — and the last of them is the one number in the whole film
   that a listener can verify on their own downloads.
   ──────────────────────────────────────────────────────────────────────── */

export const NotJustAnMp3: SceneComponent = () => {
  const frame = useCurrentFrame();
  const gone = frame >= off(3.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          padding: "26px 54px",
          borderRadius: 14,
          border: `1px solid ${C.gray}44`,
          background: `${C.panel}66`,
          fontFamily: F.mono,
          fontSize: 34,
          letterSpacing: 3,
          color: C.gray,
          textDecoration: gone ? "line-through" : "none",
          opacity: gone ? 0.5 : 1,
        }}
      >
        track.mp3 → upload
      </div>

      <div style={{ height: 46 }} />

      <TrackLanes
        title="what a professional actually needs"
        lanes={[
          { label: "vocal", accent: C.neon, density: 0.75 },
          { label: "bass", accent: C.neon, density: 0.55 },
          { label: "drums", accent: C.neon, density: 0.85 },
          { label: "keys", accent: C.neon, density: 0.45 },
        ]}
        width={1420}
        laneHeight={70}
        delay={off(4.4)}
        stagger={12}
      />

      <div style={{ height: 44 }} />
      <ChipRow
        items={["Ableton", "Logic Pro"]}
        delay={off(8.0)}
        accent={C.gray}
        size={30}
        justify="center"
      />
    </AbsoluteFill>
  );
};

/** The order of operations is the flaw: Suno separates a finished mix rather
 * than never mixing it, so the chain is drawn `lossy`. */
export const SunoStemFeature: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mark platform={SUNO} delay={off(0.2)} size={62} sub="built-in stem separation" />
    <div style={{ height: 50 }} />
    <FlowChain
      nodes={[
        { label: "FINISHED MIX", sub: "already mastered" },
        { label: "PHASE CANCELLATION", sub: "standard algorithm" },
        { label: "VOCAL" },
        { label: "INSTRUMENTAL" },
      ]}
      accent={C.suno}
      lossy
      delay={off(2.6)}
      stagger={20}
      nodeWidth={290}
      compact
    />
    <div style={{ height: 50 }} />
    <Reveal delay={off(7.6)} duration={14} y={20}>
      <Mono size={28} color={C.white} style={{ letterSpacing: 4 }}>
        SEPARATED AFTERWARDS — NOT KEPT APART
      </Mono>
    </Reveal>
  </AbsoluteFill>
);

/** The vocal stem, soloed, with what should not be in it drawn inside it.
 * The snare hits are on a regular grid because that is exactly how you
 * recognise bleed by ear: it keeps time with the drums, not the voice. */
export const SpectralBleed: SceneComponent = () => {
  const frame = useCurrentFrame();
  const ghosts = interpolate(frame, [off(4.6), off(6.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        Spectral bleed
      </Kicker>
      <div style={{ height: 46 }} />

      <div style={{ position: "relative", width: 1400 }}>
        <TrackLanes
          lanes={[{ label: "vocal stem", accent: C.suno, density: 0.8, soloed: true }]}
          width={1400}
          laneHeight={190}
          delay={off(1.0)}
        />
        <div
          style={{
            position: "absolute",
            top: 9,
            left: 166,
            right: 0,
            height: 172,
            display: "flex",
            alignItems: "center",
            opacity: ghosts,
          }}
        >
          {new Array(8).fill(0).map((_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${(i + 0.5) * (100 / 8)}%`,
                width: 26,
                height: 140,
                borderRadius: 4,
                background: `${C.danger}`,
                opacity: 0.45,
                boxShadow: glow(C.danger, 0.7),
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ height: 44 }} />
      <div style={{ display: "flex", gap: 30 }}>
        <Chip delay={off(7.0)} accent={C.danger} size={30}>
          a metallic echo of the snare
        </Chip>
        <Chip delay={off(8.4)} accent={C.danger} size={30}>
          synth still audible
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** Same lane stack as the bleed scene and deliberately empty of ghosts — the
 * comparison is what is missing from the picture. */
export const UdioNativeStems: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mark platform={UDIO} delay={off(0.2)} size={62} sub="native multi-track" />
    <div style={{ height: 44 }} />
    <TrackLanes
      lanes={[
        { label: "vocal", accent: C.udio, density: 0.78 },
        { label: "bass", accent: C.udio, density: 0.55 },
        { label: "drums", accent: C.udio, density: 0.85 },
      ]}
      width={1400}
      laneHeight={78}
      delay={off(1.4)}
      stagger={14}
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(6.4)} duration={14} y={22}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "20px 46px",
          borderRadius: 14,
          border: `2px solid ${C.udio}`,
          boxShadow: glow(C.udio, 1),
        }}
      >
        <Icon name="download" size={40} color={C.udio} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 42,
            letterSpacing: 5,
            color: C.udio,
          }}
        >
          UNCOMPRESSED .WAV
        </div>
      </div>
    </Reveal>
    <div style={{ height: 24 }} />
    <Mono delay={off(9.0)} size={24} color={C.gray} style={{ letterSpacing: 3 }}>
      GENERATED CLOSER TO THE SOURCE
    </Mono>
  </AbsoluteFill>
);

/** Two identical chains, one of which is already lossy before you touch it. */
export const NoCompounding: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <FlowChain
      nodes={[
        { label: "MP3", sub: "already compressed" },
        { label: "YOUR EQ" },
        { label: "YOUR COMPRESSOR" },
      ]}
      accent={C.gray}
      lossy
      delay={off(0.3)}
      stagger={16}
      nodeWidth={300}
      compact
    />
    <div style={{ height: 60 }} />
    <FlowChain
      nodes={[
        { label: "WAV", sub: "untouched" },
        { label: "YOUR EQ" },
        { label: "YOUR COMPRESSOR" },
      ]}
      accent={C.udio}
      delay={off(2.8)}
      stagger={16}
      nodeWidth={300}
      compact
    />
    <div style={{ height: 56 }} />
    <Reveal delay={off(4.8)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 48,
          letterSpacing: 4,
          color: C.white,
        }}
      >
        DO NOT COMPOUND THE DAMAGE
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** MiniMax's answer skips the problem instead of solving it: ask for the
 * layers at request time and there is nothing to separate later. */
export const LayersFromTheApi: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Terminal
      title="POST /v1/music"
      accent={C.minimax}
      width={1180}
      fontSize={30}
      delay={off(0.4)}
      typeAt={off(1.0)}
      cps={26}
      promptSymbol=""
      lines={[
        "{",
        '  "prompt": "cinematic orchestral bed",',
        '  "stems": ["strings", "brass", "percussion"],',
        '  "format": "wav"',
        "}",
      ]}
    />
    <div style={{ height: 50 }} />
    <Reveal delay={off(8.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 3,
          color: C.minimax,
          textShadow: textGlow(C.minimax, 1),
          textAlign: "center",
        }}
      >
        NO SEPARATION STEP TO GET WRONG
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The strongest single frame in the act: the same axis twice, and one of them
 * simply stops. Everything past the shelf is drawn as absence, in grey — the
 * content was never encoded, so marking it red would be the wrong claim. */
export const TheShelf: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Spectrum
      bins={fullSpectrum(48, 4)}
      accent={C.minimax}
      label={`MINIMAX · ${N.miniMaxSampleRate.display}`}
      tag="no high-frequency cutoff"
      axis={["low", "mid", "high", "air"]}
      width={1420}
      height={230}
      delay={off(0.4)}
    />
    <div style={{ height: 40 }} />
    <Spectrum
      bins={fullSpectrum(48, 4)}
      accent={C.suno}
      label="SUNO"
      tag={`hard shelf at ${N.sunoShelf.display}`}
      cutoff={0.68}
      cutoffLabel={N.sunoShelf.display}
      axis={["low", "mid", "high", "air"]}
      width={1420}
      height={230}
      delay={off(6.2)}
      note="schematic — shape, not measurement"
    />
    <div style={{ height: 34 }} />
    <div style={{ display: "flex", gap: 30 }}>
      <Chip delay={off(13.0)} accent={C.danger} size={30}>
        saves bandwidth
      </Chip>
      <Chip delay={off(14.2)} accent={C.danger} size={30}>
        costs you the air
      </Chip>
    </div>
  </AbsoluteFill>
);

export const PostProdVerdict: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono delay={off(0.2)} size={22} color={C.gray} style={{ letterSpacing: 5 }}>
      POST-PRODUCTION VIABILITY
    </Mono>
    <div style={{ height: 46 }} />
    <div style={{ display: "flex", gap: 80, alignItems: "center" }}>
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
        <Mark platform={UDIO} delay={off(0.8)} size={72} />
        <Mark platform={MINIMAX} delay={off(1.6)} size={72} />
      </div>
      <Mark platform={SUNO} delay={off(2.6)} size={72} dim sub="fidelity not there yet" />
    </div>
    <div style={{ height: 46 }} />
    <ChipRow
      items={["clean stems", "uncompressed files", "full bandwidth"]}
      delay={off(4.0)}
      accent={C.neon}
      size={30}
      justify="center"
    />
  </AbsoluteFill>
);
