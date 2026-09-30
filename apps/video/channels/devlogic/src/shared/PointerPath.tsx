import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "./theme";

/** The arrow pointer, tip at the element's top-left corner. */
export const Cursor: React.FC<{
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 44, color = C.white, style }) => (
  <svg
    width={size}
    height={size * (26 / 22)}
    viewBox="0 0 22 26"
    style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))", ...style }}
  >
    <path
      d="M1 1 L1 20 L6 15.5 L9.5 24 L13 22.5 L9.5 14 L16 14 Z"
      fill={color}
      stroke={C.bgDeep}
      strokeWidth={1.4}
    />
  </svg>
);

type Pt = [number, number];

/**
 * A pointer getting from one spot on a page to a target — and whether it
 * actually *travelled* there.
 *
 * `mode="travel"` walks the cursor along a curved path and drops one tick per
 * sampled position: each tick is one `pointermove` the page receives, spaced
 * by a fixed sample rate so they bunch up where the hand slows down, exactly
 * like the real event stream. `wobble` roughens the path from a clean arc into
 * the messy line a human hand leaves. `mode="teleport"` is the automation
 * tell: nothing in between, the pointer is simply *there*, and the arrival
 * flash plus optional `crosshair` show it landed on the exact centre.
 *
 * Why not `ConsentBanner` / `SubscribeCard`: their cursor is a gesture that
 * serves a button. Here the journey is the subject — trail, event ticks,
 * teleport — and the button is only its end point.
 */
export const PointerPath: React.FC<{
  /** Start point in field pixels; `null` = the pointer was nowhere. */
  from?: Pt | null;
  to: Pt;
  mode?: "travel" | "teleport";
  /** Frame the pointer starts moving (or teleports). */
  moveAt?: number;
  /** Length of the journey in frames (travel mode). */
  travel?: number;
  /** 0 = a clean machine arc, 1 = a shaky human hand. */
  wobble?: number;
  /** Sideways bend of the arc as a share of the distance. */
  curve?: number;
  /** Draw one tick per sampled `pointermove`. */
  ticks?: boolean;
  /** Frames between samples. */
  tickEvery?: number;
  /** Frame of the press; draws a ripple and presses the target. */
  pressAt?: number;
  /** Optional button drawn centred on `to`. */
  target?: { label: string; width?: number; height?: number };
  crosshair?: boolean;
  /** Shows `<counter> ×n` of ticks passed, bottom-left of the field. */
  counter?: string;
  width?: number;
  height?: number;
  accent?: string;
  trailColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  from = [120, 120],
  to,
  mode = "travel",
  moveAt = 20,
  travel = 60,
  wobble = 0,
  curve = 0.18,
  ticks = true,
  tickEvery = 3,
  pressAt,
  target,
  crosshair = false,
  counter,
  width = 1200,
  height = 640,
  accent = C.neon,
  trailColor,
  seed = 1,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const trail = trailColor ?? accent;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const start: Pt = from ?? to;
  const dx = to[0] - start[0];
  const dy = to[1] - start[1];
  const dist = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / dist;
  const ny = dx / dist;
  const bend = curve * dist;

  const pointAt = (t: number): Pt => {
    const u = 1 - t;
    const c1: Pt = [start[0] + dx * 0.3 + nx * bend, start[1] + dy * 0.3 + ny * bend];
    const c2: Pt = [start[0] + dx * 0.7 + nx * bend * 0.6, start[1] + dy * 0.7 + ny * bend * 0.6];
    const bx = u * u * u * start[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * to[0];
    const by = u * u * u * start[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * to[1];
    const n =
      wobble *
      Math.min(dist, 700) *
      0.05 *
      Math.sin(t * Math.PI) *
      (Math.sin(t * 23 + seed) * 0.6 + Math.sin(t * 41 + seed * 2.3) * 0.4);
    return [bx + nx * n, by + ny * n];
  };

  const ease = (f: number) =>
    interpolate(f, [moveAt, moveAt + travel], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE_IO,
    });

  const teleport = mode === "teleport";
  const p = teleport ? (frame >= moveAt ? 1 : 0) : ease(frame);
  const [cx, cy] = pointAt(p);
  const visible = from !== null || frame >= moveAt;

  // Samples at a fixed rate: bunched where the eased pointer is slow.
  const samples: Pt[] = [];
  const sampleFrames: number[] = [];
  if (!teleport) {
    for (let f = moveAt + tickEvery; f <= moveAt + travel; f += tickEvery) {
      samples.push(pointAt(ease(f)));
      sampleFrames.push(f);
    }
  }
  const passed = sampleFrames.filter((f) => frame >= f).length;

  const trailPts: string[] = [];
  if (!teleport && p > 0) {
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * p;
      const [x, y] = pointAt(t);
      trailPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }

  const press =
    pressAt === undefined
      ? 0
      : interpolate(frame, [pressAt, pressAt + 4, pressAt + 12], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const pressed = pressAt !== undefined && frame >= pressAt;
  const ripple =
    pressAt === undefined
      ? 0
      : interpolate(frame, [pressAt, pressAt + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
  const flash = teleport
    ? interpolate(frame, [moveAt, moveAt + 16], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }) * (frame >= moveAt ? 1 : 0)
    : 0;

  const tw = target?.width ?? 260;
  const th = target?.height ?? 84;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        opacity: enter,
        ...style,
      }}
    >
      {target ? (
        <div
          style={{
            position: "absolute",
            left: to[0] - tw / 2,
            top: to[1] - th / 2,
            width: tw,
            height: th,
            borderRadius: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: th * 0.36,
            color: pressed ? C.bgDeep : C.white,
            background: pressed ? accent : C.panel,
            border: `2px solid ${pressed ? accent : `${accent}66`}`,
            boxShadow: pressed ? glow(accent, 0.8) : "none",
            scale: String(1 - press * 0.05),
          }}
        >
          {target.label}
        </div>
      ) : null}

      <svg
        width={width}
        height={height}
        style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
      >
        {crosshair && frame >= moveAt ? (
          <g opacity={0.75}>
            <line x1={to[0]} y1={0} x2={to[0]} y2={height} stroke={trail} strokeWidth={1.5} strokeDasharray="6 8" />
            <line x1={0} y1={to[1]} x2={width} y2={to[1]} stroke={trail} strokeWidth={1.5} strokeDasharray="6 8" />
          </g>
        ) : null}
        {trailPts.length > 1 ? (
          <polyline
            points={trailPts.join(" ")}
            fill="none"
            stroke={trail}
            strokeOpacity={0.45}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {ticks
          ? samples.map(([x, y], i) =>
              frame >= sampleFrames[i] ? (
                <circle key={i} cx={x} cy={y} r={5} fill={trail} opacity={0.9} />
              ) : null,
            )
          : null}
        {ripple > 0 && ripple < 1 ? (
          <circle
            cx={cx}
            cy={cy}
            r={10 + ripple * 60}
            fill="none"
            stroke={accent}
            strokeWidth={3}
            opacity={1 - ripple}
          />
        ) : null}
        {flash > 0 ? (
          <circle cx={to[0]} cy={to[1]} r={24 + (1 - flash) * 50} fill="none" stroke={trail} strokeWidth={4} opacity={flash} />
        ) : null}
      </svg>

      {visible ? (
        <Cursor
          style={{
            position: "absolute",
            left: cx - 2,
            top: cy - 2,
            scale: String(1 - press * 0.14),
            transformOrigin: "top left",
          }}
        />
      ) : null}

      {counter ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            bottom: -8,
            fontFamily: F.mono,
            fontSize: 30,
            color: passed > 0 ? trail : C.gray,
          }}
        >
          {counter} ×{passed}
        </div>
      ) : null}
    </div>
  );
};
