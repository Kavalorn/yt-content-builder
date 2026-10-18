import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type VerdictLine = {
  label: string;
  sub: string;
  stamp: string;
  color: string;
  at: number;
  /** Brand mark beside the label, for a finding that names a company. */
  mark?: React.ReactNode;
};

/**
 * The closing summary as a list of findings, each read first and then
 * stamped: the row arrives, and its standing lands as a coloured stamp a
 * beat later, so the colour carries the judgement, not a sentence.
 */
export const VerdictBoard: React.FC<{ lines: VerdictLine[]; width?: number }> = ({ lines, width = 1500 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 22 }}>
      {lines.map((l) => {
        const p = interpolate(frame, [l.at, l.at + 12], [0, 1], { ...clamp, easing: EASE });
        const s = interpolate(frame, [l.at + 14, l.at + 21], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={l.label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "28px 44px",
              borderRadius: 22,
              background: C.panelSoft,
              border: `1px solid ${s > 0.5 ? `${l.color}77` : `${C.gray}22`}`,
              opacity: p,
              translate: `0px ${(1 - p) * 20}px`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <div
                style={{
                  width: 14,
                  height: 64,
                  borderRadius: 7,
                  background: s > 0.5 ? l.color : `${C.gray}44`,
                  boxShadow: s > 0.5 ? glow(l.color, 0.6) : "none",
                }}
              />
              {l.mark}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>{l.label}</span>
                <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
                  {l.sub}
                </span>
              </div>
            </div>
            <div
              style={{
                padding: "12px 30px",
                borderRadius: 14,
                border: `3px solid ${l.color}`,
                background: `${l.color}18`,
                fontFamily: F.bold,
                fontSize: 38,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: l.color,
                textShadow: textGlow(l.color, 0.6),
                opacity: s,
                rotate: `${(1 - s) * -6 - 2}deg`,
                translate: `${(1 - s) * 30}px 0px`,
              }}
            >
              {l.stamp}
            </div>
          </div>
        );
      })}
    </div>
  );
};
