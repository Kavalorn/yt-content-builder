import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, EASE_IO, F } from "./theme";

export type MuxStream = {
  /** Printed at the left end of the stream's own wire. */
  label?: string;
  color: string;
};

/** Smoothstep 0…1. */
const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Several independent streams, either each on its own line or all inside one
 * shared channel — and the move between those two states.
 *
 * `GroupMap` also draws many-to-few, but it wires each consumer to *a*
 * provider: the claim there is ownership, and the lines are static. This
 * component makes the opposite claim, that the streams keep their identity
 * while sharing one physical path, which only reads if they visibly converge
 * into a single drawn channel and come out the far side unchanged. The
 * before/after is the argument, so both states are the same diagram with one
 * parameter moved — nothing appears, nothing is relabelled.
 *
 * `RouteSplit` is thickness as proportion; here every stream is equal and the
 * information is in how many of them fit through one pipe.
 */
export const Multiplex: React.FC<{
  streams: MuxStream[];
  /** Frame the separate wires converge into the shared channel. */
  mergeAt?: number;
  mergeDuration?: number;
  /** Start merged, for scenes that never show the separate state. */
  merged?: boolean;
  /** Caption under the shared channel. */
  pipeLabel?: string;
  /** Caption under the diagram while the streams are still separate. */
  wiresLabel?: string;
  accent?: string;
  /** Channel crossings per second. */
  speed?: number;
  width?: number;
  height?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  streams,
  mergeAt,
  mergeDuration = 30,
  merged = false,
  pipeLabel,
  wiresLabel,
  accent = C.neon,
  speed = 0.3,
  width = 1320,
  height = 460,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const n = streams.length;
  const top = 46;
  const bottom = height - 86;
  const rowY = (i: number) => (n === 1 ? (top + bottom) / 2 : top + (i * (bottom - top)) / (n - 1));
  const cy = (top + bottom) / 2;

  const m = merged
    ? 1
    : mergeAt === undefined
      ? 0
      : interpolate(frame, [mergeAt, mergeAt + mergeDuration], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE_IO,
        });

  const a = 0.33;
  const b = 0.67;
  const pitch = 7;
  const pipeH = (n - 1) * pitch + 46;

  /** Height of stream `i` at horizontal position `x`. */
  const yAt = (i: number, x: number) => {
    const t = x / width;
    const bump = Math.min(ss(a - 0.15, a, t), ss(b + 0.15, b, t));
    const inPipe = cy + (i - (n - 1) / 2) * pitch;
    return rowY(i) + (inPipe - rowY(i)) * m * bump;
  };

  const path = (i: number) => {
    const pts: string[] = [];
    for (let s = 0; s <= 90; s++) {
      const x = (s / 90) * width;
      pts.push(`${s === 0 ? "M" : "L"} ${x.toFixed(1)} ${yAt(i, x).toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const t = frame / fps;

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* The shared channel casing. Drawn first so the streams run inside it. */}
        <g opacity={m}>
          <rect
            x={a * width}
            y={cy - pipeH / 2}
            width={(b - a) * width}
            height={pipeH}
            rx={pipeH / 2}
            fill={`${accent}12`}
            stroke={`${accent}88`}
            strokeWidth={1.5}
          />
          {pipeLabel ? (
            <text
              x={width / 2}
              y={cy + pipeH / 2 + 34}
              textAnchor="middle"
              fill={accent}
              style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 2 }}
            >
              {pipeLabel}
            </text>
          ) : null}
        </g>

        {streams.map((s, i) => {
          const d = delay + i * stagger;
          const draw = interpolate(frame, [d, d + 20], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (draw <= 0) return null;
          const phase = (t * speed + i / n) % 1;
          const dotX = phase * width;
          return (
            <g key={i}>
              <path
                d={path(i)}
                stroke={s.color}
                strokeWidth={3}
                fill="none"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - draw}
                opacity={0.9}
                style={{ filter: `drop-shadow(0 0 8px ${s.color}88)` }}
              />
              {draw > 0.98 ? (
                <circle
                  cx={dotX}
                  cy={yAt(i, dotX)}
                  r={7}
                  fill={s.color}
                  style={{ filter: `drop-shadow(0 0 10px ${s.color})` }}
                />
              ) : null}
              {s.label ? (
                <text
                  x={2}
                  y={rowY(i) - 16}
                  fill={s.color}
                  opacity={draw}
                  style={{ fontFamily: F.mono, fontSize: 22 }}
                >
                  {s.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {wiresLabel ? (
          <text
            x={2}
            y={height - 22}
            fill={C.gray}
            opacity={1 - m}
            style={{ fontFamily: F.regular, fontSize: 24 }}
          >
            {wiresLabel}
          </text>
        ) : null}
      </svg>
    </div>
  );
};
