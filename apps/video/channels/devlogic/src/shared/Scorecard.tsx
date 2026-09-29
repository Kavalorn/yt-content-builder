import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type Verdict = "win" | "loss" | "tie" | "none";

export type ScorecardRow = {
  label: string;
  /** Mono qualifier under the label — a version, a unit. */
  sub?: string;
  /** Printed figures for the two columns. `null` — nothing was published. */
  a: string | null;
  b: string | null;
  /** From the point of view of column `a`. */
  verdict: Verdict;
  at?: number;
  verdictAt?: number;
};

export type ScorecardColumn = { label: string; accent: string };

const WORD: Record<Verdict, string> = {
  win: "WIN",
  loss: "LOSS",
  tie: "TIE",
  none: "NO CONTEST",
};

/**
 * A head-to-head results sheet: benchmark down the side, the two contenders'
 * exact figures across, and a verdict per row.
 *
 * `ScoreGrid` rates every cell as a pip meter — right for opinions, wrong for
 * published numbers, where the exact figure is the evidence and a meter would
 * round it away. `Ledger` has one state per row (have / missing) and no
 * figures at all. What this adds is the verdict column: whether a row is a
 * win, a loss, a tie or no contest is the reason a scorecard is read, and it
 * lands separately from the figures (`verdictAt`) so a film can show the
 * numbers first and call the result on the line that calls it.
 *
 * The winning figure is set in its column's accent; a `none` row keeps the
 * empty figure as a dash rather than dropping out, because an absent result
 * is part of the record.
 */
export const Scorecard: React.FC<{
  rows: ScorecardRow[];
  columns: [ScorecardColumn, ScorecardColumn];
  /** Row outlined and kept at full weight; the rest dim. */
  focus?: number | null;
  focusAt?: number;
  /** Counts the verdicts shown so far under the sheet. */
  tally?: boolean;
  tallyAt?: number;
  width?: number;
  rowHeight?: number;
  size?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  columns,
  focus = null,
  focusAt = 0,
  tally = false,
  tallyAt = 0,
  width = 1500,
  rowHeight = 66,
  size = 30,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const focused = focus !== null && frame >= focusAt;
  const valueW = 250;
  const verdictW = 260;
  const [colA, colB] = columns;

  const verdictColor = (v: Verdict) =>
    v === "win" ? colA.accent : v === "loss" ? C.danger : C.gray;

  const shown = rows.map((r, i) => {
    const at = r.verdictAt ?? r.at ?? delay + i * stagger;
    return frame >= at ? r.verdict : null;
  });
  const count = (v: Verdict) => shown.filter((s) => s === v).length;

  const cell: React.CSSProperties = {
    width: valueW,
    textAlign: "right",
    paddingRight: 36,
  };

  return (
    <div style={{ width, ...style }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          paddingBottom: 16,
          marginBottom: 10,
          borderBottom: `1px solid ${C.teal}88`,
          opacity: headP,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        <div style={{ flex: 1, paddingLeft: 24 }}>Benchmark</div>
        <div style={{ ...cell, color: colA.accent }}>{colA.label}</div>
        <div style={{ ...cell, color: colB.accent }}>{colB.label}</div>
        <div style={{ width: verdictW, textAlign: "center" }}>Result</div>
      </div>

      {rows.map((r, i) => {
        const at = r.at ?? delay + i * stagger;
        const rowP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const vAt = r.verdictAt ?? at;
        const vP = interpolate(frame, [vAt, vAt + 10], [0, 1], { ...clamp, easing: EASE });
        const called = frame >= vAt;
        const isFocus = focused && focus === i;
        const dim = focused && focus !== i ? 0.35 : 1;
        const tint = verdictColor(r.verdict);
        const winA = called && r.verdict === "win";
        const winB = called && r.verdict === "loss";

        return (
          <div
            key={`${r.label}-${r.sub ?? i}`}
            style={{
              display: "flex",
              alignItems: "center",
              height: rowHeight,
              borderRadius: 10,
              background: isFocus ? `${C.panel}cc` : i % 2 === 0 ? `${C.panel}40` : "transparent",
              border: `1px solid ${isFocus ? tint : "transparent"}`,
              boxShadow: isFocus ? glow(tint, 0.6) : "none",
              opacity: rowP * dim,
              translate: `0 ${(1 - rowP) * 14}px`,
            }}
          >
            <div style={{ flex: 1, paddingLeft: 24, display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontFamily: F.bold, fontSize: size, color: C.white, whiteSpace: "nowrap" }}>
                {r.label}
              </span>
              {r.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: size * 0.62, color: C.gray }}>{r.sub}</span>
              ) : null}
            </div>
            <div
              style={{
                ...cell,
                fontFamily: F.bold,
                fontSize: size * 1.15,
                color: r.a === null ? C.gray : winA ? colA.accent : C.white,
                textShadow: winA ? textGlow(colA.accent, 0.8) : "none",
              }}
            >
              {r.a ?? "—"}
            </div>
            <div
              style={{
                ...cell,
                fontFamily: F.bold,
                fontSize: size * 1.15,
                color: r.b === null ? C.gray : winB ? colB.accent : C.white,
                textShadow: winB ? textGlow(colB.accent, 0.8) : "none",
              }}
            >
              {r.b ?? "—"}
            </div>
            <div style={{ width: verdictW, display: "flex", justifyContent: "center" }}>
              <div
                style={{
                  padding: "6px 18px",
                  borderRadius: 999,
                  fontFamily: F.mono,
                  fontSize: size * 0.68,
                  letterSpacing: 2,
                  whiteSpace: "nowrap",
                  color: r.verdict === "win" ? C.bg : tint,
                  background: r.verdict === "win" ? tint : `${tint}18`,
                  border: `1px ${r.verdict === "none" ? "dashed" : "solid"} ${tint}`,
                  opacity: vP,
                  translate: `${(1 - vP) * 20}px 0`,
                }}
              >
                {WORD[r.verdict]}
              </div>
            </div>
          </div>
        );
      })}

      {tally ? (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 40,
            marginTop: 26,
            paddingRight: 24,
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 2,
            opacity: interpolate(frame, [tallyAt, tallyAt + 12], [0, 1], clamp),
          }}
        >
          {(["win", "tie", "loss"] as const).map((v) => (
            <span key={v} style={{ color: verdictColor(v) }}>
              {WORD[v]} <span style={{ fontFamily: F.bold, fontSize: 40 }}>{count(v)}</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};
