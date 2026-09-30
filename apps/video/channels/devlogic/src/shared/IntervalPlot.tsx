import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type IntervalRow = {
  label: React.ReactNode;
  sub?: string;
  /** The measured change, in axis units. */
  value: number;
  /** Half-width of the interval. Omit when the source gives no error bar —
   * the row is then a bare point rather than an invented whisker. */
  ci?: number;
  /** Printed next to the point, e.g. "−3.8 ± 6.3". */
  display?: string;
  accent?: string;
  at?: number;
  verdict?: string;
  verdictAt?: number;
  verdictColor?: string;
};

/**
 * Measured changes with their error bars, on one signed axis with zero drawn:
 * the forest-plot shape. Whether a whisker reaches the zero line *is* the
 * verdict, so the viewer reads "distinguishable or not" off the geometry
 * instead of being told.
 *
 * Not `DeltaScale` (gaps a source published between contenders, no
 * uncertainty) and not `ScoreDuel` (absolute scores on bars). Those answer
 * "who is ahead"; this answers "is the difference real". `band` shades a
 * region around zero — the minimum effect a rule insists on, or the zone an
 * instrument is too coarse to see into — so "too small to count" is a place
 * on the axis rather than a sentence.
 */
export const IntervalPlot: React.FC<{
  rows: IntervalRow[];
  min: number;
  max: number;
  ticks?: number[];
  unit?: string;
  zeroLabel?: string;
  band?: { from: number; to: number; label?: string; at?: number; color?: string };
  width?: number;
  rowHeight?: number;
  labelWidth?: number;
  verdictWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  min,
  max,
  ticks,
  unit = "",
  zeroLabel,
  band,
  width = 1500,
  rowHeight = 120,
  labelWidth = 320,
  verdictWidth,
  accent = C.neon,
  delay = 0,
  stagger = 14,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const vw = verdictWidth ?? (rows.some((r) => r.verdict) ? 330 : 0);
  const plotW = width - labelWidth - vw;
  const x = (v: number) => ((v - min) / (max - min)) * plotW;
  const top = zeroLabel || band?.label ? 56 : 12;
  const plotH = rows.length * rowHeight;
  const axisE = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const tickList = ticks ?? [min, 0, max];

  const bandE = band
    ? interpolate(frame, [band.at ?? delay + 10, (band.at ?? delay + 10) + 18], [0, 1], {
        ...clamp,
        easing: EASE,
      })
    : 0;
  const bandColor = band?.color ?? C.gray;

  return (
    <div style={{ position: "relative", width, height: top + plotH + 70, ...style }}>
      <div style={{ position: "absolute", left: labelWidth, top: 0, width: plotW, height: top + plotH + 70 }}>
        {band ? (
          <div
            style={{
              position: "absolute",
              left: x(band.from),
              width: x(band.to) - x(band.from),
              top: top - 8,
              height: plotH + 16,
              background: `${bandColor}1c`,
              borderLeft: `2px dashed ${bandColor}88`,
              borderRight: `2px dashed ${bandColor}88`,
              opacity: bandE,
              scale: `${interpolate(bandE, [0, 1], [0.6, 1])} 1`,
            }}
          />
        ) : null}
        {band?.label ? (
          <div
            style={{
              position: "absolute",
              left: (x(band.from) + x(band.to)) / 2,
              top: 6,
              translate: "-50% 0px",
              fontFamily: F.bold,
              fontSize: 24,
              color: bandColor === C.gray ? C.white : bandColor,
              whiteSpace: "nowrap",
              opacity: bandE,
            }}
          >
            {band.label}
          </div>
        ) : null}

        {/* zero line */}
        <div
          style={{
            position: "absolute",
            left: x(0) - 1.5,
            top: top - 14,
            width: 3,
            height: plotH + 28,
            background: `repeating-linear-gradient(to bottom, ${C.white}cc 0 10px, transparent 10px 18px)`,
            opacity: axisE,
          }}
        />
        {zeroLabel && !band?.label ? (
          <div
            style={{
              position: "absolute",
              left: x(0),
              top: 6,
              translate: "-50% 0px",
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              whiteSpace: "nowrap",
              opacity: axisE,
            }}
          >
            {zeroLabel}
          </div>
        ) : null}

        {/* axis */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: top + plotH + 10,
            width: plotW,
            height: 2,
            background: `${C.gray}66`,
            scale: `${axisE} 1`,
            transformOrigin: "left center",
          }}
        />
        {tickList.map((t) => (
          <div
            key={t}
            style={{
              position: "absolute",
              left: x(t),
              top: top + plotH + 20,
              translate: "-50% 0px",
              fontFamily: F.mono,
              fontSize: 22,
              color: t === 0 ? C.white : C.gray,
              opacity: axisE,
              whiteSpace: "nowrap",
            }}
          >
            {t > 0 ? "+" : t < 0 ? "−" : ""}
            {Math.abs(t)}
            {unit && t !== 0 ? ` ${unit}` : ""}
          </div>
        ))}
      </div>

      {rows.map((r, i) => {
        const at = r.at ?? delay + 12 + i * stagger;
        const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const w = interpolate(frame, [at + 8, at + 30], [0, 1], { ...clamp, easing: EASE });
        const color = r.accent ?? accent;
        const cy = top + i * rowHeight + rowHeight / 2;
        const ci = r.ci ?? 0;
        const lo = Math.max(min, r.value - ci);
        const hi = Math.min(max, r.value + ci);
        const vAt = r.verdictAt ?? at + 30;
        const ve = interpolate(frame, [vAt, vAt + 14], [0, 1], { ...clamp, easing: EASE });
        const crosses = ci > 0 && r.value - ci < 0 && r.value + ci > 0;
        const vColor = r.verdictColor ?? (crosses ? C.gray : color);

        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: cy,
                width: labelWidth - 30,
                translate: `${interpolate(e, [0, 1], [-14, 0])}px -50%`,
                opacity: e,
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, lineHeight: 1.1 }}>
                {r.label}
              </div>
              {r.sub ? (
                <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 6 }}>{r.sub}</div>
              ) : null}
            </div>

            <div style={{ position: "absolute", left: labelWidth, top: 0 }}>
              {ci > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    left: x(lo),
                    top: cy - 3,
                    width: x(hi) - x(lo),
                    height: 6,
                    borderRadius: 3,
                    background: `${color}aa`,
                    scale: `${w} 1`,
                    transformOrigin: `${x(r.value) - x(lo)}px center`,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: -2,
                      top: -15,
                      width: 4,
                      height: 36,
                      background: color,
                      borderRadius: 2,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      right: -2,
                      top: -15,
                      width: 4,
                      height: 36,
                      background: color,
                      borderRadius: 2,
                    }}
                  />
                </div>
              ) : null}
              <div
                style={{
                  position: "absolute",
                  left: x(r.value) - 15,
                  top: cy - 15,
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  background: color,
                  boxShadow: glow(color, 1.2),
                  opacity: e,
                  scale: `${e}`,
                }}
              />
              {r.display ? (
                <div
                  style={{
                    position: "absolute",
                    left: x(r.value),
                    top: cy - 62,
                    translate: "-50% 0px",
                    fontFamily: F.mono,
                    fontSize: 26,
                    fontWeight: 700,
                    color,
                    whiteSpace: "nowrap",
                    opacity: w,
                  }}
                >
                  {r.display}
                </div>
              ) : null}
            </div>

            {r.verdict ? (
              <div
                style={{
                  position: "absolute",
                  left: width - vw + 30,
                  top: cy,
                  translate: `0px -50%`,
                  opacity: ve,
                  scale: `${interpolate(ve, [0, 1], [0.92, 1])}`,
                  padding: "10px 20px",
                  borderRadius: 12,
                  border: `2px solid ${vColor}`,
                  background: `${vColor}18`,
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: vColor === C.gray ? C.white : vColor,
                  maxWidth: vw - 30,
                  lineHeight: 1.2,
                }}
              >
                {r.verdict}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
