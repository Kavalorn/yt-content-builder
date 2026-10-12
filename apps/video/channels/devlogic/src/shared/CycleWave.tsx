import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * Something that runs in cycles — a job market, a hype cycle, funding, "AI
 * winters" — drawn as booms and busts with today pinned on the curve and
 * everything after today left as an unknown.
 *
 * `LineChart` and `FunctionPlot` plot values the film has; this plots a
 * *shape* the film is claiming, with no axis numbers on purpose. The past is
 * solid, the future is dashed and fades out (the source has no crystal ball,
 * so the curve does not pretend to know the next peak), and `now` sits where
 * the caller places it — at a trough, by default, because that is when people
 * ask whether to give up. The wave is `-cos` around `now`, so `now` is
 * exactly a low point whatever `cycles` is.
 */
export const CycleWave: React.FC<{
  /** Number of full cycles across the width. */
  cycles?: number;
  /** Position of today along the width, 0…1. */
  now?: number;
  nowLabel?: string;
  nowAt?: number;
  peakLabel?: string;
  troughLabel?: string;
  labelsAt?: number;
  futureLabel?: string;
  futureAt?: number;
  drawAt?: number;
  drawDuration?: number;
  axisLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  nowColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cycles = 2.6,
  now = 0.68,
  nowLabel = "now",
  nowAt,
  peakLabel = "boom",
  troughLabel = "bust",
  labelsAt,
  futureLabel,
  futureAt,
  drawAt,
  drawDuration = 50,
  axisLabel = "time",
  width = 1500,
  height = 520,
  accent = C.neon,
  nowColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const d0 = drawAt ?? delay;
  const draw = interpolate(frame, [d0, d0 + drawDuration], [0, 1], { ...clamp, easing: EASE });
  const nowT = interpolate(frame, [nowAt ?? d0 + drawDuration, (nowAt ?? d0 + drawDuration) + 14], [0, 1], { ...clamp, easing: EASE });
  const labT = interpolate(frame, [labelsAt ?? d0 + drawDuration, (labelsAt ?? d0 + drawDuration) + 14], [0, 1], { ...clamp, easing: EASE });
  const futT = interpolate(frame, [futureAt ?? d0 + drawDuration, (futureAt ?? d0 + drawDuration) + 24], [0, 1], { ...clamp, easing: EASE });

  const padX = 40;
  const top = 60;
  const bottom = height - 110;
  const axisY = bottom + 70;
  const amp = (bottom - top) / 2;
  const mid = top + amp;
  const k = 2 * Math.PI * cycles;
  // Amplitude breathes a little so the booms are not identical.
  const y = (x: number) => {
    const a = 0.78 + 0.18 * Math.sin(5.1 * x + 0.7);
    return mid + amp * a * Math.cos(k * (x - now));
  };
  const X = (x: number) => padX + x * (width - padX * 2);

  const path = (from: number, to: number) => {
    const n = 140;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const x = from + ((to - from) * i) / n;
      d += `${i === 0 ? "M" : "L"} ${X(x).toFixed(1)} ${y(x).toFixed(1)} `;
    }
    return d;
  };

  const pastLen = (width - padX * 2) * now * 3.2;
  // First peak and trough before `now`, for the labels.
  const peakX = now - 1 / cycles / 2;
  const troughX = now - 1 / cycles;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="cw-fade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={C.gray} stopOpacity={0.9} />
            <stop offset="1" stopColor={C.gray} stopOpacity={0} />
          </linearGradient>
        </defs>
        <line x1={padX} x2={width - padX} y1={axisY} y2={axisY} stroke={`${C.gray}44`} strokeWidth={2} />
        <path
          d={path(0, now)}
          fill="none"
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={pastLen}
          strokeDashoffset={pastLen * (1 - draw)}
          style={{ filter: `drop-shadow(0 0 10px ${accent}88)` }}
        />
        <path
          d={path(now, 1)}
          fill="none"
          stroke="url(#cw-fade)"
          strokeWidth={4}
          strokeDasharray="10 12"
          opacity={futT}
        />
        <line
          x1={X(now)}
          x2={X(now)}
          y1={top - 20}
          y2={axisY}
          stroke={nowColor}
          strokeWidth={2}
          strokeDasharray="6 8"
          opacity={nowT}
        />
        <circle cx={X(now)} cy={y(now)} r={14 * nowT} fill={nowColor} style={{ filter: `drop-shadow(0 0 12px ${nowColor})` }} />
      </svg>

      {[
        { x: peakX, label: peakLabel, above: true },
        { x: troughX, label: troughLabel, above: false },
      ].map((l) =>
        l.x > 0.02 ? (
          <div
            key={l.label}
            style={{
              position: "absolute",
              left: X(l.x),
              top: y(l.x) + (l.above ? -58 : 26),
              translate: "-50% 0px",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: l.above ? accent : C.gray,
              opacity: labT,
            }}
          >
            {l.label}
          </div>
        ) : null,
      )}

      <div
        style={{
          position: "absolute",
          left: X(now),
          // Above the dot: at a trough the curve rises on both sides, so the
          // valley is the one place the label never touches the line.
          top: y(now) - 84,
          translate: "-50% 0px",
          padding: "8px 18px",
          borderRadius: 999,
          background: `${nowColor}22`,
          border: `1px solid ${nowColor}`,
          boxShadow: glow(nowColor, 0.5),
          fontFamily: F.bold,
          fontSize: 24,
          color: C.white,
          whiteSpace: "nowrap",
          opacity: nowT,
        }}
      >
        {nowLabel}
      </div>

      {futureLabel ? (
        <div
          style={{
            position: "absolute",
            left: X((now + 1) / 2 + 0.06),
            top: top - 40,
            translate: "-50% 0px",
            fontFamily: F.bold,
            fontSize: 64,
            color: C.gray,
            opacity: futT,
          }}
        >
          {futureLabel}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          right: padX,
          top: axisY + 10,
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: 3,
          color: C.gray,
          textTransform: "uppercase",
        }}
      >
        {axisLabel} →
      </div>
    </div>
  );
};
