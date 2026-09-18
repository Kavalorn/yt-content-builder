import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type CalendarMark = {
  /** Position in months from the first cell. Fractional values are allowed —
   * `1.5` sits on the boundary between the second and the third month. */
  at: number;
  label?: string;
  sub?: string;
  color?: string;
  delay?: number;
  /** Hang the label below the strip instead of above it. */
  below?: boolean;
  /** Draw it as a playhead — full-height, white core, coloured glow. */
  strong?: boolean;
};

export type CalendarSpan = {
  /** Start and end in months from the first cell. */
  from: number;
  to: number;
  label?: string;
  color?: string;
  delay?: number;
};

const LETTER = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/**
 * A dated forecast as a row of month cells: which months exist, which ones
 * have already been spent, and what is pinned to a specific one.
 *
 * `TimeRuler` cannot do this job. It formats its axis as `mm:ss` and its ticks
 * are an arbitrary subdivision of a span, which is right for a forty-five
 * minute recording and wrong for a document whose whole claim is *named
 * months*: the viewer has to be able to point at February 2027 and see that it
 * is one cell wide out of thirty. Discrete cells also make the calendar
 * countable — the gap between two labs is six cells, not a length of line.
 *
 * `filled` sweeps left to right, so the same strip can be re-entered later in
 * a film with more of the calendar spent. Marks never move once placed: a
 * label that slides is a claim that the date changed.
 */
export const CalendarStrip: React.FC<{
  /** First cell of the strip. `month` is 1-based. */
  from: { year: number; month: number };
  months: number;
  marks?: CalendarMark[];
  spans?: CalendarSpan[];
  /** Months lit from the left. Fractional. */
  filled?: number;
  /** Frames over which the fill sweeps in. Omit for a static state. */
  fillFrom?: number;
  fillTo?: number;
  accent?: string;
  width?: number | string;
  /** Height of the cell row. */
  height?: number;
  delay?: number;
  /** Year rules and year labels under the strip. */
  years?: boolean;
  style?: React.CSSProperties;
}> = ({
  from,
  months,
  marks = [],
  spans = [],
  filled = 0,
  fillFrom,
  fillTo,
  accent = C.neon,
  width = 1480,
  height = 76,
  delay = 0,
  years = true,
  style,
}) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const lit =
    fillFrom === undefined
      ? filled
      : interpolate(frame, [fillFrom, fillTo ?? fillFrom + 30], [0, filled], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const cells = Array.from({ length: months }, (_, i) => {
    const m0 = from.month - 1 + i;
    return { year: from.year + Math.floor(m0 / 12), month: m0 % 12 };
  });

  // Year runs, for the rules and the labels under the strip.
  const runs: { year: number; start: number; length: number }[] = [];
  cells.forEach((c, i) => {
    const last = runs[runs.length - 1];
    if (last && last.year === c.year) last.length += 1;
    else runs.push({ year: c.year, start: i, length: 1 });
  });

  const pct = (m: number) => `${(m / months) * 100}%`;

  return (
    <div
      style={{
        width,
        opacity: enter,
        translate: `0px ${(1 - enter) * 14}px`,
        ...style,
      }}
    >
      <div style={{ position: "relative", height, display: "flex", gap: 3 }}>
        {cells.map((c, i) => {
          const on = i < Math.floor(lit) || (i === Math.floor(lit) && lit % 1 > 0);
          const partial = i === Math.floor(lit) ? lit % 1 : 1;
          return (
            <div
              key={`${c.year}-${c.month}`}
              style={{
                position: "relative",
                flex: 1,
                borderRadius: 4,
                overflow: "hidden",
                background: C.panelSoft,
                border: `1px solid ${on ? `${accent}55` : "rgba(160,170,178,0.18)"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {on ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: `${partial * 100}%`,
                    background: `linear-gradient(180deg, ${accent}3A, ${accent}14)`,
                  }}
                />
              ) : null}
              <span
                style={{
                  position: "relative",
                  fontFamily: F.mono,
                  fontSize: Math.min(24, height * 0.3),
                  color: on ? accent : C.gray,
                  opacity: on ? 1 : 0.45,
                }}
              >
                {LETTER[c.month]}
              </span>
            </div>
          );
        })}

        {spans.map((s, i) => {
          const sIn = interpolate(
            frame,
            [s.delay ?? delay, (s.delay ?? delay) + 10],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
          );
          const color = s.color ?? accent;
          return (
            <div
              key={`s-${i}`}
              style={{
                position: "absolute",
                left: pct(s.from),
                width: pct(s.to - s.from),
                bottom: "100%",
                marginBottom: 14,
                height: 22,
                borderTop: `2px solid ${color}`,
                borderLeft: `2px solid ${color}`,
                borderRight: `2px solid ${color}`,
                opacity: sIn,
              }}
            >
              {s.label ? (
                <div
                  style={{
                    position: "absolute",
                    bottom: "100%",
                    left: "50%",
                    translate: "-50% -8px",
                    fontFamily: F.mono,
                    fontSize: 24,
                    letterSpacing: 1,
                    color,
                    whiteSpace: "nowrap",
                  }}
                >
                  {s.label}
                </div>
              ) : null}
            </div>
          );
        })}

        {marks.map((m, i) => {
          const mIn = interpolate(
            frame,
            [m.delay ?? delay, (m.delay ?? delay) + 8],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
          );
          const color = m.color ?? accent;
          return (
            <div
              key={`m-${i}`}
              style={{
                position: "absolute",
                top: m.strong ? -12 : 0,
                bottom: m.strong ? -12 : 0,
                left: pct(m.at),
                width: m.strong ? 3 : 2,
                marginLeft: -1.5,
                background: m.strong ? C.white : color,
                boxShadow: m.strong
                  ? `0 0 14px ${C.white}, 0 0 30px ${color}`
                  : `0 0 12px ${color}`,
                opacity: mIn,
              }}
            >
              {m.label ? (
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    translate: "-50% 0",
                    ...(m.below
                      ? { top: "100%", marginTop: 12 }
                      : { bottom: "100%", marginBottom: 12 }),
                    textAlign: "center",
                    whiteSpace: "nowrap",
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.bold,
                      fontSize: 26,
                      letterSpacing: 2,
                      color,
                    }}
                  >
                    {m.label}
                  </div>
                  {m.sub ? (
                    <div
                      style={{
                        fontFamily: F.mono,
                        fontSize: 19,
                        color: C.gray,
                        marginTop: 2,
                      }}
                    >
                      {m.sub}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {years ? (
        <div style={{ position: "relative", height: 34, marginTop: 10 }}>
          {runs.map((r) => (
            <div
              key={r.year}
              style={{
                position: "absolute",
                left: pct(r.start),
                width: pct(r.length),
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 24,
                letterSpacing: 3,
                color: C.gray,
                borderTop: `1px solid rgba(160,170,178,0.25)`,
                paddingTop: 6,
              }}
            >
              {r.year}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};
