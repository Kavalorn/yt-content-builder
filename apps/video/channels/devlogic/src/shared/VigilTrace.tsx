import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type VigilIncident = {
  /** Position along the trace, 0…1. */
  x: number;
  label?: string;
};

/**
 * What watching an automated system is like, drawn as one long trace: hours
 * of nearly flat line, broken by rare, violent spikes.
 *
 * `LatencyTail` is a distribution and `SpikeRaster` is many units firing; this
 * is one person's shift as time. The ratio is the claim — the quiet stretches
 * take almost all of the width and the incidents are hairlines — so it is
 * drawn left to right on `drawAt…drawOver` and every spike flashes the alarm
 * colour the moment the pen reaches it. `quiet` brackets a stretch of
 * nothing with its name.
 */
export const VigilTrace: React.FC<{
  incidents: VigilIncident[];
  quiet?: { from: number; to: number; label: string };
  drawAt?: number;
  drawOver?: number;
  width?: number;
  height?: number;
  seed?: number;
  accent?: string;
  alarmColor?: string;
  style?: React.CSSProperties;
}> = ({
  incidents,
  quiet,
  drawAt = 0,
  drawOver = 120,
  width = 1560,
  height = 300,
  seed = 7,
  accent = C.teal,
  alarmColor = C.danger,
  style,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [drawAt, drawAt + drawOver], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const mid = height * 0.62;
  const n = 260;
  const spikeW = 0.012;

  const yAt = (t: number, i: number) => {
    let y = mid + (random(`vt-${seed}-${i}`) - 0.5) * 8;
    for (const inc of incidents) {
      const d = Math.abs(t - inc.x);
      if (d < spikeW) {
        const k = 1 - d / spikeW;
        const sign = Math.floor((t - inc.x) * 900) % 2 === 0 ? -1 : 0.55;
        y = mid + sign * k * (height * 0.58);
      }
    }
    return y;
  };

  const shown = Math.floor(p * (n - 1));
  const points = Array.from({ length: shown + 1 }, (_, i) => {
    const t = i / (n - 1);
    return `${t * width},${yAt(t, i)}`;
  }).join(" ");
  const penX = p * width;

  return (
    <div style={{ position: "relative", width, height: height + 90, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", top: 0, left: 0, overflow: "visible" }}>
        <line x1={0} x2={width} y1={mid} y2={mid} stroke={C.panel} strokeWidth={1.5} strokeDasharray="4 8" />
        <polyline points={points} fill="none" stroke={accent} strokeWidth={3} strokeLinejoin="round" />
        {incidents.map((inc, i) => {
          const hit = p >= inc.x;
          if (!hit) return null;
          const since = (p - inc.x) * drawOver;
          const flash = interpolate(since, [0, 4, 30], [0, 1, 0.75], { extrapolateRight: "clamp" });
          const pts = Array.from({ length: n }, (_, j) => j)
            .filter((j) => Math.abs(j / (n - 1) - inc.x) < spikeW + 0.004)
            .map((j) => `${(j / (n - 1)) * width},${yAt(j / (n - 1), j)}`)
            .join(" ");
          return (
            <polyline
              key={i}
              points={pts}
              fill="none"
              stroke={alarmColor}
              strokeWidth={4}
              opacity={flash}
              style={{ filter: `drop-shadow(0 0 10px ${alarmColor})` }}
            />
          );
        })}
        {p > 0 && p < 1 ? <circle cx={penX} cy={yAt(p, shown)} r={7} fill={accent} style={{ filter: `drop-shadow(0 0 8px ${accent})` }} /> : null}
      </svg>

      {incidents.map((inc, i) => {
        if (!inc.label) return null;
        const k = interpolate((p - inc.x) * drawOver, [2, 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: inc.x * width,
              top: -56,
              transform: `translate(-50%, ${(1 - k) * 10}px)`,
              opacity: k,
              padding: "6px 14px",
              borderRadius: 8,
              border: `1.5px solid ${alarmColor}`,
              boxShadow: glow(alarmColor, 0.6),
              background: `${C.bg}dd`,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 2,
              color: alarmColor,
              whiteSpace: "nowrap",
              textTransform: "uppercase",
            }}
          >
            {inc.label}
          </div>
        );
      })}

      {quiet ? (
        <div
          style={{
            position: "absolute",
            left: quiet.from * width,
            width: (quiet.to - quiet.from) * width,
            top: height + 18,
            opacity: interpolate(p, [quiet.to - 0.02, quiet.to + 0.03], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div
            style={{
              height: 16,
              borderLeft: `2px solid ${C.gray}`,
              borderRight: `2px solid ${C.gray}`,
              borderBottom: `2px solid ${C.gray}`,
            }}
          />
          <div
            style={{
              textAlign: "center",
              marginTop: 12,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
            }}
          >
            {quiet.label}
          </div>
        </div>
      ) : null}
    </div>
  );
};
