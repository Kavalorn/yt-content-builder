import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type SpeedupRow = {
  label: string;
  sub?: string;
  before: number;
  after: number;
  beforeLabel: string;
  afterLabel: string;
  /** Badge at the end of the row, e.g. "×25". */
  factor?: string;
  /** Frame the row appears on. */
  at?: number;
  /** Frame the bar collapses on. Defaults to `at + 16`. */
  collapseAt?: number;
  /** Light this row when it collapses: the one the narration names. */
  focus?: boolean;
};

/**
 * Before/after measurements as bars that collapse in place: each row starts
 * as a full-width bar for the old system, then shrinks to the new system's
 * length, leaving a dashed ghost of where it used to end.
 *
 * Every row is normalised to its own "before", so 87 s → 3.5 s and
 * 407 ms → 67 ms both read as what they are — a fraction of the old time —
 * even though one row's numbers are two hundred times the other's. That is
 * what `BarCompare` (one shared scale) and `RaceLanes` (absolute time)
 * cannot show: on a shared axis the millisecond rows would be invisible from
 * the first frame, and nothing would collapse.
 *
 * Works for any "same task, old vs new" table: command latencies, memory
 * footprints, build times. Collapsed bars keep a minimum visible width so a
 * 200× row still has something to point at.
 */
export const SpeedupBars: React.FC<{
  rows: SpeedupRow[];
  beforeName?: string;
  afterName?: string;
  beforeColor?: string;
  afterColor?: string;
  title?: string;
  /** Hide the title/legend row — for a follow-up row under a table already keyed. */
  legend?: boolean;
  width?: number;
  rowHeight?: number;
  labelWidth?: number;
  badgeWidth?: number;
  collapseOver?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  beforeName = "before",
  afterName = "after",
  beforeColor = "#56626C",
  afterColor = C.neon,
  title,
  legend = true,
  width = 1500,
  rowHeight = 92,
  labelWidth = 330,
  badgeWidth = 150,
  collapseOver = 26,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const trackW = width - labelWidth - badgeWidth - 40;
  const barH = Math.round(rowHeight * 0.42);

  const ramp = (a: number, d: number, ease = EASE) =>
    interpolate(frame, [a, a + d], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: ease,
    });

  const head = ramp(delay, 14);

  return (
    <div style={{ width, ...style }}>
      <div
        style={{
          display: legend ? "flex" : "none",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 22,
          opacity: head,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{title}</div>
        <div style={{ display: "flex", gap: 30 }}>
          {[
            { name: beforeName, color: beforeColor },
            { name: afterName, color: afterColor },
          ].map((k) => (
            <div key={k.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 20, height: 20, borderRadius: 4, background: k.color }} />
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{k.name}</span>
            </div>
          ))}
        </div>
      </div>

      {rows.map((r, i) => {
        const at = r.at ?? delay + i * stagger;
        const cAt = r.collapseAt ?? at + 16;
        const appear = ramp(at, 14);
        const grow = ramp(at, 16);
        const shrink = ramp(cAt, collapseOver, EASE_IO);
        const settled = ramp(cAt + collapseOver * 0.6, 12);
        const ratio = Math.max(r.after / r.before, 8 / trackW);
        const w = trackW * grow * (1 - shrink * (1 - ratio));
        const col = shrink > 0.5 ? afterColor : beforeColor;
        const lit = r.focus ? settled : 0;

        return (
          <div
            key={r.label}
            style={{
              display: "flex",
              alignItems: "center",
              height: rowHeight,
              opacity: appear,
              translate: `0px ${(1 - appear) * 14}px`,
              borderTop: `1px solid ${C.panel}`,
              background: lit > 0 ? `${afterColor}${Math.round(lit * 14).toString(16).padStart(2, "0")}` : "transparent",
            }}
          >
            <div style={{ width: labelWidth, paddingLeft: 18 }}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: r.focus ? C.white : "#D7DDE2",
                  whiteSpace: "nowrap",
                }}
              >
                {r.label}
              </div>
              {r.sub ? (
                <div style={{ fontFamily: F.regular, fontSize: 20, color: C.gray, marginTop: 2 }}>
                  {r.sub}
                </div>
              ) : null}
            </div>

            <div style={{ position: "relative", width: trackW, height: barH, marginLeft: 20 }}>
              {/* ghost of the old length */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 6,
                  border: `2px dashed ${beforeColor}`,
                  opacity: shrink * 0.9,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  right: 14,
                  top: "50%",
                  translate: "0px -50%",
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: C.gray,
                  opacity: grow,
                  textDecoration: shrink > 0.6 ? "line-through" : "none",
                }}
              >
                {r.beforeLabel}
              </div>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  height: barH,
                  width: w,
                  borderRadius: 6,
                  background: col,
                  boxShadow: shrink > 0.5 ? glow(afterColor, 0.5) : "none",
                }}
              />
              {/* A barely-faster row would push its label onto the ghost's,
                  so past half length the label rides inside the bar. */}
              <div
                style={{
                  position: "absolute",
                  left: ratio > 0.5 ? w - 16 : w + 16,
                  top: "50%",
                  translate: ratio > 0.5 ? "-100% -50%" : "0px -50%",
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: ratio > 0.5 ? C.bgDeep : afterColor,
                  opacity: settled,
                  whiteSpace: "nowrap",
                  textShadow: ratio > 0.5 ? "none" : textGlow(afterColor, 0.6),
                }}
              >
                {r.afterLabel}
              </div>
            </div>

            <div
              style={{
                width: badgeWidth,
                marginLeft: 20,
                textAlign: "right",
                paddingRight: 12,
                fontFamily: F.bold,
                fontSize: 40,
                color: r.focus ? afterColor : C.white,
                opacity: settled,
                translate: `${(1 - settled) * 16}px 0px`,
                textShadow: r.focus ? textGlow(afterColor, 0.8) : "none",
              }}
            >
              {r.factor}
            </div>
          </div>
        );
      })}
    </div>
  );
};
