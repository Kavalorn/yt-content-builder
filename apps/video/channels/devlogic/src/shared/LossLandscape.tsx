import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type TerrainRegion = { from: number; to: number; label: string; color?: string; at?: number };
export type BallKey = { at: number; x: number };
export type TerrainGuide = { from: number; to: number; at: number; over?: number; label?: string; color?: string };

/** Catmull-Rom through evenly spaced samples: smooth terrain from a short list. */
const elevation = (profile: number[], x: number) => {
  const n = profile.length;
  const p = Math.max(0, Math.min(1, x)) * (n - 1);
  const i = Math.min(n - 2, Math.floor(p));
  const t = p - i;
  const y0 = profile[Math.max(0, i - 1)];
  const y1 = profile[i];
  const y2 = profile[i + 1];
  const y3 = profile[Math.min(n - 1, i + 2)];
  return (
    0.5 *
    (2 * y1 +
      (-y0 + y2) * t +
      (2 * y0 - 5 * y1 + 4 * y2 - y3) * t * t +
      (-y0 + 3 * y1 - 3 * y2 + y3) * t * t * t)
  );
};

/**
 * An optimiser on a landscape: terrain in profile, named basins, and a ball
 * that rolls where the slope sends it — and, optionally, a guide that lifts
 * it over a ridge it would never cross on its own.
 *
 * The point of drawing it instead of saying it is the *trap*: a basin close
 * to the start that is easy to fall into and hard to leave (a dog basin, a
 * local minimum, a reward hack). `RewardRoutes` draws the same idea as two
 * routes to one goal; this draws why the short route wins — gravity — and
 * what a small push early on (`guide`) changes. `profile` is elevation 0…1
 * sampled evenly left to right; the ball's `x` keyframes are on the same 0…1
 * axis, and its height is always read off the terrain, so it can never float.
 */
export const LossLandscape: React.FC<{
  profile: number[];
  regions?: TerrainRegion[];
  ball?: BallKey[];
  ballColor?: string;
  trail?: boolean;
  guide?: TerrainGuide;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  profile,
  regions = [],
  ball,
  ballColor = C.white,
  trail = true,
  guide,
  width = 1500,
  height = 560,
  accent = C.teal,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const pad = 70;
  const yOf = (x: number) => pad + (1 - elevation(profile, x)) * (height - pad * 2);
  const enter = interpolate(frame, [delay, delay + 24], [0, 1], { ...clamp, easing: EASE });

  const samples = 180;
  let line = "";
  for (let j = 0; j <= samples; j++) {
    const x = j / samples;
    line += `${j === 0 ? "M" : "L"}${(x * width).toFixed(1)} ${yOf(x).toFixed(1)} `;
  }
  const area = `${line} L${width} ${height} L0 ${height} Z`;

  const ballX = (f: number) => {
    if (!ball || ball.length === 0) return null;
    if (f < ball[0].at) return null;
    for (let i = 0; i < ball.length - 1; i++) {
      const a = ball[i];
      const b = ball[i + 1];
      if (f <= b.at) {
        return interpolate(f, [a.at, b.at], [a.x, b.x], { ...clamp, easing: EASE_IO });
      }
    }
    return ball[ball.length - 1].x;
  };
  const bx = ballX(frame);
  const trailDots: number[] = [];
  if (trail && bx !== null) {
    for (let k = 1; k <= 8; k++) {
      const v = ballX(frame - k * 3);
      if (v !== null) trailDots.push(v);
    }
  }

  const guideT = guide
    ? interpolate(frame, [guide.at, guide.at + (guide.over ?? 30)], [0, 1], { ...clamp, easing: EASE })
    : 0;
  const guidePath = guide
    ? (() => {
        const x0 = guide.from * width;
        const x1 = guide.to * width;
        const y0 = yOf(guide.from) - 30;
        const y1 = yOf(guide.to) - 30;
        const top = Math.min(y0, y1) - 160;
        return `M${x0} ${y0} C ${x0 + (x1 - x0) * 0.25} ${top}, ${x0 + (x1 - x0) * 0.75} ${top}, ${x1} ${y1}`;
      })()
    : "";

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible", opacity: enter, ...style }}>
      <defs>
        <linearGradient id="ll-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity={0.35} />
          <stop offset="1" stopColor={accent} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      {regions.map((rg) => {
        const o = interpolate(frame, [rg.at ?? delay, (rg.at ?? delay) + 14], [0, 1], clamp);
        const c = rg.color ?? accent;
        const mid = (rg.from + rg.to) / 2;
        return (
          <g key={rg.label} opacity={o}>
            <rect x={rg.from * width} y={0} width={(rg.to - rg.from) * width} height={height} fill={c} opacity={0.08} />
            <text x={mid * width} y={height + 44} textAnchor="middle" fontFamily={F.mono} fontSize={28} fill={c}>
              {rg.label}
            </text>
          </g>
        );
      })}
      <path d={area} fill="url(#ll-fill)" />
      <path d={line} fill="none" stroke={accent} strokeWidth={4} />
      {guide ? (
        <g opacity={guideT > 0 ? 1 : 0}>
          <path
            d={guidePath}
            pathLength={1}
            fill="none"
            stroke={guide.color ?? C.neon}
            strokeWidth={4}
            strokeDasharray="0.012 0.012"
            strokeDashoffset={0}
            style={{ clipPath: `inset(0 ${(1 - guideT) * 100}% 0 0)` }}
          />
          {guide.label ? (
            <text
              x={((guide.from + guide.to) / 2) * width}
              y={Math.min(yOf(guide.from), yOf(guide.to)) - 150}
              textAnchor="middle"
              fontFamily={F.mono}
              fontSize={28}
              fill={guide.color ?? C.neon}
              opacity={guideT}
            >
              {guide.label}
            </text>
          ) : null}
        </g>
      ) : null}
      {trailDots.map((x, k) => (
        <circle key={k} cx={x * width} cy={yOf(x) - 18} r={8 - k * 0.7} fill={ballColor} opacity={0.35 - k * 0.04} />
      ))}
      {bx !== null ? (
        <circle cx={bx * width} cy={yOf(bx) - 20} r={20} fill={ballColor} style={{ filter: `drop-shadow(0 0 12px ${ballColor})` }} />
      ) : null}
    </svg>
  );
};
