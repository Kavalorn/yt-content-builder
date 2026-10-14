import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type LiftSeries = {
  label: string;
  color: string;
  /** Normalised 0…1 positions, in the order the setting rises (low effort first). */
  points: [number, number][];
};

export type LiftNote = { label: string; at: number; color?: string };

const fit = (pts: [number, number][]) => {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  const num = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0);
  const den = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0) || 1;
  const b = num / den;
  return { a: my - b * mx, b };
};

const along = (pts: [number, number][], x: number) => {
  const s = [...pts].sort((p, q) => p[0] - q[0]);
  for (let i = 1; i < s.length; i++) {
    if (x <= s[i][0]) {
      const t = (x - s[i - 1][0]) / (s[i][0] - s[i - 1][0] || 1);
      return s[i - 1][1] + t * (s[i][1] - s[i - 1][1]);
    }
  }
  return s[s.length - 1][1];
};

/**
 * One series against the trend another series sets: the reference model's
 * dots fix a line, the line is extended past its own data as a dashed
 * prediction, and the second model's dots sit above (or below) it — with the
 * vertical gap at one x drawn and named.
 *
 * `ScatterFrontier` draws the hull of the best contenders; `EffortCurve` puts
 * effort on the x axis and draws the old model's best as a ceiling. Neither
 * says "for the same score on axis X, this one is higher on axis Y than the
 * other's trend predicts" — which is the whole of a generalisation chart
 * (in-distribution score across, out-of-distribution score up). The axes carry
 * names but no numbers: this is for charts whose source publishes the shape,
 * not the values. Dots grow along each series so the setting that moves them
 * (reasoning effort, test-time compute) is legible without a third axis.
 */
export const TrendLift: React.FC<{
  base: LiftSeries;
  lifted: LiftSeries;
  xLabel: string;
  yLabel: string;
  axesAt?: number;
  baseAt?: number;
  liftedAt?: number;
  /** Frames between consecutive dots of one series. */
  dotEvery?: number;
  /** Frame the reference trend is drawn and extended. */
  trendAt?: number;
  trendLabel?: string;
  /** Normalised x where the gap between prediction and the lifted series is drawn. */
  gapX?: number;
  gapAt?: number;
  gapLabel?: string;
  /** Legend line explaining what one dot is. */
  dotLabel?: string;
  dotLabelAt?: number;
  /** Frames the axis titles light up. */
  xFocusAt?: number;
  yFocusAt?: number;
  /** Tags stamped onto the axes — who chose what each axis means. */
  xNote?: LiftNote;
  yNote?: LiftNote;
  /** A marker dropped onto the plane — "your codebase". */
  pin?: { x: number; y: number; label: string; at: number; color?: string };
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}> = ({
  base,
  lifted,
  xLabel,
  yLabel,
  axesAt = 0,
  baseAt = 10,
  liftedAt = 30,
  dotEvery = 10,
  trendAt = 60,
  trendLabel = "predicted",
  gapX,
  gapAt = 90,
  gapLabel,
  dotLabel,
  dotLabelAt = 0,
  xFocusAt,
  yFocusAt,
  xNote,
  yNote,
  pin,
  width = 1500,
  height = 780,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ease = (a: number, d = 14) => interpolate(frame, [a, a + d], [0, 1], { ...clamp, easing: EASE });

  const L = 120;
  const R = 40;
  const T = 30;
  const B = 100;
  const pw = width - L - R;
  const ph = height - T - B;
  const X = (n: number) => L + n * pw;
  const Y = (n: number) => T + (1 - n) * ph;

  const axes = ease(axesAt, 20);
  const { a, b } = fit(base.points);
  const bx0 = Math.min(...base.points.map((p) => p[0]));
  const bx1 = Math.max(...base.points.map((p) => p[0]));
  const trend = ease(trendAt, 26);
  const ext = ease(trendAt + 20, 30);
  const xEnd = bx1 + (0.98 - bx1) * ext;
  const gap = gapX === undefined ? 0 : ease(gapAt, 18);
  const xF = xFocusAt === undefined ? 0 : ease(xFocusAt);
  const yF = yFocusAt === undefined ? 0 : ease(yFocusAt);

  const series = (s: LiftSeries, at: number) =>
    s.points.map((p, i) => ({ p, i, v: ease(at + i * dotEvery, 12) }));

  const pathOf = (s: LiftSeries, at: number) => {
    const shown = series(s, at).filter((d) => d.v > 0);
    return shown.map((d, k) => `${k === 0 ? "M" : "L"} ${X(d.p[0])} ${Y(d.p[1])}`).join(" ");
  };

  const predicted = gapX === undefined ? 0 : a + b * gapX;
  const actual = gapX === undefined ? 0 : along(lifted.points, gapX);

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* Axes */}
        <g opacity={axes}>
          <line x1={L} y1={T + ph} x2={L + pw * axes} y2={T + ph} stroke={C.gray} strokeWidth={3} />
          <line x1={L} y1={T + ph} x2={L} y2={T + ph - ph * axes} stroke={C.gray} strokeWidth={3} />
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1={L} y1={Y(g)} x2={L + pw} y2={Y(g)} stroke={`${C.gray}1F`} strokeWidth={1} />
          ))}
        </g>

        {/* Reference trend: solid over its own data, dashed past it */}
        <line
          x1={X(bx0)}
          y1={Y(a + b * bx0)}
          x2={X(bx0 + (bx1 - bx0) * trend)}
          y2={Y(a + b * (bx0 + (bx1 - bx0) * trend))}
          stroke={base.color}
          strokeWidth={3}
          opacity={trend}
        />
        <line
          x1={X(bx1)}
          y1={Y(a + b * bx1)}
          x2={X(xEnd)}
          y2={Y(a + b * xEnd)}
          stroke={base.color}
          strokeWidth={3}
          strokeDasharray="12 10"
          opacity={ext}
        />

        {/* Effort paths */}
        <path d={pathOf(base, baseAt)} stroke={`${base.color}88`} strokeWidth={2} fill="none" />
        <path d={pathOf(lifted, liftedAt)} stroke={`${lifted.color}88`} strokeWidth={2} fill="none" />

        {[
          { s: base, at: baseAt },
          { s: lifted, at: liftedAt },
        ].map(({ s, at }) =>
          series(s, at).map((d) => (
            <circle
              key={`${s.label}-${d.i}`}
              cx={X(d.p[0])}
              cy={Y(d.p[1]) + (1 - d.v) * 18}
              r={10 + d.i * 3}
              fill={s.color}
              opacity={d.v}
              style={{ filter: `drop-shadow(0 0 8px ${s.color}AA)` }}
            />
          )),
        )}

        {/* Gap between prediction and the lifted series */}
        {gapX !== undefined ? (
          <g opacity={gap}>
            <line x1={X(gapX)} y1={Y(predicted)} x2={X(gapX)} y2={Y(predicted + (actual - predicted) * gap)} stroke={C.white} strokeWidth={3} />
            <line x1={X(gapX) - 14} y1={Y(predicted)} x2={X(gapX) + 14} y2={Y(predicted)} stroke={C.white} strokeWidth={3} />
            <line x1={X(gapX) - 14} y1={Y(actual)} x2={X(gapX) + 14} y2={Y(actual)} stroke={C.white} strokeWidth={3} opacity={gap > 0.95 ? 1 : 0} />
          </g>
        ) : null}
      </svg>

      {/* Axis titles */}
      <div
        style={{
          position: "absolute",
          left: L,
          width: pw,
          top: T + ph + 30,
          textAlign: "center",
          fontFamily: F.bold,
          fontSize: 30,
          color: xF > 0.5 ? C.neon : C.white,
          textShadow: xF > 0.5 ? textGlow(C.neon, xF) : "none",
          opacity: axes,
        }}
      >
        {xLabel} →
      </div>
      <div
        style={{
          position: "absolute",
          left: L - 70,
          top: T + ph / 2,
          width: ph,
          translate: "-50% -50%",
          rotate: "-90deg",
          textAlign: "center",
          fontFamily: F.bold,
          fontSize: 30,
          color: yF > 0.5 ? C.neon : C.white,
          textShadow: yF > 0.5 ? textGlow(C.neon, yF) : "none",
          opacity: axes,
        }}
      >
        {yLabel} →
      </div>

      {/* Legend */}
      <div style={{ position: "absolute", left: L + 30, top: T + 10, display: "flex", flexDirection: "column", gap: 12, opacity: axes }}>
        {[base, lifted].map((s) => (
          <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 20, height: 20, borderRadius: 10, background: s.color, boxShadow: glow(s.color, 0.6) }} />
            <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{s.label}</span>
          </div>
        ))}
        {dotLabel ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: ease(dotLabelAt), marginTop: 6 }}>
            {[8, 11, 14].map((rr) => (
              <div key={rr} style={{ width: rr * 2, height: rr * 2, borderRadius: rr, border: `2px solid ${C.gray}` }} />
            ))}
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginLeft: 6 }}>{dotLabel}</span>
          </div>
        ) : null}
      </div>

      {/* Trend label at the end of the dashed extension */}
      <div
        style={{
          position: "absolute",
          left: X(0.98) - 260,
          width: 250,
          top: Y(a + b * 0.98) + 14,
          textAlign: "right",
          fontFamily: F.mono,
          fontSize: 22,
          color: base.color,
          opacity: ext,
        }}
      >
        {trendLabel}
      </div>

      {gapX !== undefined && gapLabel ? (
        <div
          style={{
            position: "absolute",
            left: X(gapX) + 30,
            top: Y((predicted + actual) / 2) - 20,
            fontFamily: F.mono,
            fontSize: 26,
            color: C.white,
            whiteSpace: "nowrap",
            opacity: gap,
          }}
        >
          {gapLabel}
        </div>
      ) : null}

      {xNote ? (
        <div
          style={{
            position: "absolute",
            left: L + pw / 2,
            top: T + ph - 64,
            translate: `-50% ${(1 - ease(xNote.at)) * 12}px`,
            opacity: ease(xNote.at),
            padding: "8px 22px",
            borderRadius: 10,
            border: `2px solid ${xNote.color ?? C.qwen}`,
            background: C.bg,
            fontFamily: F.mono,
            fontSize: 26,
            color: xNote.color ?? C.qwen,
            whiteSpace: "nowrap",
          }}
        >
          {xNote.label}
        </div>
      ) : null}
      {yNote ? (
        <div
          style={{
            position: "absolute",
            left: L + 24,
            top: T + ph * 0.42,
            translate: `0px ${(1 - ease(yNote.at)) * 12}px`,
            opacity: ease(yNote.at),
            padding: "8px 22px",
            borderRadius: 10,
            border: `2px solid ${yNote.color ?? C.qwen}`,
            background: C.bg,
            fontFamily: F.mono,
            fontSize: 26,
            color: yNote.color ?? C.qwen,
            whiteSpace: "nowrap",
          }}
        >
          {yNote.label}
        </div>
      ) : null}

      {pin ? (
        <div
          style={{
            position: "absolute",
            left: X(pin.x),
            top: Y(pin.y),
            translate: `-50% ${-100 + (1 - ease(pin.at)) * -30}%`,
            opacity: ease(pin.at),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
          }}
        >
          <div
            style={{
              padding: "8px 18px",
              borderRadius: 10,
              background: pin.color ?? C.qwen,
              color: C.bg,
              fontFamily: F.mono,
              fontSize: 24,
              whiteSpace: "nowrap",
            }}
          >
            {pin.label}
          </div>
          <div style={{ width: 4, height: 30, background: pin.color ?? C.qwen }} />
          <div style={{ width: 18, height: 18, borderRadius: 9, background: pin.color ?? C.qwen, boxShadow: glow(pin.color ?? C.qwen, 0.8) }} />
        </div>
      ) : null}
    </div>
  );
};
