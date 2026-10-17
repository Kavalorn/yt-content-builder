import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type ParamColumn = {
  label: string;
  sub?: string;
  value: number;
  display: string;
  at: number;
  accent?: string;
  /** Logo, in the row above the names. Columns without one keep the slot. */
  mark?: React.ReactNode;
  /** Pill over the bar — "smallest". */
  tag?: string;
  tagAt?: number;
};

/**
 * Parameter counts as upright columns on one baseline, logos in a row above
 * the names (the owner's rule for comparisons). Upright because the act's
 * argument is "shortest on the board", and a short column reads as short in a
 * way a short horizontal bar does not.
 */
export const ParamColumns: React.FC<{
  items: ParamColumn[];
  max: number;
  height?: number;
  colWidth?: number;
  gap?: number;
}> = ({ items, max, height = 470, colWidth = 230, gap = 70 }) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", gap, alignItems: "flex-end" }}>
      {items.map((it) => {
        const a = it.accent ?? C.gray;
        const g = interpolate(frame, [it.at, it.at + 22], [0, 1], { ...clamp, easing: EASE });
        const tagIn =
          it.tagAt === undefined ? 0 : interpolate(frame, [it.tagAt, it.tagAt + 12], [0, 1], { ...clamp, easing: EASE });
        const h = (it.value / max) * height;
        return (
          <div
            key={it.label}
            style={{
              width: colWidth,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              opacity: interpolate(g, [0, 0.2], [0, 1], clamp),
            }}
          >
            <div style={{ height: height + 120, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", width: "100%" }}>
              {it.tag ? (
                <div
                  style={{
                    marginBottom: 12,
                    padding: "6px 16px",
                    borderRadius: 999,
                    background: `${a}22`,
                    border: `1px solid ${a}`,
                    fontFamily: F.mono,
                    fontSize: 18,
                    letterSpacing: 2,
                    color: a,
                    opacity: tagIn,
                    translate: `0px ${(1 - tagIn) * 10}px`,
                    whiteSpace: "nowrap",
                  }}
                >
                  {it.tag}
                </div>
              ) : null}
              <div style={{ fontFamily: F.bold, fontSize: 54, color: a === C.gray ? C.white : a, marginBottom: 12 }}>
                {it.display}
              </div>
              <div
                style={{
                  width: "78%",
                  height: h * g,
                  borderRadius: "12px 12px 0 0",
                  background: `linear-gradient(180deg, ${a}cc, ${a}22)`,
                  borderTop: `3px solid ${a}`,
                  boxShadow: a === C.gray ? "none" : glow(a, 0.7),
                }}
              />
            </div>
            <div style={{ width: "100%", height: 3, background: `${C.teal}88` }} />
            <div style={{ height: 76, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {it.mark ?? null}
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, textAlign: "center", whiteSpace: "nowrap" }}>
              {it.label}
            </div>
            {it.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 4 }}>{it.sub}</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
