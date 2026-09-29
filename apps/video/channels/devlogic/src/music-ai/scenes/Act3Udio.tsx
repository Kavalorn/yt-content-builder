import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Spectrum, fullSpectrum } from "../../shared/Spectrum";
import { TimeRuler } from "../../shared/TimeRuler";
import { TrackLanes } from "../../shared/TrackLanes";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { N } from "../numbers";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 3 is the only act in the film where the argument is about a *verb*.
   Everything Udio wins, it wins because you can address one rectangle of
   the grid — one lane, one time range — and change only that. So the act
   is carried almost entirely by `TrackLanes`, and the moment the region
   appears is the moment the act makes its point.
   ──────────────────────────────────────────────────────────────────────── */

export const UdioChapter: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ChapterCard
      index="02"
      kicker="The workstation"
      title="UDIO"
      subtitle="block by block, not one click"
      accent={C.udio}
    />
  </AbsoluteFill>
);

/** Sets the surface up before anything happens to it, so the selection in the
 * next scene reads as an edit rather than as a new picture. */
export const Inpainting: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.udio}>
      Inpainting
    </Kicker>
    <div style={{ height: 40 }} />
    <TrackLanes
      title="generated segment"
      lanes={[
        { label: "vocal", accent: C.udio, density: 0.75 },
        { label: "bass", accent: C.udio, density: 0.55 },
        { label: "drums", accent: C.udio, density: 0.85 },
        { label: "synth", accent: C.udio, density: 0.45 },
      ]}
      ruler={["0:00", "0:10", "0:20", "0:30"]}
      width={1420}
      delay={off(0.6)}
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(4.2)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 50,
          letterSpacing: 3,
          color: C.white,
          textAlign: "center",
        }}
      >
        NOBODY GETS A PERFECT TAKE FIRST TRY
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The act's centrepiece. The bad two seconds are selected while the voice is
 * still describing them, the instrument lanes lock, and only then does the
 * region turn over — the gap between select and regenerate is the feature. */
export const RepairTwoSeconds: SceneComponent = () => {
  const frame = useCurrentFrame();
  const locked = frame >= off(7.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 24, marginBottom: 26 }}>
        <Chip delay={off(0.2)} accent={C.gray} size={26}>
          {`${N.inpaintSegment.display} segment`}
        </Chip>
        <Chip delay={off(2.0)} accent={C.udio} size={26}>
          bassline: perfect
        </Chip>
        <Chip delay={off(3.4)} accent={C.danger} size={26}>
          {`vocal: out of key for ${N.inpaintWindow.display}`}
        </Chip>
      </div>

      <TrackLanes
        lanes={[
          { label: "vocal", accent: C.udio, density: 0.75 },
          { label: locked ? "bass · locked" : "bass", accent: C.udio, density: 0.55, muted: locked },
          { label: locked ? "drums · locked" : "drums", accent: C.udio, density: 0.85, muted: locked },
          { label: locked ? "synth · locked" : "synth", accent: C.udio, density: 0.45, muted: locked },
        ]}
        regions={[
          {
            lane: 0,
            from: 0.44,
            to: 0.51,
            label: `${N.inpaintWindow.display} · out of key`,
            accent: C.danger,
            at: off(4.4),
            regenerateAt: off(11.6),
          },
        ]}
        ruler={["0:00", "0:10", "0:20", "0:30"]}
        width={1460}
        delay={off(0.4)}
      />

      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 26 }}>
        {[
          { t: "HIGHLIGHT THE WINDOW", at: 5.2 },
          { t: "LOCK THE INSTRUMENTS", at: 7.6 },
          { t: "REGENERATE THE VOCAL ONLY", at: 11.4 },
        ].map((s) => (
          <div
            key={s.t}
            style={{
              padding: "14px 30px",
              borderRadius: 10,
              border: `1px solid ${C.udio}55`,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 2,
              color: C.udio,
              opacity: interpolate(frame, [off(s.at), off(s.at) + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              boxShadow: frame >= off(s.at) ? glow(C.udio, 0.5) : undefined,
            }}
          >
            {s.t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 3.7 s. The trade, in four words. */
export const PatiencePays: SceneComponent = () => (
  <AbsoluteFill
    style={{ justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 46 }}
  >
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 84,
        letterSpacing: 6,
        color: C.gray,
      }}
    >
      PATIENCE
    </div>
    <div style={{ fontFamily: F.bold, fontSize: 68, color: C.udio }}>→</div>
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 84,
        letterSpacing: 6,
        color: C.udio,
        textShadow: textGlow(C.udio, 1.2),
      }}
    >
      STUDIO-GRADE
    </div>
  </AbsoluteFill>
);

/** The prompt vocabulary, grouped the way the narration groups it. These are
 * the exact strings the voice reads out — nothing invented to fill a row. */
export const TagVocabulary: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.udio}>
      Udio wants micro-labels
    </Kicker>
    <div style={{ height: 50 }} />

    <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 1500 }}>
      {[
        { group: "GENRE MICRO-LABEL", items: ["boom bap", "progressive house", "dubstep"], at: 1.4 },
        { group: "ERA TAG", items: [N.eraTag.display, "analog warmth"], at: 4.6 },
        {
          group: "PRODUCTION STYLE",
          items: ["heavy sidechain compression", "cavernous reverb"],
          at: 8.0,
        },
      ].map((g) => (
        <div key={g.group}>
          <Mono size={21} color={C.gray} style={{ letterSpacing: 5 }}>
            {g.group}
          </Mono>
          <div style={{ height: 16 }} />
          <ChipRow
            items={g.items}
            delay={off(g.at)}
            stagger={14}
            accent={C.udio}
            size={34}
            justify="flex-start"
          />
        </div>
      ))}
    </div>

    <div style={{ height: 52 }} />
    <Reveal delay={off(12.4)} duration={12} y={18}>
      <Mono size={26} color={C.white} style={{ letterSpacing: 4 }}>
        DESCRIBE THE RECORD, NOT THE MOOD
      </Mono>
    </Reveal>
  </AbsoluteFill>
);

/** The pan meters do the whole job — "guitar left, synth right" is a position
 * claim, and a position claim should be drawn as a position. */
export const StereoSeparation: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.udio}>
      Distinct stereo separation
    </Kicker>
    <div style={{ height: 46 }} />
    <TrackLanes
      lanes={[
        { label: "rhythm guitar", accent: C.udio, density: 0.6, pan: -0.82 },
        { label: "lead vocal", accent: C.udio, density: 0.8, pan: 0 },
        { label: "synth", accent: C.udio, density: 0.5, pan: 0.84 },
        { label: "kick + sub", accent: C.udio, density: 0.9, pan: 0 },
      ]}
      width={1480}
      laneHeight={88}
      delay={off(1.2)}
      stagger={18}
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(8.0)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 4,
          color: C.white,
        }}
      >
        YOU CAN HEAR WHERE EVERYTHING IS
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The claim is negative — an absence of bleed — so the picture has to show
 * the gap between the two bands rather than the bands themselves. */
export const LowEnd: SceneComponent = () => {
  const frame = useCurrentFrame();
  const bins = fullSpectrum(44, 5).map((v, i) =>
    i < 8 ? 1 : i >= 8 && i < 14 ? 0.14 : v * 0.8,
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative" }}>
        <Spectrum
          bins={bins}
          accent={C.udio}
          label="LOW-FREQUENCY RESPONSE"
          tag="sub-bass and kick, clean"
          axis={["sub", "low", "mid", "high", "air"]}
          width={1400}
          height={330}
          delay={off(0.3)}
          note="schematic — shape, not measurement"
        />
        <div
          style={{
            position: "absolute",
            top: 44,
            left: 0.19 * 1400,
            width: 0.13 * 1400,
            height: 300,
            border: `2px dashed ${C.udio}`,
            borderRadius: 10,
            background: `${C.udio}0E`,
            opacity: interpolate(frame, [off(4.8), off(6.0)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: -40,
              left: "50%",
              translate: "-50% 0",
              whiteSpace: "nowrap",
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 2,
              color: C.udio,
            }}
          >
            no bleed into the vocals
          </div>
        </div>
      </div>

      <div style={{ height: 66 }} />
      <Mono delay={off(8.4)} size={26} color={C.gray} style={{ letterSpacing: 4 }}>
        THE MOST COMMON FAILURE IN AI GENERATION, ABSENT
      </Mono>
    </AbsoluteFill>
  );
};

/** Udio's own ceiling. Same ruler geometry as act 1's tradeoff scene, so the
 * viewer recognises it as the same axis rather than a new chart. */
export const ContextBreakdown: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      The context window runs out
    </Kicker>
    <div style={{ height: 56 }} />

    <TimeRuler
      seconds={240}
      width={1500}
      height={130}
      accent={C.udio}
      delay={off(0.8)}
      windows={[
        { from: 0, to: 180, color: C.udio, label: "coherent", delay: off(1.2) },
        {
          from: 180,
          to: 240,
          color: C.danger,
          label: "past the window",
          delay: off(4.6),
        },
      ]}
    />

    <div style={{ height: 20 }} />
    <Mono delay={off(4.8)} size={22} color={C.gray} style={{ letterSpacing: 3 }}>
      {`BEYOND ${N.udioDriftPoint.display.toUpperCase()}`}
    </Mono>

    <div style={{ height: 52 }} />
    <div style={{ display: "flex", gap: 30 }}>
      <Chip delay={off(6.0)} accent={C.danger} size={30}>
        forgets the original tempo
      </Chip>
      <Chip delay={off(7.2)} accent={C.danger} size={30}>
        shifts the key signature
      </Chip>
    </div>

    <div style={{ height: 40 }} />
    <Panel delay={off(10.4)} accent={C.udio} width={900} padding={34}>
      <Mono size={26} color={C.white} style={{ letterSpacing: 3 }}>
        FIX: STRICT PROMPT ENFORCEMENT, MANUALLY
      </Mono>
    </Panel>
  </AbsoluteFill>
);
