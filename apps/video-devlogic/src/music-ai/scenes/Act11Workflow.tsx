import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Reveal } from "../../shared/Reveal";
import { TrackLanes } from "../../shared/TrackLanes";
import { Mono } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { N } from "../numbers";
import { ALL, MINIMAX, SUNO, UDIO, type Platform } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   The payoff act. Every scene here is a step, every step is owned by one
   platform, and each one is drawn in that platform's accent — so the chain
   is legible as a chain of *colours* before any of the labels are read. It
   only works because acts 1–10 never once reassigned a hue.
   ──────────────────────────────────────────────────────────────────────── */

/** Step number plus owning platform, identical on every step scene so the
 * five of them read as one sequence rather than five separate slides. */
const Step: React.FC<{
  n: string;
  /** Omitted for step 4, which no engine performs — the DAW is yours. */
  platform?: Platform;
  accent?: string;
  /** Stands in for the mark when there is no platform. */
  owner?: string;
  title: string;
  delay: number;
}> = ({ n, platform, accent: accentProp, owner, title, delay }) => {
  const accent = platform?.accent ?? accentProp ?? C.white;
  return (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 34,
      marginBottom: 44,
    }}
  >
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 110,
        lineHeight: 1,
        color: "transparent",
        WebkitTextStroke: `2px ${accent}`,
      }}
    >
      {n}
    </div>
    <div>
      {platform ? (
        <Mark platform={platform} delay={delay} size={54} />
      ) : (
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 30,
            letterSpacing: 4,
            color: accent,
          }}
        >
          {owner}
        </div>
      )}
    </div>
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 46,
        letterSpacing: 3,
        color: C.white,
      }}
    >
      {title}
    </div>
  </div>
  );
};

export const DontPickOne: SceneComponent = () => {
  const frame = useCurrentFrame();
  const flip = frame >= off(5.2);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 100 }}>
        {ALL.map((p, i) => (
          <Mark key={p.name} platform={p} delay={off(0.6 + i * 0.6)} size={96} />
        ))}
      </div>
      <div style={{ height: 66 }} />
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 64,
          letterSpacing: 6,
          color: C.gray,
          textDecoration: "line-through",
          opacity: flip ? 0.4 : 1,
        }}
      >
        PICK THE BEST ONE
      </div>
      {flip ? (
        <>
          <div style={{ height: 34 }} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 76,
              letterSpacing: 6,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.2),
            }}
          >
            USE ALL THREE
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** The map, shown once before it is walked. The nodes are ghosted so the five
 * step scenes that follow feel like they are filling something in. */
export const HybridApproach: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono delay={off(0.2)} size={24} color={C.gray} style={{ letterSpacing: 5 }}>
      THE MODERN WORKFLOW
    </Mono>
    <div style={{ height: 54 }} />
    <FlowChain
      nodes={[
        { label: "HOOK", sub: "Suno", accent: C.suno },
        { label: "ACAPELLA", sub: "stem split", accent: C.suno },
        { label: "BED", sub: "MiniMax", accent: C.minimax },
        { label: "MIX", sub: "your DAW", accent: C.white },
        { label: "REPAIR", sub: "Udio", accent: C.udio },
      ]}
      delay={off(1.6)}
      stagger={20}
      nodeWidth={250}
      compact
    />
    <div style={{ height: 56 }} />
    <Reveal delay={off(5.8)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 44,
          letterSpacing: 4,
          color: C.white,
        }}
      >
        ONE FLAWLESS PRODUCT, THREE ENGINES
      </div>
    </Reveal>
  </AbsoluteFill>
);

export const StepHook: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Step n="01" platform={SUNO} title="THE CORE MELODY AND VOCAL HOOK" delay={off(0.3)} />
    <Waveform width={1400} height={250} color={C.suno} amplitude={0.95} />
    <div style={{ height: 44 }} />
    <Reveal delay={off(5.0)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 3,
          color: C.suno,
          textShadow: textGlow(C.suno, 1),
        }}
      >
        CATCHY, EMOTIONAL, UNMATCHED
      </div>
    </Reveal>
  </AbsoluteFill>
);

export const StepExtract: SceneComponent = () => {
  const frame = useCurrentFrame();
  const solo = frame >= off(3.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Step n="02" platform={SUNO} title="EXTRACT THE ACAPELLA" delay={off(0.3)} />
      <TrackLanes
        lanes={[
          { label: "vocal", accent: C.suno, density: 0.8, soloed: solo },
          { label: "instrumental", accent: C.suno, density: 0.6, muted: solo },
          { label: "drums", accent: C.suno, density: 0.85, muted: solo },
        ]}
        width={1420}
        laneHeight={84}
        delay={off(0.8)}
        stagger={12}
      />
      <div style={{ height: 46 }} />
      <Mono delay={off(5.0)} size={26} color={C.white} style={{ letterSpacing: 4 }}>
        A HIGH-END STEM SEPARATOR, NOT THE BUILT-IN ONE
      </Mono>
    </AbsoluteFill>
  );
};

/** The two inputs are visible on the same clock before the bed appears, which
 * is the only way to show that the bed was built to match rather than found. */
export const StepBed: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Step n="03" platform={MINIMAX} title="A PRISTINE INSTRUMENTAL BED" delay={off(0.3)} />

    <div style={{ display: "flex", gap: 30, marginBottom: 30 }}>
      <Chip delay={off(0.9)} accent={C.suno} size={28}>
        your vocal stem
      </Chip>
      <Chip delay={off(2.2)} accent={C.white} size={28}>
        your chord progression
      </Chip>
    </div>

    <TrackLanes
      lanes={[
        { label: "vocal (Suno)", accent: C.suno, density: 0.8 },
        { label: "strings", accent: C.minimax, density: 0.6 },
        { label: "piano", accent: C.minimax, density: 0.5 },
        { label: "upright bass", accent: C.minimax, density: 0.45 },
      ]}
      width={1420}
      laneHeight={72}
      delay={off(5.4)}
      stagger={24}
    />

    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 28 }}>
      <Chip delay={off(11.0)} accent={C.minimax} size={28}>
        uncompressed
      </Chip>
      <Chip delay={off(12.0)} accent={C.minimax} size={28}>
        locked to your tempo
      </Chip>
    </div>
  </AbsoluteFill>
);

/** The one step no model performs. Deliberately drawn in white — this is the
 * part of the workflow that is still yours. */
export const StepMix: SceneComponent = () => {
  const frame = useCurrentFrame();
  const strips = [
    { label: "VOCAL", accent: C.suno, level: 0.78 },
    { label: "STRINGS", accent: C.minimax, level: 0.55 },
    { label: "PIANO", accent: C.minimax, level: 0.62 },
    { label: "BASS", accent: C.minimax, level: 0.7 },
    { label: "BUS", accent: C.white, level: 0.85 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Step n="04" owner="YOUR DAW" accent={C.white} title="TRADITIONAL MIXING" delay={off(0.3)} />

      <div style={{ display: "flex", gap: 60 }}>
        {strips.map((s, i) => {
          const at = off(1.0 + i * 0.5);
          const ride = interpolate(frame, [at, at + 24], [0, s.level], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <div
              key={s.label}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}
            >
              <div
                style={{
                  width: 20,
                  height: 300,
                  borderRadius: 10,
                  background: `${C.panel}`,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: -14,
                    bottom: `calc(${ride * 100}% - 14px)`,
                    width: 48,
                    height: 28,
                    borderRadius: 6,
                    background: s.accent,
                    boxShadow: glow(s.accent, 0.8),
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 2,
                  color: s.accent,
                }}
              >
                {s.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Closes the loop opened in act 3: the same region mechanic, now applied to a
 * mix the viewer has watched being assembled. */
export const StepRepair: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Step n="05" platform={UDIO} title="SURGICAL REPAIR" delay={off(0.3)} />

    <TrackLanes
      lanes={[{ label: "final mix", accent: C.udio, density: 0.8 }]}
      regions={[
        {
          lane: 0,
          from: 0.3,
          to: 0.37,
          label: `${N.repairWindow.display} · awkward fill`,
          accent: C.danger,
          at: off(3.0),
          regenerateAt: off(8.0),
        },
        {
          lane: 0,
          from: 0.66,
          to: 0.73,
          label: `${N.repairWindow.display} · transition`,
          accent: C.danger,
          at: off(4.4),
          regenerateAt: off(8.6),
        },
      ]}
      ruler={["0:00", "1:00", "2:00", "3:00"]}
      width={1440}
      laneHeight={190}
      delay={off(0.8)}
    />

    <div style={{ height: 50 }} />
    <Reveal delay={off(9.0)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 44,
          letterSpacing: 3,
          color: C.udio,
          textShadow: textGlow(C.udio, 1),
        }}
      >
        REPAIRED AND MASTERED IN PLACE
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The whole argument of the film, as one row of three colours. */
export const WholeChain: SceneComponent = () => {
  const roles = [
    { p: SUNO, what: "VOCAL EMOTION", at: 1.0 },
    { p: MINIMAX, what: "ACOUSTIC FIDELITY\nSTRUCTURAL CONTROL", at: 3.4 },
    { p: UDIO, what: "SURGICAL EDITING\nELECTRONIC TEXTURE", at: 5.8 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60 }}>
        {roles.map((r) => (
          <Reveal key={r.p.name} delay={off(r.at)} duration={16} y={28}>
            <div
              style={{
                width: 450,
                height: 340,
                padding: "44px 30px",
                borderRadius: 22,
                border: `1px solid ${r.p.accent}55`,
                background: `${r.p.accent}0E`,
                boxShadow: glow(r.p.accent, 0.8),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 30,
              }}
            >
              <Mark platform={r.p} delay={off(r.at)} size={70} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  lineHeight: 1.3,
                  letterSpacing: 2,
                  textAlign: "center",
                  color: r.p.accent,
                  whiteSpace: "pre-line",
                }}
              >
                {r.what}
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 62 }} />
      <Reveal delay={off(11.0)} duration={16} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 60,
            letterSpacing: 5,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          STUDIO-GRADE, BY COMPOSITION
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
