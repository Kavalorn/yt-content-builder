import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type ScoreColumn = {
  label: string;
  accent: string;
};

export type ScoreRow = {
  label: string;
  /** One score per column, 0…3. 3 = owns this, 0 = does not do it. */
  scores: number[];
  /** Frame this row fills in. Defaults to the staggered slot. */
  at?: number;
};

/**
 * A comparison matrix: criteria down the side, platforms across the top,
 * a filled pip meter in every cell.
 *
 * `BarCompare` can rank three things on one axis and `SplitCompare` can hold
 * two columns of prose, but the recurring shape of this film is *three*
 * platforms judged against *several* criteria at once, and the payoff is that
 * no column wins every row. That is a two-dimensional claim, and flattening it
 * into a stack of bars loses the only interesting part — the diagonal.
 *
 * Pips rather than a number out of ten: the sources for these judgements are
 * the narration's own listening notes, not a benchmark, so a score of "7.4"
 * would fabricate a precision that does not exist. Three pips can only say
 * "some / most / owns it".
 */
export const ScoreGrid: React.FC<{
  columns: ScoreColumn[];
  rows: ScoreRow[];
  delay?: number;
  stagger?: number;
  width?: number;
  /** Column index to keep lit while the others sit at 35 % — the scene's
   * subject. Omit to show all three equally. */
  focus?: number;
  /** Frame the focus dim kicks in. */
  focusAt?: number;
  note?: string;
  style?: React.CSSProperties;
}> = ({
  columns,
  rows,
  delay = 0,
  stagger = 14,
  width = 1120,
  focus,
  focusAt,
  note,
  style,
}) => {
  const frame = useCurrentFrame();
  const labelW = 380;
  const colW = (width - labelW) / columns.length;
  const focusOn =
    focus !== undefined && (focusAt === undefined || frame >= focusAt);

  return (
    <div style={{ width, ...style }}>
      {/* header */}
      <div style={{ display: "flex", marginBottom: 18 }}>
        <div style={{ width: labelW }} />
        {columns.map((col, ci) => {
          const e = interpolate(frame, [delay + ci * 6, delay + ci * 6 + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const lit = !focusOn || ci === focus;
          return (
            <div
              key={col.label}
              style={{
                width: colW,
                textAlign: "center",
                fontFamily: F.bold,
                fontSize: 30,
                letterSpacing: 2,
                color: col.accent,
                opacity: e * (lit ? 1 : 0.35),
                textShadow: lit ? `0 0 22px ${col.accent}55` : undefined,
                translate: `0px ${(1 - e) * 12}px`,
              }}
            >
              {col.label}
            </div>
          );
        })}
      </div>

      {rows.map((row, ri) => {
        const at = row.at ?? delay + 16 + ri * stagger;
        const e = interpolate(frame, [at, at + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        return (
          <div
            key={row.label}
            style={{
              display: "flex",
              alignItems: "center",
              height: 74,
              borderTop: `1px solid ${C.panel}`,
              opacity: e,
            }}
          >
            <div
              style={{
                width: labelW,
                fontFamily: F.regular,
                fontSize: 25,
                letterSpacing: 0.5,
                color: C.white,
                paddingRight: 24,
              }}
            >
              {row.label}
            </div>
            {row.scores.map((s, ci) => {
              const lit = !focusOn || ci === focus;
              return (
                <div
                  key={ci}
                  style={{
                    width: colW,
                    display: "flex",
                    justifyContent: "center",
                    gap: 10,
                    opacity: lit ? 1 : 0.3,
                  }}
                >
                  {[0, 1, 2].map((p) => {
                    const filled = p < s;
                    const pipAt = at + 6 + p * 4;
                    const pe = interpolate(frame, [pipAt, pipAt + 8], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    });
                    return (
                      <div
                        key={p}
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 9,
                          background: filled
                            ? columns[ci].accent
                            : "transparent",
                          border: `2px solid ${columns[ci].accent}${filled ? "" : "33"}`,
                          boxShadow:
                            filled && lit
                              ? glow(columns[ci].accent, 0.55)
                              : undefined,
                          scale: filled ? pe : 1,
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        );
      })}

      {note ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 16,
            letterSpacing: 1.5,
            color: `${C.gray}bb`,
            marginTop: 20,
            opacity: interpolate(
              frame,
              [delay + 16 + rows.length * stagger, delay + 30 + rows.length * stagger],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
