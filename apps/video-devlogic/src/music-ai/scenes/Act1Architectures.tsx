import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { ENV, Envelope } from "../../shared/Envelope";
import { FlowChain } from "../../shared/FlowChain";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { TimeRuler } from "../../shared/TimeRuler";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { MINIMAX, SUNO, UDIO } from "../platforms";
import { N } from "../numbers";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   The film's whole argument in one frame: one prompt goes in, three
   different shapes come out. The three accents are established here and
   never reassigned, so from act 2 onward a colour alone identifies a
   platform and no chart in the remaining seventeen minutes needs a legend.
   ──────────────────────────────────────────────────────────────────────── */

const PROMPT = "melancholic synth ballad, female vocal, 90 BPM";

export const ColdOpen: SceneComponent = () => {
  const frame = useCurrentFrame();

  const rows = [
    { p: SUNO, env: ENV.squashed, tag: "loud, structured", at: 3.0 },
    { p: UDIO, env: ENV.song, tag: "wide, detailed", at: 4.4 },
    { p: MINIMAX, env: ENV.dynamic, tag: "open, literal", at: 5.8 },
  ];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "70px 110px",
      }}
    >
      {/* One prompt. The point of the scene is that it never changes. */}
      <Reveal delay={off(0.2)} duration={14} y={-18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "18px 34px",
            borderRadius: 999,
            border: `1px solid ${C.gray}33`,
            background: `${C.panel}66`,
          }}
        >
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 4,
              color: C.gray,
            }}
          >
            ONE PROMPT
          </span>
          <span
            style={{
              fontFamily: F.regular,
              fontSize: 27,
              color: C.white,
            }}
          >
            “{PROMPT}”
          </span>
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {rows.map((r) => (
          <Reveal key={r.p.name} delay={off(r.at)} duration={14} x={-26}>
            <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
              <div
                style={{
                  width: 210,
                  textAlign: "right",
                  fontFamily: F.bold,
                  fontSize: 40,
                  letterSpacing: 3,
                  color: r.p.accent,
                  textShadow: textGlow(r.p.accent, 0.9),
                }}
              >
                {r.p.name}
              </div>
              <Envelope
                points={[...r.env]}
                accent={r.p.accent}
                tag={r.tag}
                width={1080}
                height={150}
                delay={off(r.at)}
                drawDuration={26}
              />
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 42 }} />

      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          letterSpacing: 8,
          color: C.white,
          opacity: interpolate(frame, [off(7.6), off(8.4)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        THREE ARCHITECTURES
      </div>
    </AbsoluteFill>
  );
};

/** 2.9 s. One punch: the mental model most people still carry, deleted. */
export const NotMidi: SceneComponent = () => {
  const frame = useCurrentFrame();
  const kill = interpolate(frame, [off(0.9), off(1.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // A piano roll: fixed grid, quantised blocks, no timbre. It is what the
  // narration says these engines are *not*, so it is drawn grey from the
  // first frame and never gets an accent.
  const notes = [
    [0, 2, 3],
    [3, 2, 5],
    [6, 3, 1],
    [9, 2, 4],
    [12, 4, 2],
    [17, 3, 6],
    [21, 2, 0],
    [24, 5, 3],
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative" }}>
        {/* The roll itself dims out; the verdict on top of it does not. */}
        <svg width={1160} height={340} style={{ opacity: 1 - kill * 0.72 }}>
          {new Array(9).fill(0).map((_, r) => (
            <line
              key={`h${r}`}
              x1={0}
              y1={r * 42}
              x2={1160}
              y2={r * 42}
              stroke={`${C.gray}33`}
            />
          ))}
          {new Array(30).fill(0).map((_, c) => (
            <line
              key={`v${c}`}
              x1={c * 38}
              y1={0}
              x2={c * 38}
              y2={340}
              stroke={c % 4 === 0 ? `${C.gray}33` : `${C.gray}14`}
            />
          ))}
          {notes.map(([x, w, row], i) => (
            <rect
              key={i}
              x={x * 38 + 3}
              y={row * 42 + 8}
              width={w * 38 - 6}
              height={26}
              rx={4}
              fill={`${C.gray}99`}
              opacity={interpolate(frame, [i * 2, i * 2 + 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              padding: "18px 46px",
              borderRadius: 14,
              background: `${C.bg}e6`,
              fontFamily: F.bold,
              fontSize: 96,
              letterSpacing: 12,
              color: C.white,
              textShadow: textGlow(C.danger, 1.4),
              opacity: kill,
            }}
          >
            NOT MIDI
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** No invented figure: the voice says "millions of hours", so the screen says
 * words, and the *density* carries the scale instead of a counter. */
export const TrainedOn: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 10,
          padding: "0 80px",
        }}
      >
        {new Array(9).fill(0).map((_, row) => (
          <div key={row} style={{ display: "flex", gap: 4 }}>
            {new Array(96).fill(0).map((_, i) => {
              const n =
                Math.abs(
                  Math.sin((i + 1) * 12.9898 + row * 7.13) * 43758.5453,
                ) % 1;
              const at = off(0.4) + (row * 96 + i) * 0.055;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: 6 + n * 46,
                    borderRadius: 2,
                    background: C.teal,
                    opacity:
                      0.5 *
                      interpolate(frame, [at, at + 6], [0, 1], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      }),
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div
        style={{
          position: "relative",
          textAlign: "center",
          padding: "44px 70px",
          borderRadius: 20,
          background: `${C.bg}dd`,
          border: `1px solid ${C.neon}33`,
          boxShadow: glow(C.neon, 0.7),
          opacity: interpolate(frame, [off(1.2), off(2.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 104,
            letterSpacing: 6,
            color: C.white,
          }}
        >
          MILLIONS OF HOURS
        </div>
        <div style={{ height: 18 }} />
        <ChipRow
          items={["autoregressive", "diffusion", "hybrid acoustic"]}
          delay={off(3.6)}
          stagger={16}
          accent={C.neon}
          size={26}
          justify="center"
        />
      </div>
    </AbsoluteFill>
  );
};

/** Suno as a language model: the prompt is read for meaning, then the track is
 * emitted one audio token at a time. The cursor never goes back — that is the
 * property the rest of act 2 keeps paying for. */
export const SunoIsLanguage: SceneComponent = () => {
  const frame = useCurrentFrame();
  const tokens = 30;
  const head = interpolate(frame, [off(4.2), off(11.4)], [0, tokens], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mark platform={SUNO} sub="autoregressive" delay={off(0.2)} size={92} />
      <div style={{ height: 46 }} />

      <Reveal delay={off(1.4)} duration={14} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            fontFamily: F.mono,
            fontSize: 26,
            color: C.gray,
          }}
        >
          <span style={{ color: C.white }}>“{PROMPT}”</span>
          <span style={{ color: C.suno, fontSize: 34 }}>→</span>
          <span style={{ color: C.suno, letterSpacing: 3 }}>SEMANTIC MEANING</span>
        </div>
      </Reveal>

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", gap: 7, alignItems: "flex-end" }}>
        {new Array(tokens).fill(0).map((_, i) => {
          const emitted = i < head;
          const isHead = i === Math.floor(head);
          const n =
            Math.abs(Math.sin((i + 1) * 91.7 + 3.3) * 43758.5453) % 1;
          return (
            <div
              key={i}
              style={{
                width: 34,
                height: emitted ? 40 + n * 80 : 20,
                borderRadius: 5,
                background: emitted ? C.suno : C.panel,
                border: emitted ? "none" : `1px solid ${C.gray}33`,
                opacity: emitted ? 0.9 : 0.7,
                boxShadow: isHead ? glow(C.suno, 1.4) : undefined,
              }}
            />
          );
        })}
      </div>

      <div style={{ height: 26 }} />
      <Mono delay={off(5.0)} size={22} color={C.gray} style={{ letterSpacing: 4 }}>
        PREDICT THE NEXT AUDIO TOKEN
      </Mono>
    </AbsoluteFill>
  );
};

/** Structure comes out of the model, not out of the operator. */
export const StructureNative: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.suno}>
      Song structure, natively
    </Kicker>
    <div style={{ height: 46 }} />
    <FlowChain
      nodes={[
        { label: "INTRO" },
        { label: "VERSE" },
        { label: "PRE-CHORUS" },
        { label: "CHORUS" },
      ]}
      accent={C.suno}
      delay={off(1.0)}
      stagger={22}
      nodeWidth={250}
    />
    <div style={{ height: 52 }} />
    <Reveal delay={off(6.2)} duration={12} y={18}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 44,
          letterSpacing: 5,
          color: C.white,
        }}
      >
        NO MANUAL INTERVENTION
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** Diffusion drawn as what it is: noise that stops being noise. The bars keep
 * their positions the whole way through — nothing travels, the same field
 * simply resolves, which is the honest picture of denoising. */
export const UdioIsDiffusion: SceneComponent = () => {
  const frame = useCurrentFrame();
  const bars = 74;
  const resolve = interpolate(frame, [off(3.2), off(9.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mark platform={UDIO} sub="diffusion" delay={off(0.2)} size={92} />
      <div style={{ height: 50 }} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          height: 260,
          width: 1360,
        }}
      >
        {new Array(bars).fill(0).map((_, i) => {
          const pos = i / (bars - 1);
          // Target shape: a clean, musical envelope.
          const target = 0.32 + Math.sin(pos * Math.PI * 2.2) * 0.28 + pos * 0.18;
          // Noise seeded per bar and per step, stepped rather than smooth so
          // the field visibly *iterates* instead of sliding.
          const step = Math.floor(resolve * 9);
          const n =
            Math.abs(Math.sin((i + 1) * 43.7 + step * 17.3) * 43758.5453) % 1;
          const v = target * resolve + n * (1 - resolve);
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: `${Math.max(4, v * 100)}%`,
                borderRadius: 3,
                background: C.udio,
                opacity: 0.35 + resolve * 0.6,
              }}
            />
          );
        })}
      </div>

      <div style={{ height: 34 }} />
      <div style={{ display: "flex", gap: 26 }}>
        <Chip delay={off(3.4)} accent={C.gray}>
          audio noise
        </Chip>
        <Chip delay={off(6.6)} accent={C.udio} solid>
          high-fidelity waveform
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** What diffusion buys and what it costs, side by side, plus the four-minute
 * horizon the narration names. */
export const DiffusionTradeoff: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
      <Panel delay={off(0.3)} accent={C.udio} active width={640} padding={44}>
        <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
          BUYS YOU
        </Mono>
        <div style={{ height: 24 }} />
        <ChipRow
          items={["texture", "stereo width", "mixing quality"]}
          delay={off(0.8)}
          stagger={16}
          accent={C.udio}
          size={30}
          justify="flex-start"
        />
      </Panel>
      <Panel delay={off(3.4)} accent={C.danger} width={640} padding={44}>
        <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
          COSTS YOU
        </Mono>
        <div style={{ height: 24 }} />
        <ChipRow
          items={["compute time", "long-term coherence"]}
          delay={off(3.9)}
          stagger={16}
          accent={C.danger}
          size={30}
          justify="flex-start"
        />
      </Panel>
    </div>

    <div style={{ height: 60 }} />

    <TimeRuler
      seconds={240}
      width={1400}
      height={110}
      accent={C.udio}
      delay={off(7.4)}
      windows={[
        {
          from: 0,
          to: 150,
          color: C.udio,
          label: "holds together",
          delay: off(7.8),
        },
        {
          from: 150,
          to: 240,
          color: C.danger,
          label: "structure wanders",
          delay: off(9.6),
        },
      ]}
    />
    <div style={{ height: 14 }} />
    <Mono delay={off(9.8)} size={19} color={C.gray} style={{ letterSpacing: 3 }}>
      {`OVER A ${N.udioCoherenceLimit.display.toUpperCase()} TRACK`}
    </Mono>
  </AbsoluteFill>
);

/** MiniMax does not start from a sentence. It starts from a file, and it
 * measures it. The three measurements are the whole architecture. */
export const MiniMaxHybrid: SceneComponent = () => {
  const frame = useCurrentFrame();
  const measures = [
    { k: "PITCH", at: 7.6 },
    { k: "TEMPO", at: 8.6 },
    { k: "SPECTRUM", at: 9.6 },
  ];
  const grid = interpolate(frame, [off(12.0), off(14.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mark
        platform={MINIMAX}
        sub="hybrid · reference-driven"
        delay={off(0.2)}
        size={92}
      />
      <div style={{ height: 46 }} />

      <FlowChain
        nodes={[
          { label: "REFERENCE", sub: "your audio file" },
          { label: "ANALYSE", sub: "pitch · tempo · spectrum" },
          { label: "MATHEMATICAL GRID" },
          { label: "NEW AUDIO", sub: "mapped onto it" },
        ]}
        accent={C.minimax}
        delay={off(4.0)}
        stagger={22}
        nodeWidth={280}
        compact
      />

      <div style={{ height: 48 }} />

      <div style={{ display: "flex", gap: 30 }}>
        {measures.map((m) => (
          <Reveal key={m.k} delay={off(m.at)} duration={12} y={18}>
            <div
              style={{
                padding: "16px 40px",
                borderRadius: 12,
                border: `1px solid ${C.minimax}44`,
                background: `${C.minimax}12`,
                fontFamily: F.mono,
                fontSize: 26,
                letterSpacing: 4,
                color: C.minimax,
              }}
            >
              {m.k}
            </div>
          </Reveal>
        ))}
      </div>

      {/* The grid itself, drawn once the word lands. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: grid * 0.5,
          backgroundImage: `linear-gradient(${C.minimax}22 1px, transparent 1px), linear-gradient(90deg, ${C.minimax}22 1px, transparent 1px)`,
          backgroundSize: "56px 56px",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** Act 1 lands the sentence the whole film is organised around. These three
 * words are the index the viewer carries into the next sixteen minutes. */
export const ThreeRoles: SceneComponent = () => {
  const roles = [
    { p: SUNO, role: "AUTONOMOUS\nSONGWRITER", at: 1.2 },
    { p: UDIO, role: "DIGITAL AUDIO\nWORKSTATION", at: 3.6 },
    { p: MINIMAX, role: "ALGORITHMIC AUDIO\nPROCESSOR", at: 6.0 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 70, alignItems: "stretch" }}>
        {roles.map((r) => (
          <Reveal key={r.p.name} delay={off(r.at)} duration={16} y={30}>
            <div
              style={{
                width: 470,
                padding: "48px 34px",
                borderRadius: 22,
                border: `1px solid ${r.p.accent}44`,
                background: `${r.p.accent}0E`,
                boxShadow: glow(r.p.accent, 0.7),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 30,
              }}
            >
              <Mark platform={r.p} delay={off(r.at)} size={78} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 38,
                  lineHeight: 1.25,
                  letterSpacing: 2,
                  textAlign: "center",
                  color: r.p.accent,
                  whiteSpace: "pre-line",
                  textShadow: textGlow(r.p.accent, 0.8),
                }}
              >
                {r.role}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};
