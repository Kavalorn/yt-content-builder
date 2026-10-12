import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { PaddedInput } from "../../shared/PaddedInput";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { WinBoard } from "../../shared/WinBoard";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FileGlyph, FileStack } from "../components/FileStack";
import { BENCHMARKS, SIDES, WHISPER, WHISTLE } from "../components/palette";
import { Pill } from "../components/Pill";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The number the whole film hangs on, on screen from the first frame and
 * counting up on the first word. The file glyph is the claim "one file";
 * the waveform-into-text strip under the number says what the file is
 * without printing the sentence the voice is already saying.
 */
export const SixteenNine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const done = interpolate(frame, [r(0.44) + 34, r(0.44) + 50], [0, 1], { ...clamp, easing: EASE });
  const flow = interpolate(frame, [r(2.7), r(3.6)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <Reveal delay={0} y={30} duration={16}>
          <div style={{ filter: `drop-shadow(0 0 ${18 + done * 22}px ${WHISTLE}66)` }}>
            <FileGlyph w={230} h={300} color={WHISTLE} />
          </div>
        </Reveal>

        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
            <span
              style={{
                fontFamily: F.display,
                fontSize: 300,
                lineHeight: 0.9,
                color: C.white,
                textShadow: textGlow(WHISTLE, 0.6 + done * 0.6),
                minWidth: 560,
              }}
            >
              <CountUp from={0} to={16.9} decimals={1} delay={r(0.44)} duration={40} />
            </span>
            <span style={{ fontFamily: F.bold, fontSize: 120, color: WHISTLE }}>MB</span>
          </div>

          {/* Speech in, text out — the whole job, in one strip. */}
          <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: flow }}>
            <Waveform width={330} height={70} bars={30} color={WHISTLE} seed="whistle-open" amplitude={0.8} />
            <div style={{ translate: `${(1 - flow) * -20}px 0px` }}>
              <svg width={70} height={30} viewBox="0 0 70 30">
                <path d="M2 15 H60 M48 4 L64 15 L48 26" stroke={C.gray} strokeWidth={3} fill="none" />
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[300, 240, 180].map((w, i) => (
                <div
                  key={w}
                  style={{
                    width: w * interpolate(frame, [r(3.0) + i * 6, r(3.0) + i * 6 + 14], [0, 1], { ...clamp, easing: EASE }),
                    height: 12,
                    borderRadius: 6,
                    background: i === 0 ? C.white : `${C.gray}aa`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ height: 90 }} />

      <div style={{ display: "flex", gap: 30 }}>
        <Pill icon="file" delay={r(5.2)} size={40}>
          1 file
        </Pill>
        <Pill icon="cpu" delay={r(6.05)} size={40}>
          CPU
        </Pill>
        <Pill icon="check" delay={r(7.2)} size={40}>
          0 dependencies
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

/**
 * "Almost nine times bigger", counted rather than asserted: Whisper base is
 * laid down in Whistle-sized files until it runs out, and the ratio lands as
 * a number only on the line that says it.
 */
export const NineTimes: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ratioP = interpolate(frame, [r(16.14), r(16.6)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(9.4)}>Head to head</Kicker>
      <div style={{ height: 60 }} />
      <FileStack
        unit={16.9}
        glyph={96}
        every={5}
        rows={[
          { label: "Whistle", sub: "one file", size: 16.9, display: "16.9 MB", accent: WHISTLE, at: r(9.6) },
          { label: "Whisper base", sub: "OpenAI", size: 145.3, display: "145.3 MB", accent: WHISPER, at: r(12.3) },
        ]}
      />
      <div style={{ height: 60 }} />
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 22,
          opacity: ratioP,
          translate: `0px ${(1 - ratioP) * 20}px`,
        }}
      >
        <span style={{ fontFamily: F.display, fontSize: 120, color: WHISPER, textShadow: textGlow(WHISPER, 0.6) }}>
          8.6×
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 3 }}>LARGER</span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The scoreboard before the details: eight tiles, five of them called for
 * Whistle on the five phrases that name them. The other three stay on the
 * board undecided — the film owes the viewer those, and says so in act 4.
 */
export const FiveOfEight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const calls = [21.22, 22.28, 23.64, 24.5, 25.82];
  const headP = interpolate(frame, [r(19.2), r(19.7)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 26,
          opacity: headP,
          translate: `0px ${(1 - headP) * 16}px`,
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 40, color: WHISTLE }}>Whistle</span>
        <span style={{ fontFamily: F.display, fontSize: 120, lineHeight: 1, color: C.white, textShadow: textGlow(WHISTLE, 0.8) }}>
          5
        </span>
        <span style={{ fontFamily: F.display, fontSize: 64, color: C.gray }}>/ 8</span>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3, marginLeft: 10 }}>
          BENCHMARK SCORES
        </span>
      </div>
      <div style={{ height: 50 }} />
      <WinBoard
        sides={SIDES}
        tally={false}
        delay={r(17.95)}
        stagger={4}
        contests={BENCHMARKS.map((b, i) => ({
          ...b,
          winner: i < 5 ? b.winner : null,
          at: i < 5 ? r(calls[i]) : undefined,
        }))}
      />
    </AbsoluteFill>
  );
};

/**
 * Latency as work done: both models get the same five seconds, Whistle reads
 * five and answers, Whisper base reads thirty because it pads first. The pad
 * is drawn on the phrase that explains it.
 */
export const FirstToken: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(29.3)}>Time to first token</Kicker>
      <div style={{ height: 70 }} />
      <PaddedInput
        window={30}
        ticks={[0, 5, 10, 15, 20, 25, 30]}
        width={1000}
        labelWidth={340}
        resultWidth={280}
        laneHeight={130}
        delay={r(30.4)}
        resultLabel="first token"
        lanes={[
          {
            label: "Whistle",
            sub: "5 s clip",
            accent: WHISTLE,
            clip: 5,
            result: "5.9 ms",
            at: r(31.06),
            resultAt: r(33.4),
          },
          {
            label: "Whisper base",
            sub: "5 s clip",
            accent: WHISPER,
            clip: 5,
            padded: true,
            at: r(36.18),
            padAt: r(38.4),
          },
        ]}
      />
    </AbsoluteFill>
  );
};

const QUESTIONS: { icon: IconName; label: string; at: number }[] = [
  { icon: "layers", label: "How it fits", at: 50.78 },
  { icon: "cross", label: "Where it loses", at: 54.04 },
  { icon: "shield", label: "Is it fair?", at: 55.58 },
];

/**
 * Small beats big, drawn at true proportion (file area ∝ size), then the
 * suspicion as a scan across the small file, then the three questions the
 * rest of the film answers — as three cards, not three sentences.
 */
export const Suspicious: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const scan = interpolate(frame, [r(48.9), r(50.4)], [0, 1], clamp);
  const scanOn = interpolate(frame, [r(48.76), r(49.0)], [0, 1], clamp);
  // Linear sizes follow √(145.3 / 16.9) ≈ 2.93, so the areas carry the ratio.
  const small = 110;
  const big = Math.round(small * 2.93);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(50.65)}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 180 }}>
          <Reveal delay={r(44.9)} y={24}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
              <div style={{ fontFamily: F.display, fontSize: 110, color: C.white, textShadow: textGlow(WHISTLE, 0.8) }}>5</div>
              <div style={{ position: "relative" }}>
                <FileGlyph w={small} h={small * 1.3} color={WHISTLE} />
                {scanOn > 0 ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: -22,
                      border: `2px dashed ${WHISTLE}`,
                      borderRadius: 10,
                      opacity: scanOn,
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: `${scan * 100}%`,
                        height: 3,
                        background: WHISTLE,
                        boxShadow: glow(WHISTLE, 0.8),
                      }}
                    />
                  </div>
                ) : null}
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>16.9 MB</div>
            </div>
          </Reveal>
          <Reveal delay={r(45.6)} y={24}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
              <div style={{ fontFamily: F.display, fontSize: 110, color: C.white, textShadow: textGlow(WHISPER, 0.6) }}>3</div>
              <FileGlyph w={big} h={big * 1.3} color={WHISPER} />
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>145.3 MB</div>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(50.55)} to={r(57.54)}>
        <div style={{ display: "flex", gap: 44 }}>
          {QUESTIONS.map((q) => {
            const p = interpolate(frame, [r(q.at), r(q.at) + 14], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={q.label}
                style={{
                  width: 500,
                  height: 380,
                  borderRadius: 22,
                  background: `linear-gradient(160deg, ${C.panel}f0, ${C.bg}f0)`,
                  border: `1.5px solid ${WHISTLE}66`,
                  boxShadow: glow(WHISTLE, 0.25),
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 40,
                  opacity: p,
                  translate: `0px ${(1 - p) * 30}px`,
                }}
              >
                <div
                  style={{
                    width: 150,
                    height: 150,
                    borderRadius: 999,
                    border: `2px solid ${WHISTLE}`,
                    background: `${WHISTLE}12`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name={q.icon} size={78} color={WHISTLE} />
                </div>
                <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>{q.label}</div>
              </div>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The roadmap of the next three acts as the file's insides, and the promise
 * that the losses get equal airtime — two counts, one per colour.
 */
export const OpenItUp: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(57.6)}>Inside the 16.9 MB</Kicker>
      <div style={{ height: 70 }} />
      <StageRail
        delay={r(58.0)}
        stagger={9}
        width={1640}
        size={36}
        stages={[
          { label: "Audio in", sub: "mel frames" },
          { label: "Encoder", sub: "8 blocks" },
          { label: "Decoder", sub: "8 blocks" },
          { label: "Engine", sub: "C++ runtime" },
        ]}
      />
      <div style={{ height: 90 }} />
      <div style={{ display: "flex", gap: 34 }}>
        <Pill icon="check" accent={WHISTLE} delay={r(62.7)} size={42}>
          5 wins
        </Pill>
        <Pill icon="cross" accent={WHISPER} delay={r(61.3)} size={42}>
          3 losses
        </Pill>
      </div>
    </AbsoluteFill>
  );
};
