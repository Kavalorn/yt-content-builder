import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

export type BrainRegion = "optic" | "central" | "vnc";

const rnd = (i: number, k: number, seed: number) => {
  const x = Math.sin(i * 57.3 + k * 113.7 + seed * 19.1) * 43758.5453;
  return x - Math.floor(x);
};

type Pt = { x: number; y: number };
type Cell = Pt & { t: number; r: number; o: number; region: BrainRegion };

const MID = 210;
const OPTIC_CY = 178;
const SIDES = [-1, 1] as const;
const opticCx = (s: number) => MID + s * 130;

/** Half-width of the nerve cord down its length: three thoracic bulges — the
 * T1/T2/T3 leg neuromeres — and then the abdominal taper. */
const CORD: [number, number][] = [
  [266, 34],
  [278, 48],
  [292, 54],
  [306, 47],
  [320, 45],
  [332, 52],
  [346, 45],
  [358, 43],
  [370, 48],
  [384, 40],
  [398, 33],
  [414, 26],
  [430, 20],
  [446, 14],
  [462, 8],
];

/** Where the cord's edge sits at a given height — used for its cell rind too. */
const hwAt = (y: number) => {
  if (y <= CORD[0][0]) return CORD[0][1];
  for (let i = 1; i < CORD.length; i++) {
    if (y <= CORD[i][0]) {
      const [y0, h0] = CORD[i - 1];
      const [y1, h1] = CORD[i];
      return h0 + ((h1 - h0) * (y - y0)) / (y1 - y0);
    }
  }
  return CORD[CORD.length - 1][1];
};

/** Closed outline through a ring of points, rounded at every one of them. */
const closedSmooth = (pts: Pt[]) => {
  const mid = (a: Pt, b: Pt) =>
    `${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
  let d = `M${mid(pts[pts.length - 1], pts[0])}`;
  for (let i = 0; i < pts.length; i++) {
    d += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mid(pts[i], pts[(i + 1) % pts.length])}`;
  }
  return `${d} Z`;
};

const CORD_PATH = closedSmooth([
  ...CORD.map(([y, h]) => ({ x: MID + h, y })),
  ...CORD.slice()
    .reverse()
    .map(([y, h]) => ({ x: MID - h, y })),
]);

/** The retinotopic columns crossing the lamina–medulla gap of one optic lobe. */
const columns = (s: number) =>
  Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * 2.3 - 1.15;
    const cx = opticCx(s);
    return {
      x1: cx + s * 50 * Math.cos(t),
      y1: OPTIC_CY + 80 * Math.sin(t),
      x2: cx - s * 11 + s * 38 * Math.cos(t),
      y2: OPTIC_CY + 64 * Math.sin(t),
    };
  });

/** The glomeruli of one antennal lobe — a ring of six around a seventh. */
const glomeruli = (cx: number, cy: number) =>
  Array.from({ length: 7 }, (_, i) => {
    if (i === 6) return { x: cx, y: cy };
    const a = (i / 6) * Math.PI * 2 + 0.5;
    return { x: cx + Math.cos(a) * 7.6, y: cy + Math.sin(a) * 7.6 };
  });

/** Heights of the three leg neuromeres, which is where the leg nerves leave. */
const NEUROMERES = [292, 332, 370];
const WAISTS = [306, 346, 384];

/**
 * The insect nervous system as the papers actually draw it, at the level of
 * detail that lets it read as a real map rather than three ellipses: each
 * optic lobe is layered (lamina → medulla → lobula) and crossed by its
 * retinotopic columns; the central brain carries the structures a fly person
 * would name on sight — mushroom-body calyces and lobes, the fan-shaped and
 * ellipsoid bodies of the central complex, two glomerular antennal lobes; the
 * nerve cord is one fused mass with three leg neuromeres and the nerves that
 * leave it for the legs and wings.
 *
 * `fill` is the reconstruction itself: cell bodies filling the cortical rind
 * of every region (where insect somata actually sit, wrapped around the
 * neuropil) plus the long-range tracts drawing themselves in — optic lobe to
 * central brain, the commissure across the midline, and the descending
 * neurons running from brain to cord. Regions light independently via
 * `highlight`.
 */
export const FlyBrainMap: React.FC<{
  width?: number;
  /** Regions drawn lit. Everything else stays outline-only. */
  highlight?: BrainRegion[];
  highlightAt?: number;
  /** 0 → empty anatomy, 1 → fully populated with cells and tracts. */
  fill?: number;
  fillAt?: number;
  fillOver?: number;
  /** Pin with a caption, anchored on a region. */
  mark?: { region: BrainRegion; label: string; at?: number };
  accent?: string;
  dimColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  width = 420,
  highlight,
  highlightAt = 0,
  fill = 0,
  fillAt = 0,
  fillOver = 60,
  mark,
  accent = C.neon,
  dimColor = C.teal,
  seed = 3,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const VW = 420;
  const VH = 560;
  const height = (width / VW) * VH;

  const enter = interpolate(frame, [delay, delay + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const hi = interpolate(frame, [highlightAt, highlightAt + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const filled =
    fill *
    interpolate(frame, [fillAt, fillAt + fillOver], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
  /** The tracts follow the cells in, a beat behind them. */
  const wire = Math.max(0, Math.min(1, (filled - 0.12) / 0.7));

  const on = (r: BrainRegion) => {
    if (!highlight) return 1;
    return highlight.includes(r) ? 0.25 + 0.75 * hi : 0.25;
  };
  const tone = (r: BrainRegion) =>
    !highlight || highlight.includes(r) ? accent : dimColor;

  // Cell bodies: a dense rind at the surface of every region, the way insect
  // somata wrap the neuropil, plus a sparse scatter through the inside.
  const cells = React.useMemo<Cell[]>(() => {
    const rind = (
      n: number,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      k: number,
      region: BrainRegion,
    ) =>
      Array.from({ length: n }, (_, i): Cell => {
        const a = rnd(i, k, seed) * Math.PI * 2;
        const f = 0.81 + 0.17 * rnd(i, k + 7, seed);
        return {
          x: cx + Math.cos(a) * rx * f,
          y: cy + Math.sin(a) * ry * f,
          t: rnd(i, k + 13, seed),
          r: 2,
          o: 0.85,
          region,
        };
      });

    const core = (
      n: number,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      k: number,
      region: BrainRegion,
    ) =>
      Array.from({ length: n }, (_, i): Cell => {
        const a = rnd(i, k, seed) * Math.PI * 2;
        const f = 0.72 * Math.sqrt(rnd(i, k + 7, seed));
        return {
          x: cx + Math.cos(a) * rx * f,
          y: cy + Math.sin(a) * ry * f,
          t: rnd(i, k + 13, seed),
          r: 1.15,
          o: 0.4,
          region,
        };
      });

    const cord = (n: number, k: number, outer: boolean) =>
      Array.from({ length: n }, (_, i): Cell => {
        const y = 272 + rnd(i, k, seed) * 184;
        const s = rnd(i, k + 3, seed) < 0.5 ? -1 : 1;
        const f = outer
          ? 0.75 + 0.21 * rnd(i, k + 7, seed)
          : 0.62 * rnd(i, k + 7, seed);
        return {
          x: MID + s * hwAt(y) * f,
          y,
          t: rnd(i, k + 13, seed),
          r: outer ? 1.9 : 1.15,
          o: outer ? 0.82 : 0.4,
          region: "vnc",
        };
      });

    return [
      ...SIDES.flatMap((s, si) => [
        ...rind(84, opticCx(s), OPTIC_CY, 50, 80, 1 + si * 2, "optic"),
        ...core(44, opticCx(s), OPTIC_CY, 50, 80, 2 + si * 2, "optic"),
      ]),
      ...rind(92, MID, 172, 78, 62, 5, "central"),
      ...core(52, MID, 172, 78, 62, 6, "central"),
      ...cord(108, 7, true),
      ...cord(46, 8, false),
    ];
  }, [seed]);

  return (
    <div style={{ width, opacity: enter, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${VW} ${VH}`}>
        <defs>
          <clipPath id={`brain-${uid}`}>
            {SIDES.map((s) => (
              <ellipse key={s} cx={opticCx(s)} cy={OPTIC_CY} rx={50} ry={80} />
            ))}
            <ellipse cx={MID} cy={172} rx={78} ry={62} />
            <path d={CORD_PATH} />
          </clipPath>
        </defs>

        {/* the neon bloom every outline sits inside */}
        <g fill="none" strokeLinejoin="round">
          {SIDES.map((s) => (
            <ellipse
              key={s}
              cx={opticCx(s)}
              cy={OPTIC_CY}
              rx={50}
              ry={80}
              stroke={tone("optic")}
              strokeWidth={9}
              opacity={on("optic") * 0.1}
            />
          ))}
          <ellipse
            cx={MID}
            cy={172}
            rx={78}
            ry={62}
            stroke={tone("central")}
            strokeWidth={9}
            opacity={on("central") * 0.1}
          />
          <path d={CORD_PATH} stroke={tone("vnc")} strokeWidth={9} opacity={on("vnc") * 0.1} />
        </g>

        {/* optic lobes: lamina, medulla, lobula complex, and the columns between */}
        <g opacity={on("optic")}>
          {SIDES.map((s) => (
            <g key={s}>
              <ellipse
                cx={opticCx(s)}
                cy={OPTIC_CY}
                rx={50}
                ry={80}
                fill={`${tone("optic")}14`}
                stroke={tone("optic")}
                strokeWidth={2.2}
              />
              <ellipse
                cx={opticCx(s) - s * 11}
                cy={OPTIC_CY}
                rx={38}
                ry={64}
                fill="none"
                stroke={tone("optic")}
                strokeWidth={1.6}
                opacity={0.55}
              />
              <ellipse
                cx={opticCx(s) - s * 23}
                cy={OPTIC_CY}
                rx={22}
                ry={42}
                fill={`${tone("optic")}12`}
                stroke={tone("optic")}
                strokeWidth={1.6}
                opacity={0.55}
              />
              <g stroke={tone("optic")} strokeWidth={1.3} opacity={0.32}>
                {columns(s).map((c, i) => (
                  <line key={i} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} />
                ))}
              </g>
            </g>
          ))}
        </g>

        {/* central brain, with the structures a fly person names on sight */}
        <g opacity={on("central")}>
          <ellipse
            cx={MID}
            cy={172}
            rx={78}
            ry={62}
            fill={`${tone("central")}18`}
            stroke={tone("central")}
            strokeWidth={2.4}
          />
          {SIDES.map((s) => (
            <g key={s} fill="none" stroke={tone("central")} opacity={0.75}>
              {/* mushroom body: calyx, peduncle, lobe */}
              <circle
                cx={MID + s * 42}
                cy={138}
                r={12.5}
                fill={`${tone("central")}22`}
                strokeWidth={1.8}
              />
              <path
                d={`M${MID + s * 42} 150 C${MID + s * 38} 166 ${MID + s * 30} 172 ${MID + s * 30} 180`}
                strokeWidth={2.6}
              />
              <path
                d={`M${MID + s * 30} 177 L${MID + s * 34} 196`}
                strokeWidth={4}
                strokeLinecap="round"
              />
              {/* antennal lobe and its glomeruli */}
              <circle
                cx={MID + s * 40}
                cy={212}
                r={14}
                fill={`${tone("central")}1C`}
                strokeWidth={1.8}
              />
              <g strokeWidth={1.1} opacity={0.8}>
                {glomeruli(MID + s * 40, 212).map((g, i) => (
                  <circle key={i} cx={g.x} cy={g.y} r={4.2} />
                ))}
              </g>
            </g>
          ))}
          {/* central complex: fan-shaped body over the ellipsoid body */}
          <path
            d="M185 170 A25 18 0 0 1 235 170 L227 170 A17 10 0 0 0 193 170 Z"
            fill={`${tone("central")}26`}
            stroke={tone("central")}
            strokeWidth={1.6}
            opacity={0.85}
          />
          <g fill="none" stroke={tone("central")} strokeWidth={1.6} opacity={0.8}>
            <ellipse cx={MID} cy={198} rx={12} ry={8.5} />
            <ellipse cx={MID} cy={198} rx={6} ry={4} />
          </g>
        </g>

        {/* the nerve cord: one fused mass, three leg neuromeres, its nerves */}
        <g opacity={on("vnc")}>
          <path
            d={CORD_PATH}
            fill={`${tone("vnc")}14`}
            stroke={tone("vnc")}
            strokeWidth={2.2}
          />
          <line
            x1={MID}
            y1={272}
            x2={MID}
            y2={452}
            stroke={tone("vnc")}
            strokeWidth={1.4}
            strokeDasharray="5 7"
            opacity={0.45}
          />
          <g fill="none" stroke={tone("vnc")} strokeWidth={1.4} opacity={0.45}>
            {WAISTS.map((y) => (
              <path
                key={y}
                d={`M${MID - (hwAt(y) - 9)} ${y} Q${MID} ${y + 7} ${MID + (hwAt(y) - 9)} ${y}`}
              />
            ))}
          </g>
          <g opacity={0.5}>
            {NEUROMERES.map((y, i) =>
              SIDES.map((s) => (
                <ellipse
                  key={`${y}-${s}`}
                  cx={MID + s * 24}
                  cy={y}
                  rx={16 - i}
                  ry={12 - i}
                  fill={`${tone("vnc")}1E`}
                  stroke={tone("vnc")}
                  strokeWidth={1.3}
                />
              )),
            )}
          </g>
          <g fill="none" stroke={tone("vnc")} strokeWidth={2.2} strokeLinecap="round" opacity={0.7}>
            {NEUROMERES.map((y, i) =>
              SIDES.map((s) => {
                const hw = hwAt(y);
                const len = 38 - i * 3;
                return (
                  <path
                    key={`n${y}-${s}`}
                    d={`M${MID + s * hw} ${y} C${MID + s * (hw + len * 0.5)} ${y + 4} ${MID + s * (hw + len * 0.8)} ${y + 12} ${MID + s * (hw + len)} ${y + 22}`}
                  />
                );
              }),
            )}
            {SIDES.map((s) => (
              <path
                key={`w${s}`}
                d={`M${MID + s * 51} 326 C${MID + s * 64} 322 ${MID + s * 72} 314 ${MID + s * 78} 306`}
                strokeWidth={1.8}
              />
            ))}
            {SIDES.map((s) => (
              <path
                key={`a${s}`}
                d={`M${MID + s * 5} 461 C${MID + s * 9} 474 ${MID + s * 13} 482 ${MID + s * 15} 494`}
                strokeWidth={1.8}
              />
            ))}
          </g>
        </g>

        {/* cervical connective — the only road between brain and cord */}
        <g fill="none" stroke={tone("vnc")} strokeWidth={2.2} opacity={on("vnc") * 0.85}>
          <path d="M196 230 C194 246 194 256 196 267" />
          <path d="M224 230 C226 246 226 256 224 267" />
        </g>

        {/* the cells themselves */}
        <g clipPath={`url(#brain-${uid})`}>
          {cells.map((d, i) =>
            d.t <= filled ? (
              <circle
                key={i}
                cx={d.x}
                cy={d.y}
                r={d.r}
                fill={tone(d.region)}
                opacity={d.o * on(d.region)}
              />
            ) : null,
          )}
        </g>

        {/* long-range wiring, drawing itself in as the map is reconstructed */}
        {wire > 0 ? (
          <g
            fill="none"
            stroke={accent}
            strokeLinecap="round"
            strokeDasharray={1}
            strokeDashoffset={1 - wire}
          >
            {/* optic lobe → central brain */}
            {SIDES.map((s) =>
              [0, 1, 2].map((i) => (
                <path
                  key={`o${s}-${i}`}
                  d={`M${MID + s * 128} ${162 + i * 16} C${MID + s * 100} ${160 + i * 14} ${MID + s * 80} ${150 + i * 18} ${MID + s * 56} ${146 + i * 26}`}
                  pathLength={1}
                  strokeWidth={1.6}
                  opacity={0.7 * on("optic")}
                />
              )),
            )}
            {/* the commissure across the midline */}
            <path
              d="M182 152 Q210 130 238 152"
              pathLength={1}
              strokeWidth={1.8}
              opacity={0.75 * on("central")}
            />
            {/* descending neurons: brain → cord → legs */}
            {[
              "M205 208 C203 236 200 252 201 270 C203 294 192 296 180 302",
              "M210 210 C210 240 209 258 210 276 C211 320 208 342 207 368",
              "M215 208 C217 236 220 252 219 270 C221 296 232 302 242 308",
            ].map((d) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                strokeWidth={1.8}
                opacity={0.8 * on("vnc")}
              />
            ))}
          </g>
        ) : null}
      </svg>

      {mark ? (
        <div
          style={{
            marginTop: -18,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            color: accent,
            opacity: interpolate(frame, [mark.at ?? delay, (mark.at ?? delay) + 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {mark.label}
        </div>
      ) : null}
    </div>
  );
};
