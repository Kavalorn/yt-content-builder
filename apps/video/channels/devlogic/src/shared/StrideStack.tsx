import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type StrideStage = {
  /** Steps in the sequence at this stage. */
  count: number;
  /** Printed at the right of the row — what one step now covers. */
  sub?: string;
  at?: number;
};

/**
 * One sequence shortened stage by stage — a strided stem, a pooling pyramid,
 * patch merging — with every row spanning the same width, because it is the
 * same stretch of input: the steps get fewer and wider, the input does not
 * get shorter.
 *
 * `FlowChain` would put the stages side by side as boxes and lose the one
 * thing worth seeing, which is the density. `MagnitudeScale` places counts on
 * a log axis, which is right for orders of magnitude and wrong for "half,
 * half, half". Here each row is drawn as its actual cells (capped at
 * `maxCells` for the first row, scaled exactly for the rest), the count sits
 * at the left in large type, and `opLabel` marks each reduction between rows.
 */
export const StrideStack: React.FC<{
  stages: StrideStage[];
  maxCells?: number;
  opLabel?: string;
  spanLabel?: string;
  width?: number;
  rowHeight?: number;
  countWidth?: number;
  subWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  sweep?: number;
  style?: React.CSSProperties;
}> = ({
  stages,
  maxCells = 240,
  opLabel = "÷2",
  spanLabel,
  width = 1200,
  rowHeight = 64,
  countWidth = 220,
  subWidth = 220,
  accent = C.neon,
  delay = 0,
  stagger = 24,
  sweep = 14,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const first = stages[0]?.count ?? 1;
  const ats = stages.map((s, i) => s.at ?? delay + i * stagger);
  const latest = ats.reduce((acc, at, i) => (frame >= at ? i : acc), -1);
  const spanP = interpolate(frame, [ats[0] ?? delay, (ats[0] ?? delay) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", flexDirection: "column", ...style }}>
      {spanLabel ? (
        <div style={{ display: "flex", marginBottom: 18, opacity: spanP }}>
          <div style={{ width: countWidth }} />
          <div
            style={{
              width,
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              letterSpacing: 2,
            }}
          >
            <div style={{ width: 2, height: 16, background: `${C.gray}88` }} />
            <div style={{ flex: 1, height: 1.5, background: `${C.gray}66` }} />
            {spanLabel}
            <div style={{ flex: 1, height: 1.5, background: `${C.gray}66` }} />
            <div style={{ width: 2, height: 16, background: `${C.gray}88` }} />
          </div>
        </div>
      ) : null}

      {stages.map((s, i) => {
        const at = ats[i];
        const rowP = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
        const fill = interpolate(frame, [at, at + sweep], [0, 1], { ...clamp, easing: EASE });
        const n = Math.max(1, Math.round((maxCells * s.count) / first));
        const pitch = width / n;
        const cellGap = Math.max(1.5, Math.min(6, pitch * 0.22));
        const lead = i === latest;
        const tint = lead ? accent : C.teal;

        return (
          <React.Fragment key={s.count}>
            {i > 0 ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: 40,
                  opacity: rowP,
                }}
              >
                <div
                  style={{
                    width: countWidth,
                    paddingRight: 34,
                    boxSizing: "border-box",
                    textAlign: "right",
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: accent,
                  }}
                >
                  {opLabel}
                </div>
              </div>
            ) : null}
            <div style={{ display: "flex", alignItems: "center", height: rowHeight, opacity: rowP }}>
              <div
                style={{
                  width: countWidth,
                  paddingRight: 34,
                  boxSizing: "border-box",
                  textAlign: "right",
                  fontFamily: F.display,
                  fontSize: 58,
                  color: lead ? C.white : C.gray,
                  textShadow: lead ? textGlow(accent, 0.7) : "none",
                }}
              >
                {s.count.toLocaleString("en-US")}
              </div>
              <svg width={width} height={rowHeight} style={{ overflow: "visible" }}>
                {Array.from({ length: n }, (_, k) => {
                  const x = k * pitch;
                  if (x / width > fill) return null;
                  return (
                    <rect
                      key={k}
                      x={x + cellGap / 2}
                      y={0}
                      width={Math.max(1, pitch - cellGap)}
                      height={rowHeight}
                      rx={Math.min(6, pitch * 0.2)}
                      fill={tint}
                      opacity={lead ? 0.9 : 0.45}
                    />
                  );
                })}
              </svg>
              <div
                style={{
                  width: subWidth,
                  paddingLeft: 28,
                  boxSizing: "border-box",
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: lead ? accent : C.gray,
                  whiteSpace: "nowrap",
                }}
              >
                {s.sub}
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
