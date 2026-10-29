import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { ramp } from "./kit";

/**
 * METR's instrument, drawn: a stopwatch clocking tasks. It runs from
 * `runAt`; from `breakAt` the hand loses its rhythm and the readout goes to
 * dashes — the moment the experiment stops being able to measure time.
 */
export const Stopwatch: React.FC<{
  size?: number;
  runAt?: number;
  breakAt?: number;
  accent?: string;
  readout?: boolean;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ size = 320, runAt = 0, breakAt, accent = C.neon, readout = true, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, delay, 14);
  const run = Math.max(0, frame - runAt);
  const broken = breakAt !== undefined && frame >= breakAt;
  const b = breakAt !== undefined ? ramp(frame, breakAt, 10) : 0;
  const steady = run * 6;
  const angle = broken
    ? steady + Math.sin(frame * 0.9) * 70 + Math.sin(frame * 2.3) * 35 + (frame - (breakAt ?? 0)) * 19
    : steady;
  const color = broken ? C.danger : accent;
  const mins = Math.floor(run / 2);
  const text = broken
    ? "--:--"
    : `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
  const r = 44;

  return (
    <div
      style={{
        width: size,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
        ...style,
      }}
    >
      <svg width={size} height={size * 1.12} viewBox="0 0 100 112">
        <rect x={44} y={0} width={12} height={8} rx={2} fill={C.panel} stroke={color} strokeWidth={1.2} />
        <rect x={47} y={7} width={6} height={6} fill={color} opacity={0.7} />
        <line x1={82} y1={22} x2={88} y2={16} stroke={color} strokeWidth={2.4} strokeLinecap="round" />
        <circle
          cx={50}
          cy={62}
          r={r + 4}
          fill={C.bgDeep}
          stroke={color}
          strokeWidth={2.2}
          style={{ filter: `drop-shadow(0 0 ${4 + b * 4}px ${color}88)` }}
        />
        {Array.from({ length: 60 }).map((_, i) => {
          const a = (i / 60) * Math.PI * 2;
          const long = i % 5 === 0;
          const r1 = r - (long ? 6 : 3);
          return (
            <line
              key={i}
              x1={50 + Math.sin(a) * r1}
              y1={62 - Math.cos(a) * r1}
              x2={50 + Math.sin(a) * r}
              y2={62 - Math.cos(a) * r}
              stroke={long ? C.white : C.gray}
              strokeOpacity={long ? 0.8 : 0.35}
              strokeWidth={long ? 1.1 : 0.6}
            />
          );
        })}
        <line
          x1={50}
          y1={62}
          x2={50 + Math.sin((angle * Math.PI) / 180) * (r - 8)}
          y2={62 - Math.cos((angle * Math.PI) / 180) * (r - 8)}
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <circle cx={50} cy={62} r={2.6} fill={color} />
      </svg>
      {readout ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: size * 0.16,
            color,
            letterSpacing: 4,
            padding: "6px 22px",
            borderRadius: 10,
            background: C.bgDeep,
            border: `1px solid ${color}55`,
            boxShadow: glow(color, 0.4),
          }}
        >
          {text}
        </div>
      ) : null}
    </div>
  );
};
