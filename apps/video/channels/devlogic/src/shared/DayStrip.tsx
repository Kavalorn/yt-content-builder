import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type DayMark = { day: number; label: string; sub?: string; color?: string; at?: number };
export type DaySpan = { from: number; to: number; label: string; sub?: string; color?: string; at?: number };

/**
 * One month as its days: a release pinned to the day it shipped, and a span
 * for something known only to have landed "before the month was out".
 *
 * `CalendarStrip` counts months, which is the right unit for roadmaps and
 * forecasts and far too coarse for a release cadence measured in days — at
 * that scale two releases three weeks apart share a cell and the point
 * disappears. Here every day is a cell, marks sit above the strip, and a span
 * brackets a run of days underneath when the source gives a window rather
 * than a date: the bracket says "somewhere in here" without inventing one.
 */
export const DayStrip: React.FC<{
  days: number;
  /** Month name printed over the first cell. */
  month?: string;
  marks?: DayMark[];
  span?: DaySpan;
  width?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ days, month, marks = [], span, width = 1640, accent = C.neon, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const gap = 6;
  const cell = (width - gap * (days - 1)) / days;
  const cx = (day: number) => (day - 1) * (cell + gap) + cell / 2;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const markP = (m: { at?: number }) =>
    interpolate(frame, [m.at ?? delay + 20, (m.at ?? delay + 20) + 14], [0, 1], { ...clamp, easing: EASE });
  const spanP = span ? markP(span) : 0;
  const inSpan = (d: number) => (span ? d >= span.from && d <= span.to : false);

  return (
    <div style={{ position: "relative", width, height: 470, ...style }}>
      {month ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 5,
            textTransform: "uppercase",
            color: C.gray,
            opacity: headP,
          }}
        >
          {month}
        </div>
      ) : null}

      {marks.map((m) => {
        const p = markP(m);
        const color = m.color ?? accent;
        return (
          <div
            key={m.label}
            style={{
              position: "absolute",
              left: cx(m.day),
              top: 50,
              height: 150,
              translate: "-50% 0",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              opacity: p,
            }}
          >
            <div
              style={{
                padding: "8px 20px",
                borderRadius: 10,
                background: C.bgDeep,
                border: `1px solid ${color}`,
                boxShadow: glow(color, 0.5),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
                translate: `0 ${(1 - p) * -16}px`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 32, color, whiteSpace: "nowrap" }}>{m.label}</span>
              {m.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, whiteSpace: "nowrap" }}>
                  {m.sub}
                </span>
              ) : null}
            </div>
            <div style={{ flex: 1, width: 2, background: color }} />
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 0, top: 200, display: "flex", gap }}>
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1;
          const at = delay + 4 + i;
          const p = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
          const mark = marks.find((m) => m.day === d);
          const mp = mark ? markP(mark) : 0;
          const sp = inSpan(d) ? spanP : 0;
          const color = mark ? (mark.color ?? accent) : span?.color ?? accent;
          const lit = Math.max(mp, sp * 0.55);
          return (
            <div
              key={d}
              style={{
                width: cell,
                height: cell * 1.25,
                borderRadius: 8,
                border: `1px solid ${lit > 0 ? color : `${C.gray}33`}`,
                background: lit > 0 ? `${color}${mark ? "66" : "22"}` : `${C.panel}88`,
                boxShadow: mp > 0 ? glow(color, mp) : "none",
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                paddingBottom: 6,
                fontFamily: F.mono,
                fontSize: Math.min(20, cell * 0.4),
                color: lit > 0 ? C.white : C.gray,
                opacity: p,
                translate: `0 ${(1 - p) * 12}px`,
              }}
            >
              {d}
            </div>
          );
        })}
      </div>

      {span ? (
        <div
          style={{
            position: "absolute",
            left: cx(span.from) - cell / 2,
            width: cx(span.to) - cx(span.from) + cell,
            top: 200 + cell * 1.25 + 18,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: spanP,
            translate: `0 ${(1 - spanP) * 14}px`,
          }}
        >
          <div
            style={{
              width: "100%",
              height: 18,
              borderLeft: `2px solid ${span.color ?? accent}`,
              borderRight: `2px solid ${span.color ?? accent}`,
              borderBottom: `2px solid ${span.color ?? accent}`,
            }}
          />
          <span
            style={{
              marginTop: 16,
              fontFamily: F.bold,
              fontSize: 40,
              color: span.color ?? accent,
              textShadow: textGlow(span.color ?? accent, 0.7),
              whiteSpace: "nowrap",
            }}
          >
            {span.label}
          </span>
          {span.sub ? (
            <span
              style={{
                marginTop: 6,
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: C.gray,
                whiteSpace: "nowrap",
              }}
            >
              {span.sub}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
