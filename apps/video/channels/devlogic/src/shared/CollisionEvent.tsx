import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type ParticleKind =
  | "muon"
  | "electron"
  | "photon"
  | "hadron"
  | "neutral"
  | "jet"
  | "unknown";

export type EventParticle = {
  kind: ParticleKind;
  /** Initial direction in the transverse plane, degrees (0 = right, 90 = down). */
  angle: number;
  /** Signed bend in the magnetic field. 0 is straight; ±2 is a soft track. */
  curve?: number;
  /** 0–1. Sets the length of the calorimeter tower it leaves. */
  energy?: number;
  /** Text tagged at the track's end while the truth layer is visible. */
  label?: string;
  /** Frame this particle starts flying. Defaults to `drawAt`. */
  at?: number;
  /** Overrides the particle's own colour on the truth layer. */
  color?: string;
};

/** Normalised radii (1 = edge of the display) of the detector's shells. */
const R = {
  pipe: 0.035,
  tracker: [0.09, 0.15, 0.21, 0.27, 0.33, 0.39],
  ecal: [0.44, 0.54] as const,
  hcal: [0.57, 0.73] as const,
  solenoid: 0.76,
  muon: [0.81, 0.88, 0.95],
};

/** How far each kind of particle gets before the material stops it. */
const REACH: Record<ParticleKind, number> = {
  muon: 0.99,
  electron: 0.5,
  photon: 0.5,
  hadron: 0.66,
  neutral: 0.66,
  jet: 0.66,
  unknown: 0.62,
};

const CHARGED: Record<ParticleKind, boolean> = {
  muon: true,
  electron: true,
  photon: false,
  hadron: true,
  neutral: false,
  jet: true,
  unknown: true,
};

const KIND_COLOR: Record<ParticleKind, string> = {
  muon: C.neon,
  electron: "#7FF7E6",
  photon: C.white,
  hadron: C.teal,
  neutral: C.gray,
  jet: C.neon,
  unknown: C.qwen,
};

const rnd = (seed: number, k: number) => {
  const s = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type Pt = { x: number; y: number; r: number };

/** One charged-particle arc (or a straight line when `curve` is 0), sampled
 * by path length from `origin` until it reaches `reach`. */
const trace = (angle: number, curve: number, reach: number, origin = { x: 0, y: 0 }) => {
  const th = (angle * Math.PI) / 180;
  const pts: Pt[] = [];
  const steps = 48;
  const sMax = reach * 1.6;
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * sMax;
    let x: number;
    let y: number;
    if (Math.abs(curve) < 1e-3) {
      x = origin.x + Math.cos(th) * s;
      y = origin.y + Math.sin(th) * s;
    } else {
      const k = curve * 0.9;
      x = origin.x + (Math.sin(th + k * s) - Math.sin(th)) / k;
      y = origin.y + (-Math.cos(th + k * s) + Math.cos(th)) / k;
    }
    const r = Math.hypot(x, y);
    pts.push({ x, y, r });
    if (r >= reach) break;
  }
  return pts;
};

type Track = {
  pts: Pt[];
  charged: boolean;
  color: string;
  at: number;
  /** Where the track meets each tracker layer — the hits. */
  hits: { x: number; y: number; t: number }[];
  muonHits: { x: number; y: number; t: number }[];
  /** Calorimeter tower: angle it enters at, and the radial span it covers. */
  tower: { angle: number; from: number; to: number; ecal: boolean; t: number } | null;
  label?: string;
  displaced?: { x: number; y: number };
};

const crossings = (pts: Pt[], radii: number[]) => {
  const out: { x: number; y: number; t: number }[] = [];
  for (const rad of radii) {
    const i = pts.findIndex((p) => p.r >= rad);
    if (i > 0) out.push({ x: pts[i].x, y: pts[i].y, t: i / (pts.length - 1) });
  }
  return out;
};

const tower = (pts: Pt[], kind: ParticleKind, energy: number) => {
  const em = kind === "electron" || kind === "photon";
  const inner = R.ecal[0];
  const i = pts.findIndex((p) => p.r >= inner);
  if (i < 0) return null;
  const p = pts[i];
  const span = kind === "muon" ? 0.06 : em ? (R.ecal[1] - R.ecal[0]) * (0.45 + energy * 0.55) : (R.hcal[1] - R.ecal[0]) * (0.35 + energy * 0.65);
  return {
    angle: Math.atan2(p.y, p.x),
    from: inner,
    to: inner + span,
    ecal: em,
    t: i / (pts.length - 1),
  };
};

const buildTrack = (p: EventParticle, at: number, seed: number, idx: number): Track[] => {
  const energy = p.energy ?? 0.5;
  const charged = CHARGED[p.kind];
  const curve = charged ? p.curve ?? 0 : 0;
  const color = p.color ?? KIND_COLOR[p.kind];

  if (p.kind === "jet") {
    // A jet is a cone: several soft charged tracks plus one wide deposit.
    const n = 5 + Math.round(energy * 4);
    return Array.from({ length: n }, (_, j) => {
      const a = p.angle + (rnd(seed + idx, j) - 0.5) * 22;
      const c = (rnd(seed + idx, j + 40) - 0.5) * 3.2;
      const pts = trace(a, c, REACH.jet - rnd(seed + idx, j + 80) * 0.08);
      return {
        pts,
        charged: true,
        color,
        at: at + Math.round(rnd(seed + idx, j + 9) * 4),
        hits: crossings(pts, R.tracker),
        muonHits: [],
        tower: tower(pts, "hadron", energy * (0.5 + rnd(seed + idx, j + 3) * 0.5)),
        label: j === 0 ? p.label : undefined,
      };
    });
  }

  if (p.kind === "unknown") {
    // Something that flies out unseen and turns into two tracks well away
    // from the collision point: a shape nothing ordinary makes.
    const th = (p.angle * Math.PI) / 180;
    const v = { x: Math.cos(th) * 0.24, y: Math.sin(th) * 0.24 };
    const legs = [-1, 1].map((side) => {
      const pts = trace(p.angle + side * 24, side * 1.4, REACH.unknown, v).filter((q) => q.r >= 0.24);
      return {
        pts,
        charged: true,
        color,
        at: at + 10,
        hits: crossings(pts, R.tracker.filter((r) => r > 0.25)),
        muonHits: [],
        tower: tower(pts, "hadron", energy),
        label: side === 1 ? p.label : undefined,
        displaced: v,
      };
    });
    return legs;
  }

  const pts = trace(p.angle, curve, REACH[p.kind]);
  return [
    {
      pts,
      charged,
      color,
      at,
      hits: charged ? crossings(pts, R.tracker) : [],
      muonHits: p.kind === "muon" ? crossings(pts, R.muon) : [],
      tower: tower(pts, p.kind, energy),
      label: p.label,
    },
  ];
};

/** A plausible ordinary event for the mini displays in a wall of them. */
export const randomEvent = (seed: number, count = 7): EventParticle[] => {
  const kinds: ParticleKind[] = ["hadron", "hadron", "photon", "electron", "jet", "hadron", "muon", "neutral"];
  return Array.from({ length: count }, (_, i) => ({
    kind: kinds[Math.floor(rnd(seed, i) * kinds.length)],
    angle: rnd(seed, i + 20) * 360,
    curve: (rnd(seed, i + 50) - 0.5) * 3,
    energy: 0.25 + rnd(seed, i + 70) * 0.75,
  }));
};

/**
 * A collider event display: the detector seen end-on — tracker layers,
 * electromagnetic and hadronic calorimeters, solenoid, muon chambers — and
 * the particles of one collision flying out through it.
 *
 * The point it exists to make is the split between what *happened* and what
 * the detector *records*. Those are two layers here, each with its own
 * opacity: `truth` is the particles themselves (the tracks and their names,
 * the answer key), `signals` is everything the hardware actually sees (a dot
 * where a track crossed a sensor layer, a tower of deposited energy, hits in
 * the muon chambers). A real event is `truth={0}`: dots and towers and nothing
 * that says what made them. A simulated one can show both, and can fade the
 * truth away to leave exactly the signals a real event would have left.
 *
 * Each kind leaves the signature physics says it leaves — a muon crosses
 * everything, an electron or photon stops in the ECAL (a photon without a
 * track), hadrons reach the HCAL, a jet is a cone of soft tracks — so the same
 * component can tag "this trail is a muon" honestly. `unknown` decays away
 * from the collision point into two tracks: an anomaly-shaped event.
 *
 * Signals light up as the particle reaches them (`drawAt` → `drawOver`), so
 * the recording happens *because* the particle passed, never before.
 * `blueprint` draws the detector alone as dashed drafting lines — a design
 * that does not exist yet.
 */
export const CollisionEvent: React.FC<{
  particles?: EventParticle[];
  /** With no `particles`, a random ordinary event from this seed. */
  seed?: number;
  count?: number;
  size?: number;
  /** 0–1 opacity of the truth layer: tracks and their labels. */
  truth?: number;
  /** 0–1 opacity of the signals layer: hits and energy deposits. */
  signals?: number;
  /** Frame the collision happens. */
  drawAt?: number;
  /** Frames the particles take to cross the detector. */
  drawOver?: number;
  /** Flash at the collision point. */
  burst?: boolean;
  blueprint?: boolean;
  /** Detector shells' opacity — lower it for small tiles. */
  detector?: number;
  labels?: boolean;
  accent?: string;
  signalColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  particles,
  seed = 1,
  count = 7,
  size = 720,
  truth = 1,
  signals = 1,
  drawAt = 0,
  drawOver = 30,
  burst = true,
  blueprint = false,
  detector = 1,
  labels = true,
  accent = C.neon,
  signalColor = C.white,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const list = useMemo(() => particles ?? randomEvent(seed, count), [particles, seed, count]);
  const tracks = useMemo(
    () => list.flatMap((p, i) => buildTrack(p, p.at ?? drawAt, seed, i)),
    [list, drawAt, seed],
  );

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const h = size / 2;
  const P = (v: number) => v * h * 0.98;
  const small = size < 300;
  const shell = blueprint ? accent : C.teal;
  const dash = blueprint ? "10 7" : undefined;

  const progress = (at: number) =>
    interpolate(frame, [at, at + drawOver], [0, 1], { ...clamp, easing: EASE });

  const flash = interpolate(frame, [drawAt - 2, drawAt + 3, drawAt + 22], [0, 1, 0], clamp);
  const ring = interpolate(frame, [drawAt, drawAt + 24], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width: size, height: size, opacity: enter, ...style }}>
      <svg
        width={size}
        height={size}
        viewBox={`${-h} ${-h} ${size} ${size}`}
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        <g opacity={detector}>
          {/* Calorimeter bands */}
          <circle r={P((R.ecal[0] + R.ecal[1]) / 2)} fill="none" stroke={shell} strokeOpacity={blueprint ? 0.8 : 0.16} strokeWidth={blueprint ? 1.6 : P(R.ecal[1] - R.ecal[0])} strokeDasharray={dash} />
          <circle r={P((R.hcal[0] + R.hcal[1]) / 2)} fill="none" stroke={shell} strokeOpacity={blueprint ? 0.8 : 0.1} strokeWidth={blueprint ? 1.6 : P(R.hcal[1] - R.hcal[0])} strokeDasharray={dash} />
          {blueprint ? (
            <>
              <circle r={P(R.ecal[0])} fill="none" stroke={shell} strokeOpacity={0.5} strokeWidth={1} strokeDasharray={dash} />
              <circle r={P(R.hcal[1])} fill="none" stroke={shell} strokeOpacity={0.5} strokeWidth={1} strokeDasharray={dash} />
            </>
          ) : null}
          {/* Tracker layers */}
          {R.tracker.map((r) => (
            <circle key={r} r={P(r)} fill="none" stroke={shell} strokeOpacity={blueprint ? 0.55 : 0.32} strokeWidth={small ? 0.8 : 1.2} strokeDasharray={dash} />
          ))}
          <circle r={P(R.solenoid)} fill="none" stroke={C.gray} strokeOpacity={blueprint ? 0.6 : 0.35} strokeWidth={small ? 1.5 : 3} strokeDasharray={dash} />
          {/* Muon chambers: segmented rings */}
          {R.muon.map((r) => (
            <circle
              key={r}
              r={P(r)}
              fill="none"
              stroke={shell}
              strokeOpacity={blueprint ? 0.7 : 0.28}
              strokeWidth={small ? 3 : P(0.035)}
              strokeDasharray={`${P(r) * 0.42} ${P(r) * 0.08}`}
            />
          ))}
          <circle r={P(R.pipe)} fill="none" stroke={C.gray} strokeOpacity={0.6} strokeWidth={1} />
          {blueprint ? (
            <>
              <line x1={-P(1)} x2={P(1)} y1={0} y2={0} stroke={accent} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="4 6" />
              <line y1={-P(1)} y2={P(1)} x1={0} x2={0} stroke={accent} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="4 6" />
            </>
          ) : null}
        </g>

        {!blueprint && burst ? (
          <>
            <circle r={P(0.05 + ring * 0.2)} fill="none" stroke={accent} strokeOpacity={(1 - ring) * 0.8} strokeWidth={2} />
            <circle r={P(0.07)} fill={C.white} opacity={flash} style={{ filter: `drop-shadow(0 0 ${small ? 6 : 18}px ${accent})` }} />
          </>
        ) : null}

        {/* Signals: energy towers, then hits */}
        <g opacity={signals}>
          {tracks.map((t, i) => {
            if (!t.tower) return null;
            const p = progress(t.at);
            // Capped below 1 so the range never collapses when the tower sits
            // on the last sample — `interpolate` throws on a flat range.
            const grow = interpolate(p, [Math.min(t.tower.t, 0.9), Math.min(1, t.tower.t + 0.2)], [0, 1], clamp);
            if (grow <= 0) return null;
            const w = small ? 0.09 : 0.075;
            const a = t.tower.angle;
            const r0 = P(t.tower.from);
            const r1 = P(t.tower.from + (t.tower.to - t.tower.from) * grow);
            const corner = (rad: number, da: number) => `${Math.cos(a + da) * rad},${Math.sin(a + da) * rad}`;
            const tint = t.tower.ecal ? accent : C.teal;
            return (
              <polygon
                key={`t${i}`}
                points={`${corner(r0, -w / 2)} ${corner(r1, -w / 2)} ${corner(r1, w / 2)} ${corner(r0, w / 2)}`}
                fill={tint}
                fillOpacity={0.75}
                stroke={tint}
                strokeWidth={1}
                style={{ filter: small ? undefined : `drop-shadow(0 0 6px ${tint})` }}
              />
            );
          })}
          {tracks.flatMap((t, i) =>
            [...t.hits, ...t.muonHits].map((hit, j) => {
              const on = progress(t.at) >= hit.t;
              if (!on) return null;
              return (
                <circle
                  key={`h${i}-${j}`}
                  cx={P(hit.x)}
                  cy={P(hit.y)}
                  r={small ? 1.6 : 3.4}
                  fill={signalColor}
                  style={{ filter: small ? undefined : `drop-shadow(0 0 4px ${signalColor})` }}
                />
              );
            }),
          )}
        </g>

        {/* Truth: the particles themselves */}
        <g opacity={truth}>
          {tracks.map((t, i) => {
            const p = progress(t.at);
            if (p <= 0 || t.pts.length < 2) return null;
            const n = Math.max(2, Math.ceil(p * t.pts.length));
            const pts = t.pts.slice(0, n);
            const d = pts.map((q, k) => `${k === 0 ? "M" : "L"}${P(q.x).toFixed(1)},${P(q.y).toFixed(1)}`).join(" ");
            return (
              <g key={`p${i}`}>
                {t.displaced ? (
                  <line x1={0} y1={0} x2={P(t.displaced.x)} y2={P(t.displaced.y)} stroke={t.color} strokeOpacity={0.6} strokeWidth={small ? 0.8 : 1.6} strokeDasharray="5 5" />
                ) : null}
                <path
                  d={d}
                  fill="none"
                  stroke={t.color}
                  strokeWidth={small ? 1.1 : t.charged ? 2.6 : 1.8}
                  strokeDasharray={t.charged ? undefined : "8 6"}
                  strokeLinecap="round"
                  style={{ filter: small ? undefined : `drop-shadow(0 0 6px ${t.color})` }}
                />
              </g>
            );
          })}
        </g>
      </svg>

      {labels && !small
        ? tracks.map((t, i) => {
            if (!t.label || t.pts.length === 0) return null;
            const end = t.pts[t.pts.length - 1];
            const p = progress(t.at);
            const o = interpolate(p, [0.85, 1], [0, 1], clamp) * truth;
            const ux = end.x / (end.r || 1);
            const uy = end.y / (end.r || 1);
            return (
              <div
                key={`l${i}`}
                style={{
                  position: "absolute",
                  left: h + P(end.x) + ux * 34,
                  top: h + P(end.y) + uy * 34,
                  translate: "-50% -50%",
                  padding: "4px 12px",
                  borderRadius: 8,
                  background: `${C.bgDeep}dd`,
                  border: `1px solid ${t.color}88`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: t.color,
                  whiteSpace: "nowrap",
                  opacity: o,
                }}
              >
                {t.label}
              </div>
            );
          })
        : null}
    </div>
  );
};
