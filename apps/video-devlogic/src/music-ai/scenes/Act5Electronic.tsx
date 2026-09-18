import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { Envelope } from "../../shared/Envelope";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { ScoreGrid } from "../../shared/ScoreGrid";
import { Spectrum, fullSpectrum } from "../../shared/Spectrum";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { N } from "../numbers";
import { COLUMNS, SUNO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Acts 5 and 6 are the same act run twice with the winner swapped, and they
   are built to look identical on purpose: same grid, same row order, same
   column order. The viewer should notice that the second one is the first
   one inverted — that is the film's central finding, delivered as layout
   rather than as a sentence.
   ──────────────────────────────────────────────────────────────────────── */

export const GenreDemands: SceneComponent = () => {
  const demands: { icon: IconName; label: string; at: number }[] = [
    { icon: "bolt", label: "HEAVY TRANSIENT\nRESPONSE", at: 3.4 },
    { icon: "layers", label: "DEEP SUB-BASS\nREPRODUCTION", at: 5.2 },
    { icon: "clock", label: "PRECISE RHYTHMIC\nTIMING", at: 7.0 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow
        items={["electronic dance music", "hip hop"]}
        delay={off(0.3)}
        accent={C.white}
        size={38}
        justify="center"
      />
      <div style={{ height: 20 }} />
      <Mono delay={off(2.4)} size={22} color={C.gray} style={{ letterSpacing: 5 }}>
        WHAT THESE GENRES ACTUALLY DEMAND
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

/** 3.1 s. The verdict is the grid — the whole act after this is the working
 * out. Rows are in the same order as the three cards that just left. */
export const UndisputedWinner: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ScoreGrid
      columns={COLUMNS}
      rows={[
        { label: "Heavy transient response", scores: [2, 3, 1] },
        { label: "Deep sub-bass reproduction", scores: [1, 3, 1] },
        { label: "Precise rhythmic timing", scores: [1, 3, 1] },
      ]}
      delay={0}
      stagger={7}
      focus={1}
      focusAt={off(1.6)}
      width={1300}
      note="judgements from this video's listening notes — not a benchmark"
    />
  </AbsoluteFill>
);

/** Build and drop, drawn as the one envelope shape every one of these tracks
 * has. Nothing else in the film uses this silhouette, so it reads instantly. */
export const BuildAndDrop: SceneComponent = () => {
  const build = [
    0.18, 0.2, 0.24, 0.28, 0.33, 0.39, 0.46, 0.54, 0.63, 0.72, 0.8, 0.86, 0.9,
    0.34, 0.06, 0.98, 0.95, 0.97, 0.94, 0.96, 0.93, 0.5,
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.udio}>
        The build-up and the drop
      </Kicker>
      <div style={{ height: 46 }} />
      <Envelope
        points={build}
        accent={C.udio}
        width={1480}
        height={280}
        delay={off(0.8)}
        drawDuration={80}
      />
      <div style={{ height: 40 }} />
      <ChipRow
        items={["techno", "progressive house", "dubstep"]}
        delay={off(4.4)}
        accent={C.udio}
        size={32}
        justify="center"
      />
    </AbsoluteFill>
  );
};

/**
 * Sidechain drawn as cause and effect on one clock: every kick impulse has a
 * dip in the bass directly under it. Two separate `Envelope`s could not say
 * this — the claim is the vertical alignment between them.
 */
export const Sidechain: SceneComponent = () => {
  const frame = useCurrentFrame();
  const beats = 8;
  const w = 1420;
  const reveal = interpolate(frame, [off(1.0), off(6.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.udio}>
        Sidechain compression, generated natively
      </Kicker>
      <div style={{ height: 50 }} />

      <svg width={w} height={340}>
        {/* kick impulses */}
        {new Array(beats).fill(0).map((_, i) => {
          const x = (i + 0.5) * (w / beats);
          const on = i / beats < reveal;
          return (
            <g key={i} opacity={on ? 1 : 0}>
              <rect x={x - 5} y={20} width={10} height={90} rx={4} fill={C.white} />
              <line
                x1={x}
                y1={110}
                x2={x}
                y2={200}
                stroke={`${C.white}44`}
                strokeDasharray="5 6"
              />
            </g>
          );
        })}

        {/* bass envelope that ducks under every kick */}
        <path
          d={new Array(beats * 12 + 1)
            .fill(0)
            .map((_, i) => {
              const t = i / (beats * 12);
              const x = t * w;
              // Phase is measured from the kick, which sits at (i + 0.5) /
              // beats — without the half-beat shift the dips land between the
              // kicks and the scene claims the opposite of what it means.
              const phase = (t * beats - 0.5 + 1) % 1;
              const duck = Math.min(1, Math.pow(phase, 0.45));
              const y = 320 - duck * 110;
              return `${i === 0 ? "M" : "L"}${x},${y}`;
            })
            .join(" ")}
          stroke={C.udio}
          strokeWidth={5}
          fill="none"
          strokeDasharray={w * 1.6}
          strokeDashoffset={w * 1.6 * (1 - reveal)}
          style={{ filter: `drop-shadow(0 0 12px ${C.udio}88)` }}
        />
        <text x={4} y={16} fill={C.gray} fontFamily={F.mono} fontSize={19}>
          KICK
        </text>
        <text x={4} y={338} fill={C.udio} fontFamily={F.mono} fontSize={19}>
          BASS
        </text>
      </svg>

      <div style={{ height: 54 }} />
      <Reveal delay={off(7.0)} duration={12} y={18}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            letterSpacing: 4,
            color: C.udio,
            textShadow: textGlow(C.udio, 1),
          }}
        >
          THAT SIGNATURE CLUB BOUNCE
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The 808 slide is a pitch move, so it is drawn on a pitch axis; the rap flow
 * is a timing claim, so it is drawn locked to a grid. */
export const EightOhEight: SceneComponent = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [off(0.8), off(3.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
        <div>
          <Mono size={21} color={C.gray} style={{ letterSpacing: 4 }}>
            808 BASS SLIDE
          </Mono>
          <div style={{ height: 14 }} />
          <svg width={620} height={230}>
            <rect width={620} height={230} rx={10} fill={`${C.panel}55`} />
            {[0, 1, 2, 3].map((r) => (
              <line
                key={r}
                x1={0}
                y1={40 + r * 50}
                x2={620}
                y2={40 + r * 50}
                stroke={`${C.gray}22`}
              />
            ))}
            <path
              d="M40,60 L200,60 Q260,60 300,140 L560,140"
              stroke={C.udio}
              strokeWidth={16}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={620}
              strokeDashoffset={620 * (1 - draw)}
              style={{ filter: `drop-shadow(0 0 16px ${C.udio}aa)` }}
            />
          </svg>
        </div>

        <div>
          <Mono size={21} color={C.gray} style={{ letterSpacing: 4 }}>
            VOCAL FLOW
          </Mono>
          <div style={{ height: 14 }} />
          <svg width={620} height={230}>
            <rect width={620} height={230} rx={10} fill={`${C.panel}55`} />
            {new Array(17).fill(0).map((_, i) => (
              <line
                key={i}
                x1={20 + i * 36}
                y1={12}
                x2={20 + i * 36}
                y2={218}
                stroke={i % 4 === 0 ? `${C.gray}44` : `${C.gray}1a`}
              />
            ))}
            {[0, 2, 3, 5, 7, 8, 10, 12, 13, 15].map((i, k) => (
              <rect
                key={i}
                x={20 + i * 36 + 3}
                y={95}
                width={30}
                height={44}
                rx={5}
                fill={C.udio}
                opacity={interpolate(
                  frame,
                  [off(4.4) + k * 3, off(4.4) + k * 3 + 6],
                  [0, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                )}
              />
            ))}
          </svg>
        </div>
      </div>

      <div style={{ height: 46 }} />
      <Reveal delay={off(6.6)} duration={12} y={18}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 44,
            letterSpacing: 4,
            color: C.white,
          }}
        >
          SURGICALLY LOCKED TO THE GRID
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Suno's two failures in these genres, in the order the voice gives them:
 * a frequency problem, then a timing problem. */
export const MuddyLowEnd: SceneComponent = () => {
  const frame = useCurrentFrame();
  const bins = fullSpectrum(44, 2).map((v, i) => (i < 13 ? 1 : v * 0.7));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mark platform={SUNO} delay={off(0.2)} size={58} sub="adequate, not good" />
      <div style={{ height: 34 }} />

      <Spectrum
        bins={bins}
        accent={C.suno}
        tag="kick and bassline, not separated"
        axis={["sub", "low", "mid", "high", "air"]}
        ghost={{ from: 0, to: 0.3, label: "muddy low end", at: off(4.6) }}
        width={1320}
        height={250}
        delay={off(1.6)}
        note="schematic — shape, not measurement"
      />

      <div style={{ height: 40 }} />

      <div
        style={{
          opacity: interpolate(frame, [off(8.4), off(9.2)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <svg width={1320} height={140}>
          <rect width={1320} height={140} rx={10} fill={`${C.panel}55`} />
          {new Array(17).fill(0).map((_, i) => (
            <line
              key={i}
              x1={40 + i * 78}
              y1={10}
              x2={40 + i * 78}
              y2={130}
              stroke={i % 4 === 0 ? `${C.gray}44` : `${C.gray}1a`}
            />
          ))}
          {[0, 2, 3, 5, 7, 8, 10, 12, 13, 15].map((i, k) => (
            <rect
              key={i}
              // Progressive lateness: the drift is cumulative, which is what
              // "drifts off-beat" means and what a random jitter would not say.
              x={40 + i * 78 + 4 + k * 3.4}
              y={48}
              width={64}
              height={44}
              rx={6}
              fill={C.danger}
              opacity={0.9}
            />
          ))}
        </svg>
        <div style={{ height: 12 }} />
        <Mono size={23} color={C.danger} style={{ letterSpacing: 3 }}>
          DENSE LYRIC PROMPT → THE VOCAL DRIFTS OFF-BEAT
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** The same instruction, two syntheses. The decay tail is the tell, so the
 * two hats are drawn as decay tails and nothing else. */
export const AcousticHats: SceneComponent = () => {
  const frame = useCurrentFrame();

  const hat = (
    color: string,
    label: string,
    decay: number,
    at: number,
  ) => (
    <div>
      <Mono size={21} color={C.gray} style={{ letterSpacing: 4 }}>
        {label}
      </Mono>
      <div style={{ height: 14 }} />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 190, width: 600 }}>
        {new Array(48).fill(0).map((_, i) => {
          const n = Math.abs(Math.sin((i + 1) * 71.3) * 43758.5453) % 1;
          const h = Math.exp(-i / decay) * (0.5 + n * 0.5);
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: `${Math.max(2, h * 100)}%`,
                borderRadius: 2,
                background: color,
                opacity: interpolate(
                  frame,
                  [off(at) + i * 0.5, off(at) + i * 0.5 + 5],
                  [0, 0.9],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                ),
              }}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        Prompt: modern trap beat
      </Kicker>
      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 70 }}>
        {hat(C.udio, `WHAT TRAP NEEDS · ${N.drumMachine.display}`, 2.2, 4.6)}
        {hat(C.minimax, "WHAT MINIMAX SYNTHESISES", 14, 8.0)}
      </div>
      <div style={{ height: 44 }} />
      <Reveal delay={off(12.0)} duration={14} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            letterSpacing: 3,
            color: C.danger,
          }}
        >
          LIVE ACOUSTIC CYMBALS ON A TRAP BEAT
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Syncopation is the offset from the grid, so the two rows differ only in
 * where the blocks sit relative to the same lines. */
export const NoGroove: SceneComponent = () => {
  const frame = useCurrentFrame();

  const row = (
    positions: number[],
    color: string,
    label: string,
    at: number,
  ) => (
    <div>
      <Mono size={21} color={C.gray} style={{ letterSpacing: 4 }}>
        {label}
      </Mono>
      <div style={{ height: 12 }} />
      <svg width={1360} height={130}>
        <rect width={1360} height={130} rx={10} fill={`${C.panel}55`} />
        {new Array(17).fill(0).map((_, i) => (
          <line
            key={i}
            x1={30 + i * 82}
            y1={10}
            x2={30 + i * 82}
            y2={120}
            stroke={i % 4 === 0 ? `${C.gray}44` : `${C.gray}1a`}
          />
        ))}
        {positions.map((p, k) => (
          <rect
            key={p}
            x={30 + p * 82 + 4}
            y={42}
            width={68}
            height={46}
            rx={6}
            fill={color}
            opacity={interpolate(
              frame,
              [off(at) + k * 3, off(at) + k * 3 + 6],
              [0, 0.92],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )}
          />
        ))}
      </svg>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      {row([0, 1.5, 3, 3.75, 5.5, 7, 8.5, 9.25, 11, 12.5, 14], C.udio, "SYNCOPATED RAP FLOW", 0.6)}
      <div style={{ height: 40 }} />
      {row([0, 2, 4, 6, 8, 10, 12, 14], C.minimax, "WHAT MINIMAX DEFAULTS TO", 4.4)}

      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 26 }}>
        <Chip delay={off(7.6)} accent={C.danger} size={30}>
          spoken-word delivery
        </Chip>
        <Chip delay={off(8.6)} accent={C.danger} size={30}>
          melodically rigid
        </Chip>
      </div>
      <div style={{ height: 24 }} />
      <Mono delay={off(9.6)} size={26} color={C.white} style={{ letterSpacing: 4 }}>
        NO GROOVE
      </Mono>
    </AbsoluteFill>
  );
};
