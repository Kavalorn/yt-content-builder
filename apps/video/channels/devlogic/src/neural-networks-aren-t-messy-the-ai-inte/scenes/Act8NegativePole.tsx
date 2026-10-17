import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { OMark, VMark } from "../components/Marks";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The neuron as a tally. Votes drop onto a negative pile on the left and a
 * positive pile on the right and the running total sits in the neuron; then
 * each pole is named by its shape — O on the minus side, V on the plus side.
 */
export const NegativePole: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const votes = [1, 1, -1, 1, -1, 1, 1, -1, 1, 1, -1, 1];
  const voteAt = (i: number) => r(541.0) + i * 9;
  const cast = votes.filter((_, i) => frame >= voteAt(i) + 8);
  const tally = cast.reduce((s, v) => s + v, 0);
  const axis = interpolate(frame, [r(533.6), r(534.6)], [0, 1], { ...clamp, easing: EASE });

  let plus = 0;
  let minus = 0;
  const chips = votes.map((v, i) => {
    const slot = v > 0 ? plus++ : minus++;
    const t = interpolate(frame, [voteAt(i), voteAt(i) + 8], [0, 1], { ...clamp, easing: EASE });
    if (t <= 0) return null;
    const x = v > 0 ? 1290 : 510;
    const y = 760 - slot * 44;
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: x,
          top: interpolate(t, [0, 1], [380, y]),
          width: 120,
          height: 34,
          borderRadius: 8,
          background: v > 0 ? `${C.neon}cc` : `${K.wrong}cc`,
          opacity: t,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.bold,
          fontSize: 26,
          color: "#0E1115",
        }}
      >
        {v > 0 ? "+" : "−"}
      </div>
    );
  });

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={960 - 700 * axis} y1={300} x2={960 + 700 * axis} y2={300} stroke={C.gray} strokeWidth={3} />
        <circle cx={960 - 700 * axis} cy={300} r={10} fill={K.wrong} opacity={axis} />
        <circle cx={960 + 700 * axis} cy={300} r={10} fill={C.neon} opacity={axis} />
        <line x1={460} y1={800} x2={680} y2={800} stroke={K.wrong} strokeWidth={3} opacity={interpolate(frame, [r(540.75), r(541.2)], [0, 1], clamp)} />
        <line x1={1240} y1={800} x2={1460} y2={800} stroke={C.neon} strokeWidth={3} opacity={interpolate(frame, [r(540.75), r(541.2)], [0, 1], clamp)} />
      </svg>
      <div style={{ position: "absolute", left: 200, top: 230, fontFamily: F.bold, fontSize: 64, color: K.wrong, opacity: axis }}>−</div>
      <div style={{ position: "absolute", right: 200, top: 230, fontFamily: F.bold, fontSize: 64, color: C.neon, opacity: axis }}>+</div>

      <div style={{ position: "absolute", left: 960 - 120, top: 420 }}>
        <Neuron size={240} level={0.2 + Math.max(0, tally) * 0.12} value={tally > 0 ? `+${tally}` : `${tally}`} delay={r(531.4)} />
      </div>
      {chips}

      <div style={{ position: "absolute", left: 300, top: 120 }}>
        <OMark at={r(545.61)} size={220} sw={8} />
      </div>
      <div style={{ position: "absolute", right: 300, top: 120 }}>
        <VMark at={r(533.8)} size={220} sw={8} glow={1.5} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Why the O gives it away: a pile of cats and cars has no opposite to point
 * at; a shape does.
 */
export const Giveaway: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const shape = interpolate(frame, [r(554.59), r(555.2)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 180, top: 300, display: "flex", alignItems: "center", gap: 40, opacity: 1 - shape * 0.5 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 140px)", gap: 14 }}>
          {(["cat", "car", "car", "cat"] as const).map((k, i) => (
            <Tile key={i} kind={k} size={140} delay={r(551.6) + i * 2} />
          ))}
        </div>
        <Reveal delay={r(552.4)}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width={120} height={30}>
              <path d="M5 15 L110 15 M95 4 L112 15 L95 26" stroke={C.gray} strokeWidth={3} fill="none" />
            </svg>
            <div style={{ fontFamily: F.bold, fontSize: 150, color: C.gray }}>?</div>
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 1120, top: 340, display: "flex", alignItems: "center", gap: 30, opacity: shape }}>
        <VMark at={r(554.59)} size={220} sw={8} glow={1.4} />
        <svg width={140} height={40}>
          <path d="M20 20 L120 20 M34 8 L18 20 L34 32 M106 8 L122 20 L106 32" stroke={C.white} strokeWidth={3} fill="none" />
        </svg>
        <OMark at={r(554.8)} size={220} sw={8} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Nouns against a verb. Two explainers — a person and an AI — produce a list
 * of nouns; then the neuron is shown doing its actual job: a gate that sends
 * pointed things one way and round things the other.
 */
export const NounsVerb: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const verb = interpolate(frame, [r(567.03), r(567.8)], [0, 1], clamp);
  const flowAt = r(572.01);
  const nouns = [
    { t: "Cats", at: r(564.71), c: K.animal },
    { t: "Cars", at: r(565.45), c: K.vehicle },
    { t: "Dogs", at: r(566.15), c: K.animal },
  ];

  const items = 10;
  const particle = (i: number) => {
    const t = (frame - flowAt - i * 10) / 50;
    if (t < 0 || t > 1) return null;
    const pointed = random(`nv-${i}`) > 0.5;
    const gateX = 1260;
    const x = t < 0.5 ? 820 + (gateX - 820) * (t / 0.5) : gateX + (1740 - gateX) * ((t - 0.5) / 0.5);
    const y = t < 0.5 ? 560 : 560 + (pointed ? -220 : 220) * ((t - 0.5) / 0.5);
    const c = pointed ? C.neon : K.wrong;
    return (
      <g key={i} transform={`translate(${x} ${y})`}>
        {pointed ? (
          <path d="M-16 -12 L0 16 L16 -12" fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <circle r={14} fill="none" stroke={c} strokeWidth={5} />
        )}
      </g>
    );
  };

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 180, top: 200, display: "flex", flexDirection: "column", gap: 34, opacity: 1 - verb * 0.6 }}>
        <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
          <Reveal delay={r(558.4)}>
            <Icon name="user" size={100} color={C.white} strokeWidth={1.4} />
          </Reveal>
          <Reveal delay={r(560.4)}>
            <Icon name="sparkle" size={100} color={C.neon} strokeWidth={1.4} />
          </Reveal>
        </div>
        <Kicker delay={r(559.0)} accent={C.gray}>
          explanation
        </Kicker>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {nouns.map((n) => (
            <Reveal key={n.t} delay={n.at} x={-30} y={0}>
              <div style={{ width: 300, padding: "14px 26px", borderRadius: 12, border: `2px solid ${n.c}`, background: `${n.c}1a`, fontFamily: F.bold, fontSize: 48, color: C.white }}>
                {n.t}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: verb }}>
        <path d="M820 560 L1260 560" stroke={C.gray} strokeWidth={4} strokeDasharray="8 10" />
        <path d="M1260 560 L1740 340" stroke={C.neon} strokeWidth={4} opacity={0.6} />
        <path d="M1260 560 L1740 780" stroke={K.wrong} strokeWidth={4} opacity={0.6} />
        <rect x={1215} y={515} width={90} height={90} rx={10} transform="rotate(45 1260 560)" fill="#161A1F" stroke={C.white} strokeWidth={3} />
        {Array.from({ length: items }, (_, i) => particle(i))}
      </svg>
      <div style={{ position: "absolute", left: 1210, top: 640, width: 100, textAlign: "center", opacity: verb, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
        4e:55
      </div>
      <div style={{ position: "absolute", left: 1680, top: 260, opacity: verb, fontFamily: F.mono, fontSize: 28, color: C.neon }}>pointed</div>
      <div style={{ position: "absolute", left: 1680, top: 810, opacity: verb, fontFamily: F.mono, fontSize: 28, color: K.wrong }}>round</div>
    </AbsoluteFill>
  );
};

/**
 * The twist as optics: one V goes into a prism labelled SAE and comes out as
 * two shards, a cat feature and a car feature — the nouns put back.
 */
export const SaeSplit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const beam = interpolate(frame, [r(580.4), r(581.4)], [0, 1], { ...clamp, easing: EASE });
  const split = interpolate(frame, [r(583.4), r(584.6)], [0, 1], { ...clamp, easing: EASE_IO });

  const shard = (label: string, color: string, dy: number) => (
    <div
      style={{
        position: "absolute",
        left: 1340,
        top: 540 - 70 + dy * split,
        opacity: split,
        display: "flex",
        alignItems: "center",
        gap: 24,
      }}
    >
      <Tile kind={label === "cat" ? "cat" : "car"} size={140} />
      <div style={{ fontFamily: F.bold, fontSize: 44, color }}>{label} feature</div>
    </div>
  );

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 250, top: 400 }}>
        <VMark at={4} size={280} sw={8} glow={1.8} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={560} y1={540} x2={560 + 300 * beam} y2={540} stroke={C.neon} strokeWidth={8} style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }} />
        <polygon points="960,400 1080,640 840,640" fill="#1C2228" stroke={C.white} strokeWidth={3} opacity={interpolate(frame, [r(579.2), r(579.8)], [0, 1], clamp)} />
        <path d={`M1040 540 L${1040 + 280 * split} ${540 - 200 * split}`} stroke={K.animal} strokeWidth={6} opacity={split} />
        <path d={`M1040 540 L${1040 + 280 * split} ${540 + 200 * split}`} stroke={K.vehicle} strokeWidth={6} opacity={split} />
      </svg>
      <div style={{ position: "absolute", left: 900, top: 580, width: 120, textAlign: "center", fontFamily: F.mono, fontSize: 26, color: C.white, opacity: interpolate(frame, [r(579.6), r(580.2)], [0, 1], clamp) }}>
        SAE
      </div>
      {shard("cat", K.animal, -230)}
      {shard("car", K.vehicle, 230)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(587.6)} accent={K.wrong}>
          one idea · back into nouns
        </Kicker>
      </div>
    </AbsoluteFill>
  );
};

const MAP_COLS = 22;
const MAP_ROWS = 12;
const SEEDS = Array.from({ length: 9 }, (_, i) => ({
  x: random(`tk-x-${i}`) * MAP_COLS,
  y: random(`tk-y-${i}`) * MAP_ROWS,
}));
const district = (x: number, y: number) => {
  let best = 0;
  let bd = Infinity;
  SEEDS.forEach((s, i) => {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
};
const PICKS = new Set(
  Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => i)
    .sort((a, b) => random(`tk-p-${a}`) - random(`tk-p-${b}`))
    .slice(0, 70),
);

/**
 * The author's trick, quoted; then the Tokyo metaphor drawn as a map: tidy
 * districts, and "Brooklyn" stitched together out of seventy scattered blocks
 * that make the same city look like a mess.
 */
export const Tokyo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cell = 52;
  const gap = 6;
  const stitch = r(606.6);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(598.7)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(592.0)}>the trick</Kicker>
          <Reveal delay={r(594.87)}>
            <div style={{ width: 1400, padding: "34px 44px", borderLeft: `5px solid ${C.neon}`, background: "rgba(26,30,35,0.92)", borderRadius: "0 16px 16px 0" }}>
              <div style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: 50, lineHeight: 1.3, color: C.white }}>
                “If I couldn&apos;t use groups of nouns at all, how would I describe this neuron to someone else?”
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 16 }}>— the essay&apos;s author</div>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(598.7)} to={r(613.05) + 10}>
        <div style={{ position: "absolute", left: 120, top: 260, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <Reveal delay={r(599.0)}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 40px)", gap: 5 }}>
              {Array.from({ length: 30 }, (_, i) => {
                const brooklyn = i % 5 >= 2 && Math.floor(i / 5) >= 3;
                return <div key={i} style={{ width: 40, height: 40, borderRadius: 4, background: brooklyn ? `${K.animal}aa` : "#2A323A" }} />;
              })}
            </div>
          </Reveal>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>New York</div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: K.animal }}>Brooklyn: one piece</div>
        </div>

        <div style={{ position: "absolute", left: 520, top: 180 }}>
          <Reveal delay={r(599.6)}>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${MAP_COLS}, ${cell}px)`, gap }}>
              {Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => {
                const x = i % MAP_COLS;
                const y = Math.floor(i / MAP_COLS);
                const d = district(x, y);
                const picked = PICKS.has(i);
                const on = picked ? interpolate(frame, [stitch + (i % 23), stitch + (i % 23) + 6], [0, 1], clamp) : 0;
                const base = mixHex("#1E252C", C.teal, 0.15 + (d % 4) * 0.12);
                return (
                  <div
                    key={i}
                    style={{
                      width: cell,
                      height: cell,
                      borderRadius: 4,
                      background: mixHex(base, K.animal, on * 0.85),
                      boxShadow: on > 0.5 ? glow(K.animal, 0.4) : "none",
                    }}
                  />
                );
              })}
            </div>
          </Reveal>
          <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 24, color: C.gray }}>
            <span>Tokyo</span>
            <span style={{ color: K.animal, opacity: interpolate(frame, [stitch + 20, stitch + 30], [0, 1], clamp), textShadow: textGlow(K.animal, 0.4) }}>
              “Brooklyn” · 70 scattered pieces
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
