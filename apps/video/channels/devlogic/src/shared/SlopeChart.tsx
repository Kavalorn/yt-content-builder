import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type SlopeSeries = {
  label: string;
  from: number;
  to: number;
  fromDisplay?: string;
  toDisplay?: string;
  color: string;
  /** Frame the line starts drawing from the left column. */
  at?: number;
};

/**
 * The same contenders measured under two conditions, one line each — the
 * shape of "they were level, then one of them fell off".
 *
 * `LineChart` is a time series: it assumes many evenly spaced points and a
 * legend, and with two points it has nothing to animate. A slope chart makes
 * the change between exactly two conditions the claim — an easier and a
 * harder version of a test, before and after a fix — and the thing a viewer
 * reads is the angle of each line and the distance the lines end apart
 * (`gap`), not any single value. Labels that collide at a column (a tie) are
 * nudged apart rather than overprinted.
 */
export const SlopeChart: React.FC<{
  series: SlopeSeries[];
  /** Captions under the left and right columns. */
  columns: [string, string];
  min?: number;
  max?: number;
  gap?: { a: number; b: number; label: string; at?: number; color?: string };
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
  style?: React.CSSProperties;
}> = ({
  series,
  columns,
  min = 0,
  max = 100,
  gap,
  width = 1300,
  height = 560,
  delay = 0,
  drawDuration = 22,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const padX = 330;
  const lx = padX;
  const rx = width - padX;
  const y = (v: number) => height - ((v - min) / (max - min)) * height;
  const axisP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const spread = (vals: number[]) => {
    const order = vals.map((v, i) => ({ i, y: y(v) })).sort((p, q) => p.y - q.y);
    const out = vals.map((v) => y(v));
    for (let k = 1; k < order.length; k++) {
      const prev = out[order[k - 1].i];
      if (out[order[k].i] - prev < 44) out[order[k].i] = prev + 44;
    }
    return out;
  };
  const leftY = spread(series.map((s) => s.from));
  const rightY = spread(series.map((s) => s.to));

  const gapP = gap
    ? interpolate(frame, [gap.at ?? 0, (gap.at ?? 0) + 14], [0, 1], { ...clamp, easing: EASE })
    : 0;

  return (
    <div style={{ position: "relative", width, height: height + 70, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {[lx, rx].map((x) => (
          <line key={x} x1={x} x2={x} y1={0} y2={height} stroke={`${C.gray}44`} strokeWidth={2} opacity={axisP} />
        ))}
        {series.map((s) => {
          const at = s.at ?? delay + 10;
          const p = interpolate(frame, [at, at + drawDuration], [0, 1], { ...clamp, easing: EASE });
          const len = Math.hypot(rx - lx, y(s.to) - y(s.from));
          return (
            <g key={s.label} opacity={p > 0 ? 1 : 0}>
              <line
                x1={lx}
                y1={y(s.from)}
                x2={rx}
                y2={y(s.to)}
                stroke={s.color}
                strokeWidth={6}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - p)}
                style={{ filter: `drop-shadow(0 0 10px ${s.color}88)` }}
              />
              <circle cx={lx} cy={y(s.from)} r={10} fill={C.bg} stroke={s.color} strokeWidth={5} />
              {p >= 1 ? <circle cx={rx} cy={y(s.to)} r={10} fill={C.bg} stroke={s.color} strokeWidth={5} /> : null}
            </g>
          );
        })}
        {gap
          ? (() => {
              const a = series[gap.a];
              const b = series[gap.b];
              const color = gap.color ?? C.danger;
              const x = rx - 36;
              return (
                <g opacity={gapP}>
                  <line
                    x1={x}
                    x2={x}
                    y1={y(a.to)}
                    y2={y(a.to) + (y(b.to) - y(a.to)) * gapP}
                    stroke={color}
                    strokeWidth={3}
                    strokeDasharray="8 8"
                  />
                </g>
              );
            })()
          : null}
      </svg>

      {series.map((s, i) => {
        const at = s.at ?? delay + 10;
        const lp = interpolate(frame, [at, at + 8], [0, 1], clamp);
        const rp = interpolate(frame, [at + drawDuration - 4, at + drawDuration + 8], [0, 1], clamp);
        return (
          <React.Fragment key={s.label}>
            <div
              style={{
                position: "absolute",
                right: width - lx + 26,
                top: leftY[i] - 30,
                fontFamily: F.bold,
                fontSize: 44,
                color: s.color,
                opacity: lp,
                whiteSpace: "nowrap",
              }}
            >
              {s.fromDisplay ?? s.from.toFixed(1)}
            </div>
            <div
              style={{
                position: "absolute",
                left: rx + 26,
                top: rightY[i] - 30,
                display: "flex",
                alignItems: "baseline",
                gap: 18,
                opacity: rp,
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 44, color: s.color, textShadow: textGlow(s.color, 0.7) }}>
                {s.toDisplay ?? s.to.toFixed(1)}
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1.5 }}>{s.label}</span>
            </div>
          </React.Fragment>
        );
      })}

      {gap
        ? (() => {
            const a = series[gap.a];
            const b = series[gap.b];
            const color = gap.color ?? C.danger;
            return (
              <div
                style={{
                  position: "absolute",
                  right: width - rx + 60,
                  top: (y(a.to) + y(b.to)) / 2 - 32,
                  padding: "8px 20px",
                  borderRadius: 10,
                  background: C.bgDeep,
                  border: `1px solid ${color}`,
                  boxShadow: glow(color, 0.6),
                  fontFamily: F.bold,
                  fontSize: 40,
                  color,
                  opacity: gapP,
                  whiteSpace: "nowrap",
                }}
              >
                {gap.label}
              </div>
            );
          })()
        : null}

      {columns.map((c, i) => (
        <div
          key={c}
          style={{
            position: "absolute",
            top: height + 26,
            left: i === 0 ? lx : rx,
            translate: "-50% 0",
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            opacity: axisP,
            whiteSpace: "nowrap",
          }}
        >
          {c}
        </div>
      ))}
    </div>
  );
};
