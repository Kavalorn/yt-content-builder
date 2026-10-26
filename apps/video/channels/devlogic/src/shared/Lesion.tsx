import React, { useId } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "./theme";

export type LesionKind = "melanoma" | "naevus" | "keratosis";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type Pt = [number, number];

/** Closed smooth outline through polar points: midpoint-quadratic smoothing. */
const outline = (pts: Pt[]) => {
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = pts.length;
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M ${m0[0].toFixed(2)} ${m0[1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += ` Q ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  }
  return `${d} Z`;
};

/** Border irregularity per kind: [low-frequency amplitude, notch amplitude]. */
const SHAPE: Record<LesionKind, [number, number]> = {
  melanoma: [0.15, 0.035],
  naevus: [0.022, 0.004],
  keratosis: [0.055, 0.012],
};

const BASE: Record<LesionKind, [string, string, string]> = {
  melanoma: ["#21110B", "#3E2318", "#744632"],
  naevus: ["#633A25", "#85563A", "#A77352"],
  keratosis: ["#73533A", "#8E6C4D", "#A6845F"],
};

/**
 * A skin lesion drawn in code, in the two ways a dermatologist photographs
 * one: the ordinary clinical close-up (a small spot on a patch of skin, lit by
 * the room) and the dermoscopic view (the same spot filling a round, evenly
 * lit lens field, with the structures inside it visible).
 *
 * Real lesion photographs are almost never free to put on YouTube — the big
 * dermatology archives are research-only or non-commercial — so a film about
 * skin-cancer AI needs a lesion it owns. This one is stylised on purpose, but
 * each `kind` carries the textbook signs a viewer can actually see:
 * `melanoma` is asymmetric, notched and multi-coloured (black blotch,
 * blue-white veil, regression, streaks at the rim); `naevus` is round, even
 * and brown with a regular pigment network; `keratosis` (seborrhoeic) is the
 * "stuck-on" warty one — sharp edge, brain-like ridges, white milia-like dots.
 * Same `seed`, same lesion, so one spot can be shown clinical and dermoscopic
 * side by side.
 *
 * Motion is only the entrance (fade + rise). Sizes are fixed per instance —
 * a lesion "growing over time" is several instances, never a scale tween.
 */
export const Lesion: React.FC<{
  kind: LesionKind;
  view?: "clinical" | "dermoscopic";
  size?: number;
  seed?: number;
  /** Lesion radius as a share of its default (time-series growth, rule 5: no tween). */
  extent?: number;
  /** Graticule colour on the dermoscope ring. */
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ kind, view = "dermoscopic", size = 480, seed = 3, extent = 1, accent = C.teal, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const e = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const dermo = view === "dermoscopic";

  const rand = rng(seed * 7919 + (kind === "melanoma" ? 11 : kind === "naevus" ? 23 : 37));
  const R = (dermo ? 58 : 25) * extent * (kind === "melanoma" ? 1.05 : 1);
  const [lo, notch] = SHAPE[kind];
  const harmonics = [2, 3, 4, 5].map((k) => ({ k, a: rand() * lo, p: rand() * Math.PI * 2 }));
  const notches = [9, 11, 13].map((k) => ({ k, a: rand() * notch, p: rand() * Math.PI * 2 }));
  const radius = (t: number) =>
    R *
    (1 +
      harmonics.reduce((s, h) => s + h.a * Math.sin(h.k * t + h.p), 0) +
      notches.reduce((s, h) => s + h.a * Math.sin(h.k * t + h.p), 0));
  const cx = 100 + (dermo ? (rand() - 0.5) * 6 : 0);
  const cy = 100 + (dermo ? (rand() - 0.5) * 6 : 0);
  const pts: Pt[] = Array.from({ length: 64 }, (_, i) => {
    const t = (i / 64) * Math.PI * 2;
    const r = radius(t);
    return [cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.92];
  });
  const shape = outline(pts);
  const inside = (spread: number): Pt => {
    const t = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * radius(t) * spread;
    return [cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.92];
  };
  const [b0, b1, b2] = BASE[kind];
  const id = (s: string) => `${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;

  const dots = (n: number, spread: number, rMin: number, rMax: number) =>
    Array.from({ length: n }, () => {
      const [x, y] = inside(spread);
      return { x, y, r: rMin + rand() * (rMax - rMin) };
    });

  const melanomaDetail = () => {
    const blotch = inside(0.45);
    const veil = inside(0.5);
    const red = inside(0.55);
    const reg = inside(0.5);
    const s = R / 58;
    return (
      <>
        <ellipse cx={red[0]} cy={red[1]} rx={26 * s} ry={18 * s} fill="#8E3B36" opacity={0.55} filter={url("soft")} />
        <ellipse cx={blotch[0]} cy={blotch[1]} rx={24 * s} ry={17 * s} fill="#0E0705" opacity={0.9} filter={url("soft")} />
        <ellipse cx={veil[0]} cy={veil[1]} rx={20 * s} ry={15 * s} fill="#7F8DAA" opacity={0.6} filter={url("soft")} />
        <ellipse cx={reg[0]} cy={reg[1]} rx={13 * s} ry={9 * s} fill="#EAD7CC" opacity={0.4} filter={url("soft")} />
        {dermo
          ? dots(46, 0.95, 0.7, 2.2).map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#150A06" opacity={0.75} />
            ))
          : null}
      </>
    );
  };

  const keratosisDetail = () => {
    const ridges = Array.from({ length: 8 }, (_, i) => {
      const y0 = cy - R + ((i + 0.5) / 8) * R * 2;
      const amp = 3 + rand() * 4;
      const ph = rand() * 6;
      const seg = Array.from({ length: 13 }, (_, j) => {
        const x = cx - R * 1.1 + (j / 12) * R * 2.2;
        return `${j === 0 ? "M" : "L"} ${x.toFixed(1)} ${(y0 + Math.sin(j * 1.3 + ph) * amp).toFixed(1)}`;
      }).join(" ");
      return <path key={i} d={seg} stroke="#4E3423" strokeWidth={dermo ? 2.4 : 1.4} fill="none" opacity={0.65} strokeLinecap="round" />;
    });
    return (
      <>
        {ridges}
        {dots(dermo ? 9 : 4, 0.8, dermo ? 1.6 : 0.8, dermo ? 3 : 1.4).map((d, i) => (
          <circle key={`m${i}`} cx={d.x} cy={d.y} r={d.r} fill="#F6EEE2" opacity={0.85} />
        ))}
        {dots(dermo ? 7 : 3, 0.8, dermo ? 1.4 : 0.7, dermo ? 2.6 : 1.2).map((d, i) => (
          <circle key={`c${i}`} cx={d.x} cy={d.y} r={d.r} fill="#2A190F" opacity={0.85} />
        ))}
      </>
    );
  };

  const streaks = dermo && kind === "melanoma"
    ? Array.from({ length: 11 }, () => {
        const t = rand() * Math.PI * 2;
        const r = radius(t);
        const r2 = r * (1.06 + rand() * 0.1);
        return {
          x1: cx + Math.cos(t) * r * 0.92,
          y1: cy + Math.sin(t) * r * 0.92 * 0.92,
          x2: cx + Math.cos(t) * r2,
          y2: cy + Math.sin(t) * r2 * 0.92,
        };
      })
    : [];

  const creases = !dermo
    ? Array.from({ length: 6 }, (_, i) => {
        const y = 22 + i * 30 + rand() * 10;
        return `M -10 ${y.toFixed(1)} Q 100 ${(y + (rand() - 0.5) * 30).toFixed(1)} 210 ${(y + (rand() - 0.5) * 16).toFixed(1)}`;
      })
    : [];
  const pores = Array.from({ length: dermo ? 40 : 90 }, () => ({ x: rand() * 200, y: rand() * 200, r: 0.3 + rand() * 0.6 }));

  return (
    <div
      style={{
        width: size,
        height: size,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [24, 0])}px`,
        flexShrink: 0,
        ...style,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 200 200" style={{ display: "block", overflow: "visible" }}>
        <defs>
          <radialGradient id={id("skin")} cx={dermo ? "50%" : "38%"} cy={dermo ? "50%" : "34%"} r="75%">
            <stop offset="0%" stopColor={dermo ? "#EFC8B0" : "#DCAC92"} />
            <stop offset="65%" stopColor={dermo ? "#E1AE94" : "#BD8A72"} />
            <stop offset="100%" stopColor={dermo ? "#C48B74" : "#8E5F4D"} />
          </radialGradient>
          <radialGradient id={id("les")} cx="48%" cy="46%" r="60%">
            <stop offset="0%" stopColor={b0} />
            <stop offset="60%" stopColor={b1} />
            <stop offset="100%" stopColor={b2} />
          </radialGradient>
          <pattern id={id("net")} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
            <path d="M 0 0 L 7 0 M 0 0 L 0 7" stroke="#3E2216" strokeWidth="0.9" fill="none" />
          </pattern>
          <clipPath id={id("field")}>
            {dermo ? <circle cx="100" cy="100" r="92" /> : <rect x="0" y="0" width="200" height="200" rx="16" />}
          </clipPath>
          <clipPath id={id("shape")}>
            <path d={shape} />
          </clipPath>
          <filter id={id("soft")} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={dermo ? 4 : 2} />
          </filter>
          <filter id={id("edge")} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={kind === "naevus" ? (dermo ? 1.6 : 0.9) : 0.35} />
          </filter>
          <filter id={id("lift")} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="1.2" dy="2" stdDeviation="2" floodColor="#3A2016" floodOpacity="0.45" />
          </filter>
        </defs>

        {dermo ? <circle cx="100" cy="100" r="99" fill="#07090B" /> : null}
        <g clipPath={url("field")}>
          <rect x="0" y="0" width="200" height="200" fill={url("skin")} />
          {creases.map((d, i) => (
            <path key={i} d={d} stroke="#6E4637" strokeWidth="0.8" fill="none" opacity={0.28} />
          ))}
          {pores.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#7A4D3D" opacity={0.25} />
          ))}
          <g filter={kind === "keratosis" ? url("lift") : undefined}>
            <path d={shape} fill={url("les")} filter={url("edge")} />
          </g>
          <g clipPath={url("shape")}>
            {kind === "melanoma" ? melanomaDetail() : null}
            {kind === "keratosis" ? keratosisDetail() : null}
            {kind === "naevus" && dermo ? <rect x="0" y="0" width="200" height="200" fill={url("net")} opacity={0.55} /> : null}
          </g>
          {streaks.map((s, i) => (
            <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#1A0D08" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
          ))}
          {!dermo ? (
            <ellipse cx="70" cy="56" rx="60" ry="34" fill="#FFFFFF" opacity={0.07} />
          ) : null}
        </g>
        {dermo ? (
          <g>
            <circle cx="100" cy="100" r="92" fill="none" stroke={accent} strokeOpacity={0.55} strokeWidth="1.2" />
            {Array.from({ length: 36 }, (_, i) => {
              const t = (i / 36) * Math.PI * 2;
              const r1 = 92;
              const r2 = i % 3 === 0 ? 86 : 89;
              return (
                <line
                  key={i}
                  x1={100 + Math.cos(t) * r1}
                  y1={100 + Math.sin(t) * r1}
                  x2={100 + Math.cos(t) * r2}
                  y2={100 + Math.sin(t) * r2}
                  stroke={accent}
                  strokeOpacity={0.6}
                  strokeWidth="1"
                />
              );
            })}
          </g>
        ) : (
          <rect x="0.5" y="0.5" width="199" height="199" rx="16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        )}
      </svg>
    </div>
  );
};
