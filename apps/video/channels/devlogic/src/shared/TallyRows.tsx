import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type TallyRow = {
  label: React.ReactNode;
  sub?: string;
  /** Drawn before the name — a brand mark. */
  mark?: React.ReactNode;
  /** How many of the row's cells are lit. */
  value: number;
  /** Text after the cells. Defaults to the counted-up value. */
  display?: string;
  accent?: string;
  /** Frame the row starts filling. Defaults to `delay + index × stagger`. */
  at?: number;
  /**
   * What the unlit remainder means. `dim` — nothing (empty slots). `bad` — the
   * remainder is the alarming part (the cancers sent home), so once the fill
   * lands those cells turn `restColor`.
   */
  rest?: "dim" | "bad";
  restColor?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * "k of N" for several contenders at once, counted rather than measured: one
 * row per contender, `total` identical cells in each, the first `value` lit.
 *
 * A bar chart answers "who is higher"; a tally answers "how many out of how
 * many", and on small denominators that is the honest picture — 13 of 30 is
 * thirteen cells, and the seventeen dark ones stay on screen. `CostRatio`
 * counts too, but has no denominator; `CoverageGrid` is one population with
 * three outcomes, not several contenders on the same one. Here every row
 * shares the same `total`, so rows line up cell for cell, and `line` draws one
 * vertical rule through all of them at a named count ("half", "target") —
 * the "nobody reached half" move. `focus` lifts one row and dims the rest.
 * With `cols` below `total` a row wraps into a block (100 as 2 × 50); the
 * `line` only makes sense on single-line rows.
 */
export const TallyRows: React.FC<{
  rows: TallyRow[];
  total: number;
  cols?: number;
  cell?: number;
  gap?: number;
  /** Frames one row's fill sweep takes. */
  fillOver?: number;
  /** Vertical rule after `index` cells, through every row. */
  line?: { index: number; label: string; at?: number; color?: string };
  /** Header over the rows — what is being counted. */
  title?: string;
  /** Unit after the count: "of 30". */
  of?: string;
  focus?: number | null;
  focusAt?: number;
  labelWidth?: number;
  valueWidth?: number;
  rowGap?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  total,
  cols,
  cell = 30,
  gap = 6,
  fillOver = 18,
  line,
  title,
  of,
  focus = null,
  focusAt = 0,
  labelWidth = 330,
  valueWidth = 200,
  rowGap = 30,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const perLine = Math.min(cols ?? total, total);
  const gridW = perLine * cell + (perLine - 1) * gap;
  const headIn = interpolate(frame, [delay, delay + 12], [0, 1], clamp);
  const focusP = focus === null ? 0 : interpolate(frame, [focusAt, focusAt + 12], [0, 1], clamp);
  const lineIn = line ? interpolate(frame, [line.at ?? delay, (line.at ?? delay) + 14], [0, 1], { ...clamp, easing: EASE }) : 0;
  const lineX = line ? line.index * (cell + gap) - gap / 2 : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: rowGap, position: "relative", ...style }}>
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
            opacity: headIn,
            marginBottom: 4,
          }}
        >
          {title}
        </div>
      ) : null}
      {rows.map((r, ri) => {
        const at = r.at ?? delay + ri * stagger;
        const a = r.accent ?? accent;
        const enter = interpolate(frame, [at - 10, at + 4], [0, 1], { ...clamp, easing: EASE });
        const fill = interpolate(frame, [at, at + fillOver], [0, 1], { ...clamp, easing: EASE });
        const landed = interpolate(frame, [at + fillOver, at + fillOver + 10], [0, 1], clamp);
        const lit = fill * r.value;
        const dimmed = focus !== null && focus !== ri ? 1 - 0.65 * focusP : 1;
        const restColor = r.restColor ?? C.danger;
        return (
          <div
            key={ri}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 28,
              opacity: enter * dimmed,
              translate: `0px ${interpolate(enter, [0, 1], [16, 0])}px`,
            }}
          >
            <div style={{ width: labelWidth, display: "flex", alignItems: "center", gap: 18, flexShrink: 0 }}>
              {r.mark ? <div style={{ flexShrink: 0, display: "flex" }}>{r.mark}</div> : null}
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.1 }}>{r.label}</div>
                {r.sub ? (
                  <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{r.sub}</div>
                ) : null}
              </div>
            </div>
            <div style={{ position: "relative", width: gridW, flexShrink: 0 }}>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${perLine}, ${cell}px)`, gap }}>
                {Array.from({ length: total }, (_, i) => {
                  const on = Math.min(1, Math.max(0, lit - i));
                  const bad = r.rest === "bad" && i >= r.value;
                  const badP = bad ? landed : 0;
                  return (
                    <div
                      key={i}
                      style={{
                        width: cell,
                        height: cell,
                        borderRadius: Math.max(3, cell * 0.18),
                        boxSizing: "border-box",
                        background:
                          on > 0
                            ? a
                            : badP > 0
                              ? `${restColor}${Math.round(0x22 + badP * 0x88).toString(16)}`
                              : "rgba(42,50,58,0.7)",
                        border: `2px solid ${on > 0 ? a : badP > 0 ? restColor : "rgba(160,170,178,0.22)"}`,
                        opacity: on > 0 ? 0.35 + 0.65 * on : 1,
                        boxShadow: on >= 1 ? `0 0 10px ${a}55` : badP > 0.5 ? `0 0 12px ${restColor}66` : "none",
                      }}
                    />
                  );
                })}
              </div>
              {line && ri === 0 ? (
                <div
                  style={{
                    position: "absolute",
                    left: lineX - 200,
                    width: 400,
                    top: -44,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 20,
                    letterSpacing: 3,
                    textTransform: "uppercase",
                    color: line.color ?? C.white,
                    opacity: lineIn,
                  }}
                >
                  {line.label}
                </div>
              ) : null}
              {line ? (
                <div
                  style={{
                    position: "absolute",
                    left: lineX - 1.5,
                    top: -12,
                    bottom: -12,
                    width: 3,
                    background: line.color ?? C.white,
                    opacity: 0.85 * lineIn,
                    boxShadow: glow(line.color ?? C.white, 0.6),
                    transformOrigin: "top",
                    scale: `1 ${lineIn}`,
                  }}
                />
              ) : null}
            </div>
            <div
              style={{
                width: valueWidth,
                display: "flex",
                alignItems: "baseline",
                gap: 10,
                fontFamily: F.bold,
                color: a,
                textShadow: textGlow(a, 0.5 * landed),
              }}
            >
              <span style={{ fontSize: 52 }}>{r.display && landed > 0.5 ? r.display : Math.round(lit)}</span>
              {of ? <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{of}</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};
