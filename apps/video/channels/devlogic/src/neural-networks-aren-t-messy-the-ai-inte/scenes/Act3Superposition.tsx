import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Tangle } from "../../shared/Tangle";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph } from "../components/Glyphs";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";
import { Scroll } from "../components/Scroll";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Concept: React.FC<{ label: string; color?: string; delay: number; dashed?: boolean }> = ({
  label,
  color = C.teal,
  delay,
  dashed,
}) => (
  <Reveal delay={delay} y={-20}>
    <div
      style={{
        padding: "10px 18px",
        borderRadius: 10,
        border: `2px ${dashed ? "dashed" : "solid"} ${color}`,
        background: `${color}1a`,
        fontFamily: F.mono,
        fontSize: 24,
        color: C.white,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </div>
  </Reveal>
);

/**
 * The theory's premise as a budget: a fixed row of neurons, every slot
 * claimed by one concept — and then more concepts arriving with nowhere to go.
 */
export const OutOfRoom: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slots = ["edge", "curve", "fur", "eye", "wheel", "window", "leaf", "sky"];
  const extra = ["flame", "poetry", "fox", "clock", "boat", "text"];
  const full = interpolate(frame, [r(168.74), r(169.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 190, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Kicker delay={r(160.6)}>the explanation</Kicker>
        <Reveal delay={r(163.2)} y={24}>
          <div style={{ fontFamily: F.bold, fontSize: 120, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>
            Superposition
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 620, display: "flex", justifyContent: "center", gap: 18 }}>
        {slots.map((s, i) => (
          <div key={s} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Concept label={s} delay={r(166.6) + i * 4} />
            <Reveal delay={r(166.24) + i * 2}>
              <div
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: 120,
                  border: `3px solid ${mixHex(C.teal, K.wrong, full * 0.6)}`,
                  background: "#161A1F",
                  boxShadow: glow(C.teal, 0.3),
                }}
              />
            </Reveal>
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", left: 1500, top: 380, display: "flex", flexWrap: "wrap", width: 360, gap: 12 }}>
        {extra.map((s, i) => (
          <Concept key={s} label={s} delay={r(168.9) + i * 4} color={K.wrong} dashed />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 1500,
          top: 320,
          fontFamily: F.mono,
          fontSize: 26,
          color: K.wrong,
          opacity: full,
          letterSpacing: 2,
        }}
      >
        NO ROOM
      </div>
    </AbsoluteFill>
  );
};

/**
 * Two ways to share a neuron. Left: related things grouped — floppy ears at
 * every angle. Right: unrelated things folded together because they rarely
 * meet, with the strip under it showing that they never fire at once. Then
 * the essay's own pair: floppy ears and Latin poetry.
 */
export const Folding: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strip = interpolate(frame, [r(178.78), r(181.6)], [0, 1], clamp);
  const catsCars = interpolate(frame, [r(182.6), r(182.9), r(183.4)], [0, 1, 0.3], clamp);
  const ticksA = [0.06, 0.21, 0.37, 0.55, 0.71, 0.88];
  const ticksB = [0.13, 0.29, 0.46, 0.63, 0.79, 0.95];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(183.6)}>
        <div style={{ position: "absolute", left: 160, top: 210, width: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(171.5)} accent={C.neon}>
            related · grouped
          </Kicker>
          <Neuron size={150} level={0.6} delay={r(171.6)} accent={C.neon} />
          <div style={{ display: "flex", gap: 16 }}>
            {[-24, -8, 10, 26].map((a, i) => (
              <Reveal key={a} delay={r(172.2) + i * 4}>
                <div style={{ width: 140, height: 140, borderRadius: 14, background: "#1A1F25", border: `1px solid ${K.animal}66`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Glyph kind="dog" size={100} color={K.animal} style={{ rotate: `${a}deg` }} />
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <div style={{ position: "absolute", left: 1060, top: 210, width: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(173.6)} accent={K.wrong}>
            unrelated · folded
          </Kicker>
          <Neuron size={150} level={0.6} delay={r(173.7)} accent={K.wrong} />
          <div style={{ display: "flex", gap: 36, alignItems: "center", boxShadow: catsCars > 0 ? glow(C.white, catsCars) : "none", borderRadius: 18 }}>
            <Tile kind="cat" size={140} delay={r(174.4)} />
            <div style={{ fontFamily: F.bold, fontSize: 60, color: C.gray }}>+</div>
            <Tile kind="car" size={140} delay={r(175.0)} />
          </div>
        </div>

        <div style={{ position: "absolute", left: 1060, top: 820, width: 700, opacity: interpolate(frame, [r(178.6), r(179.2)], [0, 1], clamp) }}>
          {[
            { ticks: ticksA, color: K.animal, label: "cat" },
            { ticks: ticksB, color: K.vehicle, label: "car" },
          ].map((row) => (
            <div key={row.label} style={{ position: "relative", height: 56, display: "flex", alignItems: "center" }}>
              <div style={{ width: 60, fontFamily: F.mono, fontSize: 22, color: row.color }}>{row.label}</div>
              <div style={{ position: "relative", flex: 1, height: 2, background: "#2A323A" }}>
                {row.ticks.map((t) =>
                  t <= strip ? (
                    <div
                      key={t}
                      style={{
                        position: "absolute",
                        left: `${t * 100}%`,
                        top: -18,
                        width: 6,
                        height: 38,
                        borderRadius: 3,
                        background: row.color,
                        boxShadow: glow(row.color, 0.5),
                      }}
                    />
                  ) : null,
                )}
              </div>
            </div>
          ))}
        </div>
      </Phase>

      <Phase from={r(183.6)} to={r(188.74) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Kicker delay={r(184.0)}>the essay&apos;s example</Kicker>
          <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
            <Reveal delay={r(184.4)}>
              <div style={{ width: 230, height: 230, borderRadius: 18, background: "#1A1F25", border: `1px solid ${K.animal}88`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Glyph kind="dog" size={170} color={K.animal} />
              </div>
            </Reveal>
            <Reveal delay={r(185.4)}>
              <div style={{ fontFamily: F.bold, fontSize: 90, color: C.gray }}>+</div>
            </Reveal>
            <Reveal delay={r(185.9)}>
              <Scroll size={230} color={C.white} />
            </Reveal>
          </div>
          <Neuron size={140} level={0.7} delay={r(186.6)} accent={K.wrong} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Clean threads tie themselves into a knot; then three different knots that
 * would have done the job equally well, so the particular one tells you nothing.
 */
export const TheKnot: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const alts = interpolate(frame, [r(193.6), r(194.4)], [0, 1], clamp);
  const lost = interpolate(frame, [r(200.76), r(201.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 360, top: 150 }}>
        <Tangle
          width={1200}
          height={420}
          threads={9}
          from={0}
          to={1}
          at={r(191.6)}
          over={36}
          drawAt={r(189.0)}
          drawOver={30}
          seed={11}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 680,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 30,
          opacity: alts,
        }}
      >
        {[21, 33, 47].map((seed, i) => (
          <React.Fragment key={seed}>
            {i > 0 ? <div style={{ fontFamily: F.bold, fontSize: 64, color: C.gray }}>≈</div> : null}
            <Reveal delay={r(194.0) + i * 10}>
              <div
                style={{
                  position: "relative",
                  padding: 20,
                  borderRadius: 16,
                  background: "#171B20",
                  border: `1px solid ${C.gray}44`,
                  opacity: 1 - lost * 0.5,
                }}
              >
                <Tangle width={340} height={180} threads={6} seed={seed} strokeWidth={3} />
              </div>
            </Reveal>
          </React.Fragment>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 960,
          display: "flex",
          justifyContent: "center",
          gap: 20,
          alignItems: "center",
          fontFamily: F.mono,
          fontSize: 30,
          color: C.gray,
          opacity: lost,
        }}
      >
        which grouping? <span style={{ color: K.wrong, fontFamily: F.bold, fontSize: 40 }}>no signal</span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The original knot on the left, its unfolded imitation built beside it, and
 * the field's attention — the eye — moving from the real thing to the copy.
 */
export const TheCopy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const eyeX = interpolate(frame, [r(219.14), r(220.4)], [560, 1360], { ...clamp, easing: EASE_IO });
  const eyeOn = interpolate(frame, [r(214.1), r(214.8)], [0, 1], clamp);
  const arrow = interpolate(frame, [r(205.6), r(207.0)], [0, 1], { ...clamp, easing: EASE });

  const panel = (x: number, label: string, sub: string, accent: string, delay: number, child: React.ReactNode) => (
    <div style={{ position: "absolute", left: x, top: 330 }}>
      <Reveal delay={delay}>
        <div
          style={{
            width: 640,
            height: 460,
            borderRadius: 22,
            background: "rgba(26,30,35,0.92)",
            border: `1px solid ${accent}66`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 26,
          }}
        >
          {child}
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{sub}</div>
        </div>
      </Reveal>
    </div>
  );

  return (
    <AbsoluteFill>
      {panel(240, "the network", "the real thing", K.wrong, 0, <Tangle width={520} height={220} threads={8} seed={11} strokeWidth={3} />)}
      {panel(
        1040,
        "sparse autoencoder",
        "a copy, unfolded",
        C.neon,
        r(206.6),
        <Tangle
          width={520}
          height={220}
          threads={8}
          seed={11}
          from={1}
          to={0}
          at={r(208.2)}
          over={50}
          strokeWidth={3}
          drawAt={r(206.8)}
          drawOver={40}
        />,
      )}

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path
          d="M890 560 L1030 560"
          pathLength={1}
          fill="none"
          stroke={C.neon}
          strokeWidth={4}
          strokeDasharray="1 1"
          strokeDashoffset={1 - arrow}
        />
        <path d="M1012 546 L1032 560 L1012 574" fill="none" stroke={C.neon} strokeWidth={4} opacity={arrow} />
      </svg>

      <div style={{ position: "absolute", left: eyeX - 40, top: 210, opacity: eyeOn }}>
        <Icon name="eye" size={80} color={C.white} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: eyeOn }}>
        <line x1={eyeX} y1={300} x2={eyeX} y2={326} stroke={C.white} strokeWidth={3} strokeDasharray="4 6" />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Much of the field lined up behind the copy, and in that crowd, one person
 * who believed it too — and helped put it forward.
 */
export const BelievedIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cols = 10;
  const rows = 3;
  const me = 14;
  const lit = interpolate(frame, [r(224.6), r(225.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 180, display: "flex", justifyContent: "center" }}>
        <Reveal delay={6}>
          <div style={{ padding: "18px 40px", borderRadius: 16, border: `2px solid ${C.neon}`, background: `${C.neon}14`, display: "flex", alignItems: "center", gap: 24 }}>
            <Tangle width={180} height={60} threads={5} from={0} to={0} strokeWidth={3} seed={4} />
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>study the copy</span>
          </div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 420, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 120px)`, gap: 22 }}>
          {Array.from({ length: cols * rows }, (_, i) => {
            const isMe = i === me;
            const c = isMe ? mixHex(C.gray, C.neon, lit) : C.gray;
            return (
              <Reveal key={i} delay={4 + ((i * 7) % 23)}>
                <div style={{ position: "relative", display: "flex", justifyContent: "center", opacity: isMe ? 1 : 1 - lit * 0.45 }}>
                  <Icon name="user" size={96} color={c} strokeWidth={isMe ? 2 : 1.4} style={isMe && lit > 0 ? { filter: `drop-shadow(0 0 12px ${C.neon})` } : undefined} />
                  {isMe ? (
                    <div style={{ position: "absolute", top: -54, whiteSpace: "nowrap" }}>
                      <Reveal delay={r(227.96)}>
                        <div style={{ padding: "6px 14px", borderRadius: 8, background: C.neon, color: "#0E1115", fontFamily: F.mono, fontSize: 22 }}>
                          co-proposer
                        </div>
                      </Reveal>
                    </div>
                  ) : null}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
