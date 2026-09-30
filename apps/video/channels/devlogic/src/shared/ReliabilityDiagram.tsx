import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A calibration (reliability) diagram: what a model *says* its confidence is,
 * against how often it is *actually* right at that confidence.
 *
 * Every other chart in this folder compares scores, and a score is one number
 * — it cannot tell an honest 70% from a lucky one. Calibration is a claim about
 * the relationship between two numbers, and it only exists as a picture of
 * that relationship: bars standing on the confidence axis, a dashed diagonal
 * where "says 70%" meets "right 70%", and the miscalibration drawn as its own
 * tinted gap between each bar top and the diagonal. A calibrated model is one
 * whose gaps have almost nothing in them.
 *
 * `counts` adds the other half of the story, which calibration alone hides:
 * where the predictions actually sit. A model whose mass lives in the
 * low-confidence bins can be perfectly honest and still mostly wrong.
 * `to` + `shiftAt` move the bars in place — a before/after of the same model,
 * with `error` → `errorTo` struck and replaced beside it.
 */
export const ReliabilityDiagram: React.FC<{
  /** Observed accuracy per confidence bin, 0…1. Bins split 0…1 evenly. */
  bins: number[];
  /** Accuracy per bin after `shiftAt`. */
  to?: number[];
  shiftAt?: number;
  shiftDuration?: number;
  /** Share of predictions landing in each bin — drawn as a strip underneath. */
  counts?: number[];
  countsAt?: number;
  countsLabel?: string;
  /** Bin lifted out of the rest, with a label over it. */
  focus?: number;
  focusAt?: number;
  focusLabel?: string;
  /** Calibration error readout, and what it becomes after `shiftAt`. */
  error?: string;
  errorTo?: string;
  errorLabel?: string;
  errorAt?: number;
  xLabel?: string;
  yLabel?: string;
  diagonalLabel?: string;
  size?: number;
  accent?: string;
  gapColor?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  bins,
  to,
  shiftAt = 0,
  shiftDuration = 24,
  counts,
  countsAt = 0,
  countsLabel = "where answers land",
  focus,
  focusAt = 0,
  focusLabel,
  error,
  errorTo,
  errorLabel = "calibration error",
  errorAt = 0,
  xLabel = "stated confidence",
  yLabel = "actually right",
  diagonalLabel = "honest",
  size = 560,
  accent = C.neon,
  gapColor = C.danger,
  delay = 0,
  stagger = 5,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = bins.length;
  const padL = 96;
  const padR = 40;
  const padT = 30;
  const histH = counts ? 110 : 0;
  const padB = 78;
  const W = padL + size + padR;
  const H = padT + size + padB + histH;

  const axis = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const diag = interpolate(frame, [delay + 8, delay + 32], [0, 1], { ...clamp, easing: EASE });
  const shift = to ? interpolate(frame, [shiftAt, shiftAt + shiftDuration], [0, 1], { ...clamp, easing: EASE }) : 0;
  const foc = focus !== undefined ? interpolate(frame, [focusAt, focusAt + 14], [0, 1], { ...clamp, easing: EASE }) : 0;
  const hist = counts ? interpolate(frame, [countsAt, countsAt + 20], [0, 1], { ...clamp, easing: EASE }) : 0;
  const err = error ? interpolate(frame, [errorAt, errorAt + 14], [0, 1], { ...clamp, easing: EASE }) : 0;

  const px = (v: number) => padL + v * size;
  const py = (v: number) => padT + (1 - v) * size;
  const bw = size / n;
  const maxCount = counts ? Math.max(...counts) : 1;

  return (
    <div style={{ position: "relative", width: W, height: H, ...style }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g opacity={axis}>
          <rect x={px(0)} y={py(1)} width={size} height={size} fill={`${C.bgDeep}88`} stroke={`${C.teal}55`} />
          {[0.25, 0.5, 0.75].map((g) => (
            <g key={g}>
              <line x1={px(g)} x2={px(g)} y1={py(0)} y2={py(1)} stroke={`${C.teal}22`} />
              <line x1={px(0)} x2={px(1)} y1={py(g)} y2={py(g)} stroke={`${C.teal}22`} />
            </g>
          ))}
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <text x={px(t)} y={py(0) + 36} fill={C.gray} fontFamily={F.mono} fontSize={22} textAnchor="middle">
                {`${Math.round(t * 100)}%`}
              </text>
              <text x={px(0) - 16} y={py(t) + 8} fill={C.gray} fontFamily={F.mono} fontSize={22} textAnchor="end">
                {`${Math.round(t * 100)}%`}
              </text>
            </g>
          ))}
        </g>

        {bins.map((b, i) => {
          const at = delay + 12 + i * stagger;
          const grow = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: EASE });
          const v = (to ? b + (to[i] - b) * shift : b) * grow;
          const c = (i + 0.5) / n;
          const x0 = px(i / n) + bw * 0.12;
          const w = bw * 0.76;
          const dim = focus !== undefined && i !== focus ? 1 - foc * 0.65 : 1;
          const lit = focus === i ? foc : 0;
          const gapTop = Math.max(v, c);
          const gapBot = Math.min(v, c);
          return (
            <g key={i} opacity={dim}>
              <rect x={x0} y={py(v)} width={w} height={Math.max(0, py(0) - py(v))} fill={`${accent}${lit > 0.5 ? "55" : "30"}`} />
              <line x1={x0} x2={x0 + w} y1={py(v)} y2={py(v)} stroke={accent} strokeWidth={4} />
              {grow > 0.95 && gapTop - gapBot > 0.004 ? (
                <rect
                  x={x0 + w * 0.2}
                  y={py(gapTop)}
                  width={w * 0.6}
                  height={py(gapBot) - py(gapTop)}
                  fill={`${gapColor}66`}
                  stroke={gapColor}
                  strokeWidth={1.5}
                />
              ) : null}
            </g>
          );
        })}

        <line
          x1={px(0)}
          y1={py(0)}
          x2={px(diag)}
          y2={py(diag)}
          stroke={C.white}
          strokeWidth={2.5}
          strokeDasharray="10 10"
          opacity={0.75}
        />
        <text
          x={px(0.97)}
          y={py(0.97) - 14}
          fill={C.white}
          fontFamily={F.mono}
          fontSize={20}
          textAnchor="end"
          opacity={interpolate(diag, [0.8, 1], [0, 0.85], clamp)}
          transform={`rotate(-45 ${px(0.97)} ${py(0.97) - 14})`}
          letterSpacing={2}
        >
          {diagonalLabel.toUpperCase()}
        </text>

        {counts ? (
          <g opacity={hist}>
            {counts.map((cnt, i) => {
              const h = (cnt / maxCount) * (histH - 34) * hist;
              const x0 = px(i / n) + bw * 0.12;
              return (
                <rect
                  key={i}
                  x={x0}
                  y={py(0) + padB + histH - 24 - h}
                  width={bw * 0.76}
                  height={h}
                  rx={4}
                  fill={`${C.teal}bb`}
                />
              );
            })}
            <text
              x={px(0) - 16}
              y={py(0) + padB + histH - 30}
              fill={C.gray}
              fontFamily={F.mono}
              fontSize={18}
              textAnchor="end"
              letterSpacing={1}
            >
              {countsLabel.toUpperCase()}
            </text>
          </g>
        ) : null}
      </svg>

      <div
        style={{
          position: "absolute",
          left: px(0.5) - 200,
          width: 400,
          top: py(0) + 44,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          opacity: axis,
        }}
      >
        {xLabel}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: py(0.5),
          width: 0,
          opacity: axis,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 4,
            top: 0,
            translate: "-50% -50%",
            rotate: "-90deg",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            whiteSpace: "nowrap",
            marginLeft: 12,
          }}
        >
          {yLabel}
        </div>
      </div>

      {focus !== undefined && focusLabel ? (
        <div
          style={{
            position: "absolute",
            left: px((focus + 0.5) / n) - 160,
            width: 320,
            top: py(bins[focus]) - 70,
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 30,
            color: accent,
            textShadow: textGlow(accent, 0.6),
            opacity: foc,
            translate: `0px ${(1 - foc) * 12}px`,
          }}
        >
          {focusLabel}
        </div>
      ) : null}

      {error ? (
        <div
          style={{
            position: "absolute",
            left: px(0) + 26,
            top: py(1) + 22,
            opacity: err,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
            {errorLabel}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: errorTo ? 34 : 46,
                color: errorTo && shift > 0.5 ? C.gray : C.white,
                textDecoration: errorTo && shift > 0.5 ? "line-through" : "none",
              }}
            >
              {error}
            </span>
            {errorTo ? (
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 46,
                  color: accent,
                  textShadow: textGlow(accent, 0.7),
                  opacity: shift,
                }}
              >
                → {errorTo}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
