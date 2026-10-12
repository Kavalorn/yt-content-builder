import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * Bidirectional attention over a clip: a row of encoder frames on a 0–30 s
 * axis, one query frame fanning out to frames on *both* sides of it, then a
 * single lit link from the query to a frame far ahead of it — the "second
 * three checks second twelve" moment. Arcs above the row are past-to-future,
 * so a causal model would only ever have arcs on one side.
 */
export const BiAttention: React.FC<{
  seconds?: number;
  dots?: number;
  query: number;
  target: number;
  fanAt: number;
  linkAt: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
}> = ({
  seconds = 30,
  dots = 60,
  query,
  target,
  fanAt,
  linkAt,
  width = 1100,
  height = 420,
  accent = C.neon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const baseY = height - 70;
  const x = (s: number) => (s / seconds) * width;
  const qx = x(query);
  const tx = x(target);
  const rowP = interpolate(frame, [delay, delay + 20], [0, 1], { ...clamp, easing: EASE });
  const fanP = interpolate(frame, [fanAt, fanAt + 24], [0, 1], { ...clamp, easing: EASE });
  const linkP = interpolate(frame, [linkAt, linkAt + 20], [0, 1], { ...clamp, easing: EASE });

  const arc = (a: number, b: number) => {
    const mid = (a + b) / 2;
    const h = Math.min(baseY - 30, Math.abs(b - a) * 0.55 + 20);
    return `M${a} ${baseY} Q${mid} ${baseY - h * 2} ${b} ${baseY}`;
  };
  const fanTargets = Array.from({ length: dots }, (_, i) => ((i + 0.5) / dots) * seconds).filter(
    (_, i) => i % 3 === 1,
  );

  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      {/* Fan: the query attends everywhere, left and right. */}
      {fanTargets.map((s) => {
        const sx = x(s);
        if (Math.abs(sx - qx) < 8) return null;
        const len = 1;
        return (
          <path
            key={s}
            d={arc(qx, sx)}
            fill="none"
            stroke={sx < qx ? C.teal : accent}
            strokeWidth={1.6}
            opacity={fanP * (1 - linkP * 0.75) * 0.55}
            pathLength={len}
            strokeDasharray={len}
            strokeDashoffset={len * (1 - fanP)}
          />
        );
      })}

      {/* The one link the narration names. */}
      <path
        d={arc(qx, tx)}
        fill="none"
        stroke={accent}
        strokeWidth={5}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - linkP}
        style={{ filter: `drop-shadow(0 0 10px ${accent})` }}
      />

      {/* Frames */}
      {Array.from({ length: dots }, (_, i) => {
        const s = ((i + 0.5) / dots) * seconds;
        const near = (v: number) => Math.abs(s - v) < seconds / dots / 2 + 0.01;
        const hot = near(query) || (near(target) && linkP > 0.5);
        return (
          <rect
            key={i}
            x={x(s) - 5}
            y={baseY - 14}
            width={10}
            height={28}
            rx={3}
            fill={hot ? C.white : C.teal}
            opacity={rowP * (hot ? 1 : 0.7)}
          />
        );
      })}

      {/* Axis */}
      <line x1={0} x2={width} y1={baseY + 32} y2={baseY + 32} stroke={`${C.gray}66`} strokeWidth={1.5} opacity={rowP} />
      {[0, 10, 20, 30].map((s) => (
        <text key={s} x={x(s)} y={baseY + 62} textAnchor="middle" fontFamily={F.mono} fontSize={20} fill={C.gray} opacity={rowP}>
          {s} s
        </text>
      ))}

      {/* Labels on the two named frames */}
      <g opacity={fanP}>
        <rect x={qx - 44} y={baseY + 74} width={88} height={40} rx={8} fill={C.panel} stroke={C.white} strokeOpacity={0.5} />
        <text x={qx} y={baseY + 102} textAnchor="middle" fontFamily={F.mono} fontSize={24} fill={C.white}>
          {query} s
        </text>
      </g>
      <g opacity={linkP}>
        <rect x={tx - 50} y={baseY + 74} width={100} height={40} rx={8} fill={`${accent}22`} stroke={accent} />
        <text x={tx} y={baseY + 102} textAnchor="middle" fontFamily={F.mono} fontSize={24} fill={accent}>
          {target} s
        </text>
      </g>
    </svg>
  );
};
