import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";
import { rand } from "./series";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type PumpSensor = { label: string; x: number; y: number; color: string; at: number };

/**
 * An industrial pump drawn in code — motor, coupling, volute casing, inlet
 * and outlet pipes — standing in a field of faint sensor points that twinkle
 * ("thousands of sensors"). `sensors` pins named probes onto the drawing in
 * its own 520 × 400 coordinate space.
 */
export const Pump: React.FC<{
  at?: number;
  fieldAt?: number;
  sensors?: PumpSensor[];
  alarm?: number;
}> = ({ at = 0, fieldAt = 0, sensors = [], alarm = 0 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });
  const field = interpolate(frame, [fieldAt, fieldAt + 30], [0, 1], clamp);
  const spin = (frame / 30) * 220;
  const stroke = alarm > 0 ? C.danger : C.teal;

  return (
    <div style={{ position: "relative", width: 520, height: 400 }}>
      {/* the plant's other sensors */}
      <svg width={520} height={400} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 26 * 20 }, (_, i) => {
          const cx = 10 + (i % 26) * 19.6;
          const cy = 10 + Math.floor(i / 26) * 19.6;
          const tw = 0.25 + 0.75 * Math.abs(Math.sin(frame / (8 + rand(i) * 14) + rand(i + 99) * 6));
          return <circle key={i} cx={cx} cy={cy} r={1.8} fill={C.teal} opacity={field * tw * 0.45} />;
        })}
      </svg>

      <svg width={520} height={400} style={{ position: "absolute", inset: 0, opacity: p }}>
        {/* base */}
        <rect x={40} y={300} width={440} height={22} rx={6} fill={C.panel} stroke={stroke} strokeWidth={2} />
        {/* motor */}
        <rect x={60} y={170} width={180} height={124} rx={18} fill={C.bg} stroke={stroke} strokeWidth={3} />
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1={84 + k * 32} y1={186} x2={84 + k * 32} y2={278} stroke={C.panel} strokeWidth={6} />
        ))}
        {/* coupling */}
        <rect x={240} y={218} width={44} height={30} rx={6} fill={C.panel} stroke={stroke} strokeWidth={2} />
        {/* volute */}
        <circle cx={350} cy={232} r={66} fill={C.bg} stroke={stroke} strokeWidth={3} />
        <g transform={`rotate(${spin} 350 232)`}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path
              key={a}
              d="M 350 232 Q 372 214 384 200"
              fill="none"
              stroke={C.neon}
              strokeWidth={3}
              opacity={0.7}
              transform={`rotate(${a} 350 232)`}
            />
          ))}
        </g>
        <circle cx={350} cy={232} r={10} fill={C.neon} style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }} />
        {/* outlet up, inlet right */}
        <path d="M 330 168 L 330 70 L 470 70" fill="none" stroke={stroke} strokeWidth={14} strokeLinejoin="round" opacity={0.85} />
        <path d="M 416 232 L 500 232" fill="none" stroke={stroke} strokeWidth={14} opacity={0.85} />
        <rect x={300} y={294} width={100} height={8} fill={C.panel} />
      </svg>

      {sensors.map((s) => {
        const sp = interpolate(frame, [s.at, s.at + 12], [0, 1], { ...clamp, easing: EASE });
        const ping = ((frame - s.at) % 40) / 40;
        return (
          <React.Fragment key={s.label}>
            <div
              style={{
                position: "absolute",
                left: s.x - 11,
                top: s.y - 11,
                width: 22,
                height: 22,
                borderRadius: 999,
                background: s.color,
                boxShadow: glow(s.color, 1),
                opacity: sp,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: s.x - 11,
                top: s.y - 11,
                width: 22,
                height: 22,
                borderRadius: 999,
                border: `2px solid ${s.color}`,
                opacity: sp * (1 - ping),
                scale: `${1 + ping * 1.6}`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: s.x + 18,
                top: s.y - 40,
                fontFamily: F.mono,
                fontSize: 18,
                letterSpacing: 1,
                color: s.color,
                opacity: sp,
                whiteSpace: "nowrap",
                textTransform: "uppercase",
              }}
            >
              {s.label}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
