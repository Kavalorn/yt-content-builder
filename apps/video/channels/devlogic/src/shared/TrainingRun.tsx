import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type RunCurve = {
  label: string;
  color: string;
  /** Shape over the planned run: `f(step / planned)` → 0…1. Schematic, not data. */
  f: (x: number) => number;
  at?: number;
};

/**
 * A training run that was scheduled for `planned` steps and stopped at `stop`:
 * the progress track with the unrun remainder left hatched in place, the
 * checkpoint that was kept flagged, and optional metric shapes over the same
 * step axis — solid up to the stop, dashed past it.
 *
 * `LineChart` plots published values against categorical ticks and has no
 * notion of a run that ended early; `FunctionPlot` is a signed maths plot.
 * The claim here is a decision on a step axis — "the best point was here, so
 * the rest of the schedule was never spent" — so the step axis, the stop and
 * the unspent part are the chart. Curves carry no y numbers on purpose: they
 * say which way each quantity went, not by how much. `zone` shades the part
 * past the stop with a label ("saturated").
 */
export const TrainingRun: React.FC<{
  planned: number;
  stop: number;
  plannedLabel?: string;
  stopLabel?: string;
  runAt?: number;
  runDuration?: number;
  curves?: RunCurve[];
  zone?: { label: string; at?: number };
  width?: number;
  plotHeight?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  planned,
  stop,
  plannedLabel = "planned",
  stopLabel = "stopped",
  runAt = 20,
  runDuration = 50,
  curves = [],
  zone,
  width = 1560,
  plotHeight = 420,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const labelR = 240;
  const plotW = width - labelR;
  const trackH = 54;
  const trackTop = 64;
  const plotTop = trackTop + trackH + 70;
  const height = curves.length ? plotTop + plotHeight + 20 : trackTop + trackH + 60;
  const sx = (step: number) => (step / planned) * plotW;
  const head = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const run = interpolate(frame, [runAt, runAt + runDuration], [0, 1], { ...clamp, easing: EASE });
  const stopped = interpolate(frame, [runAt + runDuration, runAt + runDuration + 12], [0, 1], clamp);
  const zoneP = zone ? interpolate(frame, [zone.at ?? 0, (zone.at ?? 0) + 16], [0, 1], { ...clamp, easing: EASE }) : 0;
  const stepNow = Math.round(stop * run);
  const py = (v: number) => plotTop + plotHeight * (1 - Math.max(0, Math.min(1, v)));
  const N = 90;

  return (
    <div style={{ position: "relative", width, height, opacity: head, ...style }}>
      {/* progress track */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: trackTop,
          width: plotW,
          height: trackH,
          borderRadius: 12,
          background: `repeating-linear-gradient(135deg, ${C.gray}22 0 10px, transparent 10px 20px)`,
          border: `2px dashed ${C.gray}66`,
          boxSizing: "border-box",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: trackTop,
          width: sx(stop),
          height: trackH,
          borderRadius: 12,
          background: `linear-gradient(90deg, ${C.teal}, ${accent})`,
          boxShadow: glow(accent, 0.8),
          transformOrigin: "left center",
          scale: `${run} 1`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          fontFamily: F.mono,
          fontSize: 24,
          color: C.gray,
          letterSpacing: 2,
        }}
      >
        STEP <span style={{ color: C.white, fontFamily: F.bold, fontSize: 34 }}>{stepNow}</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: plotW,
          top: trackTop - 50,
          translate: "-100% 0",
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
          letterSpacing: 2,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      >
        {plannedLabel} · {planned}
      </div>

      {/* the stop flag */}
      <div
        style={{
          position: "absolute",
          left: sx(stop) - 2,
          top: trackTop - 20,
          width: 4,
          height: curves.length ? plotTop - trackTop + plotHeight + 20 : trackH + 40,
          background: accent,
          boxShadow: glow(accent, 1),
          opacity: stopped,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: sx(stop) + 16,
          top: trackTop + trackH + 12,
          fontFamily: F.bold,
          fontSize: 34,
          color: accent,
          textShadow: textGlow(accent, 0.8),
          opacity: stopped,
          whiteSpace: "nowrap",
        }}
      >
        {stopLabel} · {stop}
      </div>

      {curves.length ? (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <line x1={0} x2={plotW} y1={plotTop + plotHeight} y2={plotTop + plotHeight} stroke={`${C.gray}66`} strokeWidth={2} />
          <rect
            x={sx(stop)}
            y={plotTop}
            width={plotW - sx(stop)}
            height={plotHeight}
            fill={`${C.qwen}14`}
            opacity={zoneP}
          />
          {curves.map((c) => {
            const at = c.at ?? delay;
            const d = interpolate(frame, [at, at + 36], [0, 1], { ...clamp, easing: EASE });
            const k = Math.max(1, Math.round(N * d));
            const pts = Array.from({ length: k + 1 }, (_, i) => {
              const x = i / N;
              return { x: x * plotW, y: py(c.f(x)), past: x * planned > stop };
            });
            const solid = pts.filter((p) => !p.past);
            const dashed = pts.filter((p, i) => p.past || (pts[i + 1]?.past ?? false));
            const path = (ps: { x: number; y: number }[]) =>
              ps.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
            const end = pts[pts.length - 1];
            return (
              <g key={c.label}>
                <path d={path(solid)} stroke={c.color} strokeWidth={5} fill="none" style={{ filter: `drop-shadow(0 0 6px ${c.color}88)` }} />
                {dashed.length > 1 ? (
                  <path d={path(dashed)} stroke={c.color} strokeWidth={4} strokeDasharray="10 10" fill="none" opacity={0.75} />
                ) : null}
                <text
                  x={end.x + 18}
                  y={end.y + 9}
                  fill={c.color}
                  fontFamily={F.bold}
                  fontSize={28}
                  opacity={interpolate(d, [0.85, 1], [0, 1], clamp)}
                >
                  {c.label}
                </text>
              </g>
            );
          })}
          {zone ? (
            <text
              x={(sx(stop) + plotW) / 2}
              y={plotTop + plotHeight - 22}
              textAnchor="middle"
              fill={C.qwen}
              fontFamily={F.mono}
              fontSize={24}
              letterSpacing={3}
              opacity={zoneP}
            >
              {zone.label.toUpperCase()}
            </text>
          ) : null}
        </svg>
      ) : null}
    </div>
  );
};
