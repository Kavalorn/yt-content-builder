import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type LineSide = {
  label: string;
  sub?: string;
  accent: string;
  /** Drawn before the name — a brand mark. */
  mark?: React.ReactNode;
};

export type CompareLine = {
  label: string;
  /** Mono qualifier under the label — a unit, "per 1M tokens". */
  sub?: string;
  /** `null` — the source publishes nothing for this side; the track stays empty. */
  a: number | null;
  b: number | null;
  /** Printed figures; default is `format(value)`. */
  aDisplay?: string;
  bDisplay?: string;
  /** Badge at the end of the line, e.g. "16×". */
  ratio?: string;
  ratioColor?: string;
  ratioAt?: number;
  /** The line's scale. Defaults to the larger figure; set it when one side is
   * `null`, or a lone figure would fill its track and read as "large". */
  max?: number;
  at?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Two contenders compared line by line — an API price list (input, output,
 * cached input), or active compute per phase — where every line is drawn on
 * its own scale and names its own ratio.
 *
 * The headline of a price comparison is usually the one line with the big
 * gap; the line next to it, where the two are nearly equal, is the one that
 * decides the real bill. `BarCompare` puts everything on one shared axis, so
 * $0.10 against $0.12 vanishes next to $8; `SpeedupBars` is before/after for
 * a single system; `CostSheet` is one vendor's list. Here each line is
 * normalised to its own larger figure, so "16× apart" and "barely apart" are
 * both visible at full size, one under the other, with the ratio stated per
 * line. A side with no published figure keeps an empty, dashed track rather
 * than dropping out — the gap in the source is part of the record.
 */
export const LineCompare: React.FC<{
  sides: [LineSide, LineSide];
  lines: CompareLine[];
  format?: (v: number) => string;
  missingLabel?: string;
  /** Line kept at full weight; the others dim from `focusAt`. */
  focus?: number | null;
  focusAt?: number;
  width?: number;
  barHeight?: number;
  labelWidth?: number;
  valueWidth?: number;
  ratioWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  sides,
  lines,
  format = (v) => `$${v}`,
  missingLabel = "not listed",
  focus = null,
  focusAt = 0,
  width = 1560,
  barHeight = 42,
  labelWidth = 300,
  valueWidth = 190,
  ratioWidth = 230,
  accent = C.neon,
  delay = 0,
  stagger = 30,
  style,
}) => {
  const frame = useCurrentFrame();
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const focusP = interpolate(frame, [focusAt, focusAt + 14], [0, 1], { ...clamp, easing: EASE });
  const trackW = width - labelWidth - valueWidth - ratioWidth;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 18, ...style }}>
      <div
        style={{
          display: "flex",
          gap: 44,
          paddingLeft: labelWidth,
          opacity: headP,
          translate: `0px ${(1 - headP) * 10}px`,
        }}
      >
        {sides.map((s) => (
          <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 18,
                height: 18,
                borderRadius: 5,
                background: s.accent,
                boxShadow: glow(s.accent, 0.5),
              }}
            />
            {s.mark}
            <span style={{ fontFamily: F.bold, fontSize: 30, color: s.accent }}>{s.label}</span>
            {s.sub ? (
              <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
                {s.sub}
              </span>
            ) : null}
          </div>
        ))}
      </div>

      {lines.map((l, i) => {
        const at = l.at ?? delay + 12 + i * stagger;
        const rowP = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const dim = focus === null || focus === i ? 1 : 1 - focusP * 0.66;
        const peak = l.max ?? (Math.max(l.a ?? 0, l.b ?? 0) || 1);
        const rAt = l.ratioAt ?? at + 26;
        const ratioP = interpolate(frame, [rAt, rAt + 8], [0, 1], { ...clamp, easing: EASE });
        const rColor = l.ratioColor ?? accent;
        const values = [l.a, l.b];
        const shows = [l.aDisplay, l.bDisplay];

        return (
          <div
            key={l.label}
            style={{
              display: "flex",
              alignItems: "center",
              padding: "22px 0",
              borderTop: `1px solid ${C.panel}`,
              opacity: rowP * dim,
              translate: `0px ${(1 - rowP) * 16}px`,
            }}
          >
            <div style={{ width: labelWidth, display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{l.label}</span>
              {l.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
                  {l.sub}
                </span>
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {sides.map((s, k) => {
                const v = values[k];
                const grow = interpolate(frame, [at + 6 + k * 8, at + 30 + k * 8], [0, 1], { ...clamp, easing: EASE });
                const frac = v === null ? 0 : Math.max(v / peak, 0.012);
                const shown = v === null ? missingLabel : (shows[k] ?? format(v));
                return (
                  <div key={s.label} style={{ display: "flex", alignItems: "center" }}>
                    <div
                      style={{
                        width: trackW,
                        height: barHeight,
                        borderRadius: 10,
                        background: v === null ? "transparent" : `${C.panel}88`,
                        border: v === null ? `2px dashed ${C.gray}55` : `1px solid ${s.accent}22`,
                        overflow: "hidden",
                        boxSizing: "border-box",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${frac * 100 * grow}%`,
                          minWidth: v === null ? 0 : 6 * grow,
                          borderRadius: 10,
                          background: `linear-gradient(90deg, ${s.accent}55, ${s.accent})`,
                          boxShadow: `0 0 26px ${s.accent}55`,
                        }}
                      />
                    </div>
                    <span
                      style={{
                        width: valueWidth,
                        paddingLeft: 24,
                        boxSizing: "border-box",
                        fontFamily: v === null ? F.mono : F.bold,
                        fontSize: v === null ? 20 : 36,
                        letterSpacing: v === null ? 2 : 0,
                        textTransform: v === null ? "uppercase" : "none",
                        color: v === null ? C.gray : s.accent,
                        opacity: interpolate(grow, [0.4, 1], [0, 1], clamp),
                        whiteSpace: "nowrap",
                      }}
                    >
                      {shown}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                width: ratioWidth,
                display: "flex",
                justifyContent: "flex-end",
                opacity: l.ratio ? ratioP : 0,
                translate: `0px ${(1 - ratioP) * 10}px`,
              }}
            >
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 64,
                  lineHeight: 1,
                  color: rColor,
                  textShadow: textGlow(rColor, 0.9),
                  whiteSpace: "nowrap",
                }}
              >
                {l.ratio}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
