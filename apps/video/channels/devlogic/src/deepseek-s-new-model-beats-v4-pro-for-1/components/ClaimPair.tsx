import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type PairClaim = {
  word: string;
  /** `done` — accounted for; `open` — still a question. */
  state: "done" | "open";
  note?: string;
  at: number;
};

/**
 * The film's two-part question held side by side: "cheaper" and "better" as
 * separate tiles, each with its own standing. The same pair returns whenever
 * the narration says which half has been settled and which has not.
 */
export const ClaimPair: React.FC<{ claims: [PairClaim, PairClaim] }> = ({ claims }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
      {claims.map((c, i) => {
        const p = interpolate(frame, [c.at, c.at + 14], [0, 1], { ...clamp, easing: EASE });
        const color = c.state === "done" ? C.neon : C.qwen;
        const pulse = c.state === "open" && p > 0.9 ? 0.6 + 0.4 * Math.sin((frame - c.at) / 6) : 1;
        return (
          <React.Fragment key={c.word}>
            {i === 1 ? (
              <span style={{ fontFamily: F.bold, fontSize: 90, color: C.gray, opacity: p }}>+</span>
            ) : null}
            <div
              style={{
                width: 600,
                height: 400,
                boxSizing: "border-box",
                borderRadius: 30,
                background: C.panelSoft,
                border: `2px solid ${color}${c.state === "done" ? "aa" : "77"}`,
                boxShadow: glow(color, 0.4 * pulse + 0.2),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
                opacity: p,
                translate: `0px ${(1 - p) * 40}px`,
              }}
            >
              <div
                style={{
                  width: 110,
                  height: 110,
                  borderRadius: 55,
                  border: `3px solid ${color}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 70,
                  color,
                  boxShadow: glow(color, 0.5 * pulse),
                }}
              >
                {c.state === "done" ? <Icon name="check" size={64} color={color} strokeWidth={2.4} /> : "?"}
              </div>
              <span style={{ fontFamily: F.bold, fontSize: 96, color: C.white, textShadow: textGlow(color, 0.4) }}>
                {c.word}
              </span>
              {c.note ? (
                <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color, textTransform: "uppercase" }}>
                  {c.note}
                </span>
              ) : null}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
