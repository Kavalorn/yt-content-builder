import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type BarKind = { label: string; color: string };

/** A big labelled pin on one bar: the peak, the baseline month, the record day. */
export type BarCallout = {
  index: number;
  label: string;
  sub?: string;
  at?: number;
  color?: string;
  /** Horizontal offset of the label box from the bar, px. Negative = left. */
  dx?: number;
  /** Height of the label box above the bar top, px. */
  dy?: number;
};

/** A quiet annotation over one bar, the way a source labels an unexplained dip. */
export type BarNote = { index: number; label: string; at?: number };

export type BarTick = { index: number; label: string };

/**
 * A long time series as dense vertical bars — one per day or per week — where
 * every bar can be split between two kinds, plus a trailing moving average.
 *
 * Why not `LineChart`: a line averages the texture away. The weekday/weekend
 * comb, a quiet week, one record day standing above its neighbours — all of
 * that is the bars, and it is what makes a published chart recognisable when
 * it is redrawn. Why not `BarCompare`: that is a handful of named horizontal
 * bars, not hundreds of dated ones.
 *
 * `share[i]` is the fraction of bar `i` that belongs to `kinds[1]`, stacked on
 * top of `kinds[0]`. Ramp it over a stretch of bars and a migration (pull
 * requests giving way to a new tool, one platform replacing another) becomes
 * visible inside the chart instead of needing a second chart.
 *
 * Bars rise in a left-to-right sweep from `drawAt` over `drawDuration`; the
 * average line rises with them. Callouts and notes appear on their own `at`.
 */
export const StackedBars: React.FC<{
  values: number[];
  share?: number[];
  kinds?: [BarKind, BarKind];
  max: number;
  yTicks?: number[];
  format?: (v: number) => string;
  xTicks?: BarTick[];
  /** Trailing moving-average window, in bars. 0 hides the line. */
  avg?: number;
  avgLabel?: string;
  callouts?: BarCallout[];
  notes?: BarNote[];
  title?: string;
  /** Hide the title/legend row — for a small echo of a chart already explained. */
  legend?: boolean;
  source?: string;
  drawAt?: number;
  drawDuration?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  values,
  share,
  kinds,
  max,
  yTicks = [],
  format = (v) => v.toLocaleString("en-US"),
  xTicks = [],
  avg = 0,
  avgLabel = "7-day average",
  callouts = [],
  notes = [],
  title,
  legend = true,
  source,
  drawAt,
  drawDuration = 60,
  width = 1600,
  height = 700,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = values.length;
  const start = drawAt ?? delay + 8;

  const headerH = legend && (title || kinds) ? 64 : 0;
  const bottomH = xTicks.length ? 46 : 4;
  const gutterL = yTicks.length ? 92 : 0;
  const plotW = width - gutterL - 24;
  const plotH = height - headerH - bottomH;
  const slot = plotW / n;
  const barW = Math.max(1, slot * 0.72);
  const x = (i: number) => gutterL + slot * i + slot / 2;
  const y = (v: number) => headerH + plotH * (1 - Math.min(v, max) / max);

  // Sweep: a soft front that is `lag` bars wide, so bars rise rather than pop.
  const lag = Math.max(4, n * 0.08);
  const sweep = interpolate(frame, [start, start + drawDuration], [0, n + lag], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const grow = (i: number) => {
    const t = Math.max(0, Math.min(1, (sweep - i) / lag));
    return 1 - Math.pow(1 - t, 3);
  };

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const c0 = kinds?.[0].color ?? accent;
  const c1 = kinds?.[1].color ?? accent;

  let avgPath = "";
  if (avg > 0) {
    for (let i = 0; i < n; i++) {
      const g = grow(i);
      if (g <= 0) break;
      const from = Math.max(0, i - avg + 1);
      let sum = 0;
      for (let k = from; k <= i; k++) sum += values[k];
      const m = sum / (i - from + 1);
      avgPath += `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(m * g).toFixed(1)}`;
    }
  }

  const fadeAt = (at: number) =>
    interpolate(frame, [at, at + 12], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={gutterL}
              x2={gutterL + plotW}
              y1={y(t)}
              y2={y(t)}
              stroke={C.gray}
              strokeOpacity={t === 0 ? 0.35 : 0.12}
              strokeDasharray={t === 0 ? undefined : "4 6"}
            />
            <text
              x={gutterL - 16}
              y={y(t) + 7}
              textAnchor="end"
              fontFamily={F.mono}
              fontSize={20}
              fill={C.gray}
            >
              {format(t)}
            </text>
          </g>
        ))}

        {values.map((v, i) => {
          const g = grow(i);
          if (g <= 0) return null;
          const s = share?.[i] ?? 0;
          const h = (plotH * Math.min(v, max)) / max;
          const top = h * g;
          const h1 = top * s;
          const h0 = top - h1;
          const base = headerH + plotH;
          return (
            <g key={i}>
              {h0 > 0 ? (
                <rect x={x(i) - barW / 2} y={base - h0} width={barW} height={h0} fill={c0} />
              ) : null}
              {h1 > 0 ? (
                <rect x={x(i) - barW / 2} y={base - top} width={barW} height={h1} fill={c1} />
              ) : null}
            </g>
          );
        })}

        {avgPath ? (
          <path
            d={avgPath}
            fill="none"
            stroke={C.white}
            strokeWidth={3}
            strokeLinejoin="round"
            style={{ filter: `drop-shadow(0 0 6px ${C.bgDeep})` }}
          />
        ) : null}

        {xTicks.map((t) => (
          <text
            key={t.label}
            x={gutterL + slot * t.index}
            y={headerH + plotH + 34}
            fontFamily={F.mono}
            fontSize={20}
            fill={C.gray}
          >
            {t.label}
          </text>
        ))}

        {notes.map((nt) => {
          const o = fadeAt(nt.at ?? start + drawDuration);
          const top = y(values[nt.index]) - 14;
          return (
            <g key={nt.label} opacity={o}>
              <line x1={x(nt.index)} x2={x(nt.index)} y1={top} y2={top - 34} stroke={C.gray} strokeOpacity={0.6} />
              <text
                x={x(nt.index)}
                y={top - 44}
                textAnchor="middle"
                fontFamily={F.mono}
                fontSize={20}
                fill={C.gray}
              >
                {nt.label}
              </text>
            </g>
          );
        })}

        {callouts.map((c) => {
          const o = fadeAt(c.at ?? start + drawDuration);
          const col = c.color ?? accent;
          const bx = x(c.index);
          const by = y(values[c.index]);
          const lx = bx + (c.dx ?? -160);
          const ly = by - (c.dy ?? 40);
          return (
            <g key={c.label} opacity={o}>
              <circle cx={bx} cy={by} r={7} fill={col} style={{ filter: `drop-shadow(0 0 8px ${col})` }} />
              <polyline
                points={`${bx},${by} ${bx},${ly} ${lx},${ly}`}
                fill="none"
                stroke={col}
                strokeWidth={2}
                strokeOpacity={0.8}
              />
            </g>
          );
        })}
      </svg>

      {callouts.map((c) => {
        const o = fadeAt(c.at ?? start + drawDuration);
        const col = c.color ?? accent;
        const bx = x(c.index);
        const by = y(values[c.index]);
        const lx = bx + (c.dx ?? -160);
        const ly = by - (c.dy ?? 40);
        const left = (c.dx ?? -160) < 0;
        return (
          <div
            key={c.label}
            style={{
              position: "absolute",
              top: ly - 40,
              ...(left ? { right: width - lx + 14 } : { left: lx + 14 }),
              opacity: o,
              translate: `0px ${(1 - o) * 12}px`,
              textAlign: left ? "right" : "left",
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 50,
                lineHeight: 1,
                color: col,
                textShadow: textGlow(col, 0.8),
                whiteSpace: "nowrap",
              }}
            >
              {c.label}
            </div>
            {c.sub ? (
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 21,
                  color: C.gray,
                  marginTop: 8,
                  letterSpacing: 1,
                  whiteSpace: "nowrap",
                }}
              >
                {c.sub}
              </div>
            ) : null}
          </div>
        );
      })}

      {headerH ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: gutterL,
            right: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            {kinds?.map((k) => (
              <div key={k.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    background: k.color,
                    boxShadow: k.color === accent ? glow(accent, 0.4) : "none",
                  }}
                />
                <span style={{ fontFamily: F.regular, fontSize: 21, color: C.gray }}>{k.label}</span>
              </div>
            ))}
            {avg > 0 ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 26, height: 3, background: C.white, borderRadius: 2 }} />
                <span style={{ fontFamily: F.regular, fontSize: 21, color: C.gray }}>{avgLabel}</span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {source ? (
        <div
          style={{
            position: "absolute",
            right: 24,
            bottom: -34,
            fontFamily: F.mono,
            fontSize: 18,
            color: C.gray,
            opacity: 0.75,
          }}
        >
          {source}
        </div>
      ) : null}
    </div>
  );
};
