import React, { useId } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type FanMark = {
  /** Point index on the shared axis: history first, then the points after "now". */
  index: number;
  label?: string;
  color?: string;
  at?: number;
};

export type FanThreshold = {
  /** Height of the alert line, 0…1. */
  value: number;
  label?: string;
  at?: number;
  color?: string;
  /** Past "now", ride this far above the fan's upper edge instead of staying flat. */
  follow?: number;
};

/** Padding inside the plot box. Exported so a scene can land its own marks on the same points. */
export const FAN_PAD = { top: 58, right: 26, bottom: 26, left: 26 };

/** Pixel position of point `i` (of `points`) and of value `v` (0…1) inside a `width × height` fan. */
export const fanGeometry = (width: number, height: number, points: number) => {
  const plotW = width - FAN_PAD.left - FAN_PAD.right;
  const plotH = height - FAN_PAD.top - FAN_PAD.bottom;
  return {
    x: (i: number) => FAN_PAD.left + (i / Math.max(1, points - 1)) * plotW,
    y: (v: number) => FAN_PAD.top + (1 - v) * plotH,
  };
};

const toPath = (pts: [number, number][]) =>
  pts.map(([x, y], k) => `${k ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/**
 * A forecast as forecasters draw it: the observed history up to "now", then
 * the future as a fan of quantile lines around a median instead of one line.
 *
 * `LineChart` plots finished series against labelled ticks, and `TrendLift`
 * extends one series' trend as a dashed guess; neither has a "now", and
 * neither can say how unsure the guess is. Here the uncertainty is the object
 * on screen: `quantiles` thin lines open out of the median as the horizon
 * grows (`fanAt` animates the band opening from a single line), `actual` lets
 * reality arrive afterwards and land inside or outside it, and `threshold`
 * draws the alert line — flat, or riding the band (`follow`) so expected
 * swings do not trip it.
 */
export const ForecastFan: React.FC<{
  /** Observed values up to and including "now", 0…1. */
  history: number[];
  /** Median forecast, one value per step after "now". */
  forecast?: number[];
  /** What actually happened after "now" — drawn on `actualAt`. */
  actual?: number[];
  /** Half-width of the outermost quantile at the far end of the horizon, in 0…1 units. */
  spread?: number;
  /** Number of quantile lines in the fan. 0 draws the median alone. */
  quantiles?: number;
  drawAt?: number;
  drawOver?: number;
  forecastAt?: number;
  forecastOver?: number;
  /** Frame the band opens out of the median. Defaults to `forecastAt`. */
  fanAt?: number;
  actualAt?: number;
  actualOver?: number;
  threshold?: FanThreshold;
  marks?: FanMark[];
  nowLabel?: string;
  /** Hide the "now" divider (thumbnail-sized fans). */
  showNow?: boolean;
  /** History line colour. */
  color?: string;
  /** Forecast colour. */
  accent?: string;
  actualColor?: string;
  grid?: boolean;
  width?: number;
  height?: number;
  strokeWidth?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  history,
  forecast = [],
  actual = [],
  spread = 0.14,
  quantiles = 0,
  drawAt,
  drawOver = 40,
  forecastAt,
  forecastOver = 30,
  fanAt,
  actualAt,
  actualOver = 30,
  threshold,
  marks = [],
  nowLabel = "now",
  showNow = true,
  color = C.white,
  accent = C.neon,
  actualColor = C.white,
  grid = true,
  width = 1400,
  height = 520,
  strokeWidth = 4,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const uid = useId().replace(/:/g, "");
  const nowIdx = history.length - 1;
  const horizon = Math.max(forecast.length, actual.length);
  const total = history.length + horizon;
  const { x, y } = fanGeometry(width, height, total);

  const dAt = drawAt ?? delay;
  const fAt = forecastAt ?? dAt + drawOver + 10;
  const oAt = fanAt ?? fAt;
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  const drawP = interpolate(frame, [dAt, dAt + drawOver], [0, 1], { ...clamp, easing: EASE });
  const fP = interpolate(frame, [fAt, fAt + forecastOver], [0, 1], { ...clamp, easing: EASE });
  const open = interpolate(frame, [oAt, oAt + 24], [0, 1], { ...clamp, easing: EASE });
  const aP =
    actualAt === undefined
      ? 0
      : interpolate(frame, [actualAt, actualAt + actualOver], [0, 1], { ...clamp, easing: EASE });

  const last = history[nowIdx] ?? 0.5;
  const median = [last, ...forecast];
  // Quantile levels evenly spaced in probability, mapped through a logistic
  // approximation of the normal quantile so the lines bunch near the median.
  const n = Math.max(0, quantiles);
  const zOf = (q: number) => {
    const p = (q + 1) / (n + 1);
    return 0.55 * Math.log(p / (1 - p));
  };
  const zMax = n > 1 ? Math.abs(zOf(0)) : 1;
  const offsetAt = (z: number, k: number) =>
    (z / zMax) * spread * open * Math.sqrt(k / Math.max(1, forecast.length));
  const quantileLine = (z: number) =>
    median.map((m, k) => [x(nowIdx + k), y(m + offsetAt(z, k))] as [number, number]);

  const upper = n > 1 ? quantileLine(Math.abs(zOf(0))) : [];
  const lower = n > 1 ? quantileLine(-Math.abs(zOf(0))) : [];
  const band =
    n > 1
      ? `${toPath(upper)} ${lower
          .slice()
          .reverse()
          .map(([px, py]) => `L ${px.toFixed(1)} ${py.toFixed(1)}`)
          .join(" ")} Z`
      : "";

  const histPts = history.map((v, i) => [x(i), y(v)] as [number, number]);
  const actualPts = [last, ...actual].map((v, k) => [x(nowIdx + k), y(v)] as [number, number]);
  const valueAt = (i: number) =>
    i <= nowIdx ? history[i] : (actual[i - history.length] ?? forecast[i - history.length] ?? last);

  const clipW = (x(total - 1) - x(nowIdx)) * fP;
  const thP = threshold
    ? interpolate(frame, [threshold.at ?? fAt, (threshold.at ?? fAt) + 18], [0, 1], {
        ...clamp,
        easing: EASE,
      })
    : 0;
  const thColor = threshold?.color ?? C.qwen;
  const follow = threshold?.follow;
  const thPath = threshold
    ? follow === undefined || n < 2
      ? toPath([
          [x(0), y(threshold.value)],
          [x(total - 1), y(threshold.value)],
        ])
      : toPath([
          [x(0), y(threshold.value)],
          [x(nowIdx), y(threshold.value)],
          ...median.slice(1).map((m, j): [number, number] => [
            x(nowIdx + j + 1),
            y(Math.max(threshold.value, m + offsetAt(Math.abs(zOf(0)), j + 1) + follow)),
          ]),
        ])
    : "";

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <clipPath id={`fan-${uid}`}>
            <rect x={x(nowIdx)} y={-200} width={Math.max(0, clipW)} height={height + 400} />
          </clipPath>
        </defs>

        {grid
          ? [0.2, 0.4, 0.6, 0.8].map((g) => (
              <line
                key={g}
                x1={x(0)}
                x2={x(total - 1)}
                y1={y(g)}
                y2={y(g)}
                stroke={C.panel}
                strokeWidth={1}
              />
            ))
          : null}

        {/* the fan */}
        <g clipPath={`url(#fan-${uid})`}>
          {n > 1 ? <path d={band} fill={accent} opacity={0.1 + open * 0.06} /> : null}
          {n > 1
            ? Array.from({ length: n }, (_, q) => {
                const z = zOf(q);
                const k = Math.abs(z) / zMax;
                return (
                  <path
                    key={q}
                    d={toPath(quantileLine(z))}
                    fill="none"
                    stroke={accent}
                    strokeWidth={1.4}
                    opacity={open * (0.55 - k * 0.35)}
                  />
                );
              })
            : null}
          {forecast.length ? (
            <path
              d={toPath(median.map((m, k) => [x(nowIdx + k), y(m)]))}
              fill="none"
              stroke={accent}
              strokeWidth={strokeWidth}
              strokeDasharray={n > 1 ? undefined : "14 10"}
              style={{ filter: `drop-shadow(0 0 10px ${accent}aa)` }}
            />
          ) : null}
        </g>

        {threshold ? (
          <path
            d={thPath}
            fill="none"
            stroke={thColor}
            strokeWidth={2.5}
            strokeDasharray="10 8"
            opacity={thP}
          />
        ) : null}

        <path
          d={toPath(histPts)}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - drawP}
        />

        {actual.length && aP > 0 ? (
          <path
            d={toPath(actualPts)}
            fill="none"
            stroke={actualColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - aP}
          />
        ) : null}

        {showNow ? (
          <line
            x1={x(nowIdx)}
            x2={x(nowIdx)}
            y1={FAN_PAD.top - 14}
            y2={height - FAN_PAD.bottom}
            stroke={C.gray}
            strokeWidth={2}
            strokeDasharray="4 8"
            opacity={drawP}
          />
        ) : null}
      </svg>

      {showNow && nowLabel ? (
        <div
          style={{
            position: "absolute",
            left: x(nowIdx),
            top: 0,
            translate: "-50% 0",
            padding: "6px 16px",
            borderRadius: 999,
            border: `1px solid ${C.gray}66`,
            background: C.bgDeep,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: C.gray,
            textTransform: "uppercase",
            opacity: drawP,
            whiteSpace: "nowrap",
          }}
        >
          {nowLabel}
        </div>
      ) : null}

      {threshold?.label ? (
        <div
          style={{
            position: "absolute",
            left: x(0) + 8,
            top: y(threshold.value) - 40,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: thColor,
            textTransform: "uppercase",
            opacity: thP,
            whiteSpace: "nowrap",
          }}
        >
          {threshold.label}
        </div>
      ) : null}

      {marks.map((m) => {
        const mp = interpolate(frame, [m.at ?? 0, (m.at ?? 0) + 10], [0, 1], { ...clamp, easing: EASE });
        const mc = m.color ?? C.danger;
        const mx = x(m.index);
        const my = y(valueAt(m.index));
        return (
          <React.Fragment key={`${m.index}-${m.label ?? ""}`}>
            <div
              style={{
                position: "absolute",
                left: mx - 22,
                top: my - 22,
                width: 44,
                height: 44,
                borderRadius: 999,
                border: `3px solid ${mc}`,
                boxShadow: glow(mc, 0.9),
                opacity: mp,
              }}
            />
            {m.label ? (
              <div
                style={{
                  position: "absolute",
                  left: mx,
                  top: my - 82,
                  translate: `-50% ${(1 - mp) * 10}px`,
                  padding: "6px 16px",
                  borderRadius: 10,
                  background: C.bgDeep,
                  border: `1px solid ${mc}`,
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: mc,
                  whiteSpace: "nowrap",
                  opacity: mp,
                }}
              >
                {m.label}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
