import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

type Seg = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
  kind: "own" | "extra" | "foreign" | "orphan";
};

const rnd = (i: number, k: number, seed: number) => {
  const x = Math.sin(i * 73.1 + k * 29.7 + seed * 41.3) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A single reconstructed neuron, drawn as the branching arbor it is — the
 * object every segmentation error and every anatomical sex difference in this
 * film is a statement about. `extra` adds branches the other arbor does not
 * have; `fault` breaks the reconstruction the way the pipelines break it.
 */
export const NeuronArbor: React.FC<{
  width?: number;
  height?: number;
  seed?: number;
  depth?: number;
  color?: string;
  /** Branches this arbor has and its counterpart does not. */
  extra?: number;
  extraColor?: string;
  extraAt?: number;
  /** `merge` fuses a foreign cell into this one; `split` breaks it in half. */
  fault?: "merge" | "split";
  faultColor?: string;
  faultAt?: number;
  label?: string;
  sub?: string;
  delay?: number;
  growOver?: number;
  style?: React.CSSProperties;
}> = ({
  width = 380,
  height = 400,
  seed = 1,
  depth = 5,
  color = C.neon,
  extra = 0,
  extraColor = C.qwen,
  extraAt = 0,
  fault,
  faultColor = C.danger,
  faultAt = 0,
  label,
  sub,
  delay = 0,
  growOver = 34,
  style,
}) => {
  const frame = useCurrentFrame();

  const segs: Seg[] = [];
  const tips: { x: number; y: number; a: number; d: number }[] = [];

  const grow = (
    x: number,
    y: number,
    angle: number,
    len: number,
    d: number,
    id: number,
    kind: Seg["kind"],
  ) => {
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    segs.push({ x1: x, y1: y, x2, y2, depth: d, kind });
    if (d >= depth) {
      tips.push({ x: x2, y: y2, a: angle, d });
      return;
    }
    const branches = d === 0 ? 2 : rnd(id, d, seed) > 0.78 ? 1 : 2;
    for (let b = 0; b < branches; b += 1) {
      const spread = 0.42 + rnd(id, b + d * 5, seed) * 0.34;
      const dir = branches === 1 ? (rnd(id, b + 3, seed) - 0.5) * 0.6 : b === 0 ? -spread : spread;
      grow(x2, y2, angle + dir, len * (0.7 + rnd(id, b + 9, seed) * 0.12), d + 1, id * 3 + b + 1, kind);
    }
  };

  grow(width / 2, height - 12, -Math.PI / 2, height * 0.3, 0, 1, "own");

  // Branches that only this arbor has.
  const extraSegs: Seg[] = [];
  for (let i = 0; i < extra; i += 1) {
    const t = tips[Math.floor(rnd(i, 17, seed) * tips.length) % tips.length];
    const a = t.a + (i % 2 === 0 ? -0.55 : 0.55);
    const len = height * 0.11;
    extraSegs.push({
      x1: t.x,
      y1: t.y,
      x2: t.x + Math.cos(a) * len,
      y2: t.y + Math.sin(a) * len,
      depth: depth + 1,
      kind: "extra",
    });
  }

  // A second cell fused into this one, or this one broken in two.
  const faultSegs: Seg[] = [];
  let breakPoint: { x: number; y: number } | null = null;
  if (fault === "merge") {
    const anchor = segs[Math.floor(segs.length * 0.35)];
    const before = segs.length;
    grow(anchor.x2, anchor.y2, -Math.PI / 2 + 1.15, height * 0.17, depth - 2, 97, "foreign");
    faultSegs.push(...segs.splice(before));
    breakPoint = { x: anchor.x2, y: anchor.y2 };
  }
  if (fault === "split") {
    const cut = Math.floor(segs.length * 0.55);
    breakPoint = { x: segs[cut].x1, y: segs[cut].y1 };
    for (let i = cut; i < segs.length; i += 1) segs[i].kind = "orphan";
  }

  const faultP = interpolate(frame, [faultAt, faultAt + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const draw = (s: Seg, i: number, at: number, tint: string, opacity: number) => {
    const d = at + s.depth * (growOver / (depth + 2));
    const p = interpolate(frame, [d, d + 12], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    if (p <= 0) return null;
    return (
      <line
        key={`${tint}-${i}`}
        x1={s.x1}
        y1={s.y1}
        x2={s.x1 + (s.x2 - s.x1) * p}
        y2={s.y1 + (s.y2 - s.y1) * p}
        stroke={tint}
        strokeWidth={Math.max(1.4, 5.5 - s.depth * 0.85)}
        strokeLinecap="round"
        opacity={opacity}
      />
    );
  };

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
        <g style={{ filter: `drop-shadow(0 0 8px ${color}55)` }}>
          {segs.map((s, i) =>
            draw(
              s,
              i,
              delay,
              s.kind === "orphan" && faultP > 0 ? `${C.gray}` : color,
              s.kind === "orphan" ? 1 - 0.55 * faultP : 1,
            ),
          )}
        </g>
        {faultSegs.map((s, i) => draw(s, i, faultAt, faultColor, faultP))}
        {extraSegs.map((s, i) => draw(s, i, extraAt, extraColor, 1))}
        {breakPoint ? (
          <g opacity={faultP}>
            <circle
              cx={breakPoint.x}
              cy={breakPoint.y}
              r={17}
              fill="none"
              stroke={faultColor}
              strokeWidth={2.5}
            />
            <line
              x1={breakPoint.x - 7}
              y1={breakPoint.y - 7}
              x2={breakPoint.x + 7}
              y2={breakPoint.y + 7}
              stroke={faultColor}
              strokeWidth={2.5}
            />
            <line
              x1={breakPoint.x + 7}
              y1={breakPoint.y - 7}
              x2={breakPoint.x - 7}
              y2={breakPoint.y + 7}
              stroke={faultColor}
              strokeWidth={2.5}
            />
          </g>
        ) : null}
        {extraSegs.map((s, i) => (
          <circle
            key={`halo-${i}`}
            cx={s.x2}
            cy={s.y2}
            r={13}
            fill="none"
            stroke={extraColor}
            strokeWidth={2}
            opacity={interpolate(frame, [extraAt + 10, extraAt + 26], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            })}
          />
        ))}
      </svg>
      {label ? (
        <div
          style={{
            textAlign: "center",
            marginTop: 8,
            fontFamily: F.bold,
            fontSize: 28,
            color: C.white,
          }}
        >
          {label}
        </div>
      ) : null}
      {sub ? (
        <div
          style={{
            textAlign: "center",
            marginTop: 4,
            fontFamily: F.regular,
            fontSize: 20,
            color: C.gray,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
