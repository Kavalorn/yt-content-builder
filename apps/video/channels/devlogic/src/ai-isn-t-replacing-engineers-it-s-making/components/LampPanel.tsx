import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, F } from "../../shared/theme";

/**
 * A 1980s plant control panel: rows of indicator lamps and a few needle
 * meters. Calm, it breathes in the channel neon with the odd lamp ticking —
 * the system running itself. From `alarmAt` every lamp flashes red at once.
 */
export const LampPanel: React.FC<{
  cols?: number;
  rows?: number;
  lamp?: number;
  alarmAt?: number;
  label?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ cols = 8, rows = 4, lamp = 34, alarmAt, label = "AUTO", delay = 0, style }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const alarm = alarmAt !== undefined && frame >= alarmAt;
  const flash = alarm ? (Math.floor((frame - (alarmAt ?? 0)) / 6) % 2 === 0 ? 1 : 0.35) : 1;
  const gap = lamp * 0.7;

  return (
    <div
      style={{
        padding: 34,
        borderRadius: 18,
        background: `linear-gradient(170deg, ${C.panel}, ${C.bgDeep})`,
        border: `2px solid ${alarm ? C.danger : C.teal}66`,
        opacity: enter,
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 26 }}>
        <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>CONTROL · LINE 4</span>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            padding: "2px 12px",
            borderRadius: 6,
            color: alarm ? C.danger : C.neon,
            border: `1.5px solid ${alarm ? C.danger : C.neon}`,
            opacity: flash,
          }}
        >
          {alarm ? "ALARM" : label}
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${lamp}px)`, gap }}>
        {Array.from({ length: cols * rows }, (_, i) => {
          const phase = random(`lamp-${i}`);
          const tick = Math.sin(frame / 18 + phase * 20) > 0.92 ? 1 : 0.55 + phase * 0.2;
          const color = alarm ? C.danger : C.neon;
          return (
            <div
              key={i}
              style={{
                width: lamp,
                height: lamp,
                borderRadius: lamp / 2,
                background: color,
                opacity: alarm ? flash : tick,
                boxShadow: `0 0 ${alarm ? 16 : 8}px ${color}`,
              }}
            />
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 22, marginTop: 30 }}>
        {[0, 1, 2].map((m) => {
          const a = alarm
            ? 50 + Math.sin(frame / 2 + m) * 35
            : -30 + Math.sin(frame / 40 + m * 2) * 6;
          return (
            <svg key={m} width={120} height={70} viewBox="0 0 120 70">
              <path d="M10 64 A50 50 0 0 1 110 64" fill="none" stroke={C.gray} strokeOpacity={0.5} strokeWidth={3} />
              <line
                x1={60}
                y1={64}
                x2={60 + Math.sin((a * Math.PI) / 180) * 46}
                y2={64 - Math.cos((a * Math.PI) / 180) * 46}
                stroke={alarm ? C.danger : C.white}
                strokeWidth={3}
                strokeLinecap="round"
              />
            </svg>
          );
        })}
      </div>
    </div>
  );
};
