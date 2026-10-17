import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DenoiseField } from "../../shared/DenoiseField";
import { Reveal } from "../../shared/Reveal";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph, type GlyphKind } from "../components/Glyphs";
import { Strike, VMark } from "../components/Marks";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ── The vote circuit, shared by the first two scenes so the cut between
      them keeps every node in place. ───────────────────────────────────── */

const COL0 = { x: 230, ys: [300, 420, 540, 660, 780] };
const COL1: { y: number; kind: GlyphKind }[] = [
  { y: 330, kind: "cat" },
  { y: 470, kind: "cat" },
  { y: 610, kind: "cat" },
  { y: 750, kind: "car" },
];
const COL1_X = 640;
const V = { x: 1040, y: 540 };
const WIRES0 = [
  [0, 0],
  [1, 0],
  [1, 1],
  [2, 1],
  [2, 2],
  [3, 2],
  [3, 3],
  [4, 3],
];
/** The cat route: earlier unit 0 → cat detector 0 → the V neuron. */
const ROUTE = `M${COL0.x} ${COL0.ys[0]} L${COL1_X} ${COL1[0].y} L${V.x} ${V.y}`;

const VoteCircuit: React.FC<{
  showAt: number;
  votesAt?: number;
  routeAt?: number;
  routeColor?: string;
  climb?: number;
  level?: number;
}> = ({ showAt, votesAt, routeAt, routeColor = K.animal, climb, level = 0.3 }) => {
  const frame = useCurrentFrame();
  const show = interpolate(frame, [showAt, showAt + 14], [0, 1], clamp);
  const route = routeAt === undefined ? 0 : interpolate(frame, [routeAt, routeAt + 24], [0, 1], { ...clamp, easing: EASE });
  const voteT = (i: number) =>
    votesAt === undefined ? -1 : ((frame - votesAt - i * 7) / 26) % 1.4;

  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: show }}>
        {WIRES0.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={COL0.x} y1={COL0.ys[a]} x2={COL1_X} y2={COL1[b].y} stroke={C.teal} strokeWidth={2} opacity={0.45} />
        ))}
        {COL1.map((n, i) => (
          <line key={i} x1={COL1_X} y1={n.y} x2={V.x} y2={V.y} stroke={n.kind === "cat" ? K.animal : K.vehicle} strokeWidth={3} opacity={0.5} />
        ))}
        <path d={ROUTE} pathLength={1} fill="none" stroke={routeColor} strokeWidth={8} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - route} style={{ filter: `drop-shadow(0 0 10px ${routeColor})` }} />
        {COL1.map((n, i) => {
          const t = voteT(i);
          if (t < 0 || t > 1) return null;
          return (
            <g key={`v${i}`} transform={`translate(${COL1_X + (V.x - COL1_X) * t} ${n.y + (V.y - n.y) * t})`}>
              <circle r={16} fill={n.kind === "cat" ? K.animal : K.vehicle} />
              <text y={7} textAnchor="middle" fontFamily={F.bold} fontSize={24} fill="#0E1115">
                +
              </text>
            </g>
          );
        })}
        {climb !== undefined && climb > 0 ? (
          <circle
            cx={climb < 0.5 ? COL0.x + (COL1_X - COL0.x) * (climb / 0.5) : COL1_X + (V.x - COL1_X) * ((climb - 0.5) / 0.5)}
            cy={climb < 0.5 ? COL0.ys[0] + (COL1[0].y - COL0.ys[0]) * (climb / 0.5) : COL1[0].y + (V.y - COL1[0].y) * ((climb - 0.5) / 0.5)}
            r={18}
            fill={C.white}
            style={{ filter: `drop-shadow(0 0 14px ${C.white})` }}
          />
        ) : null}
      </svg>
      {COL0.ys.map((y) => (
        <div key={y} style={{ position: "absolute", left: COL0.x - 30, top: y - 30, width: 60, height: 60, borderRadius: 60, background: "#161A1F", border: `2px solid ${C.teal}`, opacity: show }} />
      ))}
      {COL1.map((n, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: COL1_X - 55,
            top: n.y - 55,
            width: 110,
            height: 110,
            borderRadius: 110,
            background: "#161A1F",
            border: `3px solid ${n.kind === "cat" ? K.animal : K.vehicle}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: show,
            boxShadow: i === 0 && route > 0 ? glow(routeColor, route) : "none",
          }}
        >
          <Glyph kind={n.kind} size={70} color={n.kind === "cat" ? K.animal : K.vehicle} sw={4} />
        </div>
      ))}
      <div style={{ position: "absolute", left: V.x - 110, top: V.y - 110, opacity: show }}>
        <Neuron size={220} level={level}>
          <VMark size={130} sw={9} at={-100} />
        </Neuron>
      </div>
      <div style={{ position: "absolute", left: COL0.x - 100, top: 180, width: 200, textAlign: "center", fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: show }}>
        earlier
      </div>
      <div style={{ position: "absolute", left: COL1_X - 100, top: 210, width: 200, textAlign: "center", fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: show }}>
        detectors
      </div>
    </>
  );
};

/**
 * A neuron as the sum of the votes cast into it. The V neuron takes votes
 * from cat circuitry — because a cat face carries that V — and one route
 * through the network, earlier unit to cat detector to V, is lit.
 */
export const Votes: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <VoteCircuit showAt={r(373.6)} votesAt={r(375.9)} routeAt={r(386.6)} level={0.75} />
      <div style={{ position: "absolute", left: 1380, top: 340 }}>
        <Tile kind="cat" size={360} delay={r(379.6)} vAt={r(381.6)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Feature visualisation climbs the cat route. The image it is rendering on
 * the right picks up the cat that comes with it — whiskers included — and
 * the whiskers travel in to the neuron as passengers it never asked for.
 */
export const ClimbRoute: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const wander = interpolate(frame, [r(396.0), r(397.6)], [0, 0.04], clamp);
  const climb = interpolate(frame, [r(397.6), r(400.0)], [0.04, 1], { ...clamp, easing: EASE_IO });
  const c = frame < r(397.6) ? wander : climb;
  const cat = interpolate(frame, [r(404.29), r(405.6)], [0, 1], { ...clamp, easing: EASE });
  const level = interpolate(frame, [r(397.6), r(400.0)], [0.3, 0.95], clamp);
  const ride = (frame - r(408.6)) / 40;

  return (
    <AbsoluteFill>
      <VoteCircuit showAt={-20} routeAt={-20} climb={c} level={level} />

      <div style={{ position: "absolute", left: 1330, top: 260 }}>
        <Reveal delay={r(391.4)}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ position: "relative", width: 440, height: 440, borderRadius: 18, overflow: "hidden", border: `2px solid ${C.gray}66` }}>
              <DenoiseField cols={44} rows={44} cell={10} pattern="v" palette={["#101317", mixHex(C.teal, K.animal, cat), mixHex(C.neon, "#F4E3B0", cat)]} seed={12} at={r(397.6)} over={r(403.6) - r(397.6)} />
              <svg width={440} height={440} style={{ position: "absolute", inset: 0 }}>
                <g stroke="#F4F1EA" strokeWidth={3} fill="none" strokeLinecap="round" opacity={cat}>
                  {["M40 270 Q120 255 200 280", "M30 305 Q120 300 205 310", "M40 340 Q120 342 200 330", "M400 270 Q320 255 240 280", "M410 305 Q320 300 235 310", "M400 340 Q320 342 240 330"].map((d) => (
                    <path key={d} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cat} />
                  ))}
                </g>
              </svg>
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>rendered</div>
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 1330, top: 160, width: 440, display: "flex", justifyContent: "center", gap: 14, opacity: interpolate(frame, [r(400.05), r(400.6)], [0, 1], clamp) }}>
        <div style={{ position: "relative", fontFamily: F.mono, fontSize: 28, color: C.gray }}>
          clean V
          <Strike at={r(401.4)} thickness={4} angle={-4} />
        </div>
      </div>

      {ride > 0 && ride < 1.6
        ? [0, 1, 2].map((i) => {
            const t = Math.min(1, Math.max(0, ride - i * 0.25));
            if (t <= 0 || t >= 1) return null;
            const x = t < 0.5 ? COL0.x + (COL1_X - COL0.x) * (t / 0.5) : COL1_X + (V.x - COL1_X) * ((t - 0.5) / 0.5);
            const y = t < 0.5 ? COL0.ys[0] + (COL1[0].y - COL0.ys[0]) * (t / 0.5) : COL1[0].y + (V.y - COL1[0].y) * ((t - 0.5) / 0.5);
            return (
              <svg key={i} width={70} height={40} style={{ position: "absolute", left: x - 35, top: y - 52 }}>
                <g stroke="#F4F1EA" strokeWidth={3} strokeLinecap="round">
                  <path d="M4 10 L66 6 M4 20 L66 20 M4 30 L66 34" />
                </g>
              </svg>
            );
          })
        : null}
      <div style={{ position: "absolute", left: 700, top: 860 }}>
        <Reveal delay={r(408.6)}>
          <div style={{ padding: "10px 22px", borderRadius: 999, border: "2px solid #F4F1EA", fontFamily: F.mono, fontSize: 28, color: C.white, background: "#0E1115" }}>
            whiskers · along for the ride
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** A witch on a canvas: hat, face, robe and broom as separate parts. */
const WitchPainting: React.FC<{ hat: number; body: number; broomDim: number; hatGlow: number }> = ({
  hat,
  body,
  broomDim,
  hatGlow,
}) => {
  const hatColor = mixHex(C.white, C.neon, hatGlow);
  const broomColor = mixHex("#C9A46A", "#4A5560", broomDim);
  return (
    <svg width={460} height={520} viewBox="0 0 100 113" style={{ overflow: "visible" }}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke={hatColor} strokeWidth={2.2} opacity={hat} style={{ filter: hatGlow > 0 ? `drop-shadow(0 0 ${4 * hatGlow}px ${C.neon})` : undefined }}>
          <path d="M34 34 L52 4 L62 34 Z" />
          <path d="M20 36 Q50 30 80 36" />
        </g>
        <g stroke={C.white} strokeWidth={2} opacity={body}>
          <circle cx={48} cy={46} r={9} />
          <path d="M48 56 L28 104 L70 104 Z" />
          <path d="M40 70 L60 82" />
        </g>
        <g stroke={broomColor} strokeWidth={2.4} opacity={body}>
          <path d="M18 66 L86 108" />
          <path d="M80 104 L96 100 M80 104 L94 108 M80 104 L90 112 M80 104 L98 104" />
        </g>
      </g>
    </svg>
  );
};

/**
 * The analogy, drawn: a sensor for "pointy", a painting of what sets it off
 * hardest, the wrong reading pinned under the sensor — and then the hat lit
 * as the only trigger while the broomstick greys out.
 */
export const Witch: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const hat = interpolate(frame, [r(419.2), r(420.0)], [0, 1], clamp);
  const body = interpolate(frame, [r(420.6), r(421.8)], [0, 1], clamp);
  const sensor = interpolate(frame, [r(419.6), r(420.2)], [0.08, 0.95], clamp);
  const broomDim = interpolate(frame, [r(427.81), r(428.6)], [0, 1], clamp);
  const hatGlow = interpolate(frame, [r(429.75), r(430.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 260, top: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <Neuron size={240} level={sensor} delay={r(412.2)} accent={C.neon}>
          <svg width={110} height={110} viewBox="0 0 100 100">
            <path d="M20 80 L50 18 L80 80" fill="none" stroke={C.neon} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </Neuron>
        <Reveal delay={r(412.6)}>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>pointy sensor</div>
        </Reveal>
        <div style={{ position: "relative", marginTop: 20 }}>
          <Reveal delay={r(424.6)}>
            <div style={{ position: "relative", padding: "12px 26px", borderRadius: 12, border: `2px solid ${K.wrong}`, fontFamily: F.bold, fontSize: 36, color: K.wrong }}>
              witch detector?
              <Strike at={r(429.0)} thickness={5} />
            </div>
          </Reveal>
        </div>
      </div>

      <div style={{ position: "absolute", left: 860, top: 160 }}>
        <Reveal delay={r(415.2)}>
          <div style={{ width: 760, height: 720, borderRadius: 10, background: "#20262C", border: "14px solid #3B3128", boxShadow: "0 40px 100px rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <WitchPainting hat={hat} body={body} broomDim={broomDim} hatGlow={hatGlow} />
          </div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 1500, top: 820, opacity: broomDim }}>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>never fired</div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The method in one picture: the lone rendering set aside on the left, and
 * on the right the neuron's inputs side by side with what they share drawn
 * over all of them at once.
 */
export const Inputs: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const aside = interpolate(frame, [r(435.0), r(436.0)], [0, 1], clamp);
  const kinds: GlyphKind[] = ["cat", "car", "cat", "car"];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 200, top: 300, opacity: 1 - aside * 0.55 }}>
        <Reveal delay={r(433.2)}>
          <div style={{ position: "relative", width: 400, height: 400, borderRadius: 18, overflow: "hidden", border: `2px solid ${C.gray}66` }}>
            <DenoiseField cols={40} rows={40} cell={10} pattern="psych" palette={["#101317", K.animal, K.vehicle]} progress={1} seed={5} />
          </div>
          <div style={{ marginTop: 18, textAlign: "center", fontFamily: F.mono, fontSize: 26, color: C.gray }}>render alone</div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 820, top: 220, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <Kicker delay={r(437.07)}>what the inputs share</Kicker>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 230px)", gap: 24 }}>
          {kinds.map((k, i) => (
            <Tile key={i} kind={k} size={230} delay={r(437.07) + i * 3} vAt={r(437.9) + i * 2} />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Downstream: the V feeds two car neurons, a faint amber trace of cat rides
 * along, and it thins out to nothing before the output — too small to be
 * worth cancelling.
 */
export const FaintCat: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flowT = (i: number) => ((frame - r(440.0) - i * 9) / 44) % 1;
  const show = interpolate(frame, [r(439.4), r(440.0)], [0, 1], clamp);
  const lane = [
    { x0: 420, y0: 540, x1: 960, y1: 400 },
    { x0: 420, y0: 540, x1: 960, y1: 680 },
    { x0: 960, y0: 400, x1: 1500, y1: 540 },
    { x0: 960, y0: 680, x1: 1500, y1: 540 },
  ];

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: show }}>
        {lane.map((l, i) => (
          <line key={i} x1={l.x0} y1={l.y0} x2={l.x1} y2={l.y1} stroke={i < 2 ? C.neon : K.vehicle} strokeWidth={3} opacity={0.5} />
        ))}
        {frame > r(440.0)
          ? [0, 1, 2, 3, 4, 5].map((i) => {
              const t = flowT(i);
              if (t < 0) return null;
              const first = t < 0.5;
              const l = lane[(first ? 0 : 2) + (i % 2)];
              const k = first ? t / 0.5 : (t - 0.5) / 0.5;
              const x = l.x0 + (l.x1 - l.x0) * k;
              const y = l.y0 + (l.y1 - l.y0) * k;
              const faint = interpolate(t, [0.3, 0.95], [0.85, 0], clamp);
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r={12} fill={first ? C.neon : K.vehicle} />
                  <circle cx={x + 14} cy={y - 14} r={7} fill={K.animal} opacity={faint} />
                </g>
              );
            })
          : null}
      </svg>
      <div style={{ position: "absolute", left: 420 - 100, top: 540 - 100 }}>
        <Neuron size={200} level={0.8} delay={r(439.4)}>
          <VMark size={110} sw={9} at={-100} />
        </Neuron>
      </div>
      {[400, 680].map((y, i) => (
        <div key={y} style={{ position: "absolute", left: 960 - 75, top: y - 75 }}>
          <Neuron size={150} level={0.7} accent={K.vehicle} delay={r(440.0) + i * 6}>
            <Glyph kind="carSide" size={90} color={K.vehicle} sw={4} />
          </Neuron>
        </div>
      ))}
      <div style={{ position: "absolute", left: 1500 - 30, top: 540 - 50 }}>
        <Reveal delay={r(441.0)}>
          <div style={{ fontFamily: F.bold, fontSize: 64, color: K.vehicle, textShadow: textGlow(K.vehicle, 0.6) }}>car</div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, display: "flex", justifyContent: "center", opacity: interpolate(frame, [r(445.8), r(446.6)], [0, 1], clamp) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: F.mono, fontSize: 28, color: C.gray }}>
          <div style={{ width: 16, height: 16, borderRadius: 16, background: K.animal, opacity: 0.6 }} />
          whiff of cat · left alone
        </div>
      </div>
    </AbsoluteFill>
  );
};
