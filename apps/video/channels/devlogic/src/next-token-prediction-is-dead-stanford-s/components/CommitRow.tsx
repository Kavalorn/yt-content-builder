import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * Left-to-right decoding as slots: one token lands per trip through the
 * model and is locked on the spot. `bad` turns one committed token red, and
 * every token after it is chained to it — the downstream has to live with it.
 */
export const CommitRow: React.FC<{
  tokens: string[];
  /** Frame each slot commits. */
  times: number[];
  bad?: { index: number; at: number };
  size?: number;
  slot?: number;
  /** Slot index above every slot. */
  numbered?: boolean;
  accent?: string;
  style?: React.CSSProperties;
}> = ({ tokens, times, bad, size = 46, slot = 150, numbered = false, accent = C.white, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const badP = bad ? interpolate(frame, [bad.at, bad.at + 12], [0, 1], { ...clamp, easing: EASE }) : 0;

  return (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-start", ...style }}>
      {tokens.map((t, i) => {
        const at = times[i];
        const land = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE });
        const flash = interpolate(frame, [at, at + 3, at + 20], [0, 1, 0], clamp);
        const isBad = bad !== undefined && i === bad.index && badP > 0;
        const downstream = bad !== undefined && i > bad.index ? badP : 0;
        const tone = isBad ? C.danger : accent;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            {numbered ? (
              <div style={{ fontFamily: F.mono, fontSize: 24, color: isBad ? C.danger : C.gray }}>{i + 1}</div>
            ) : null}
            <div
              style={{
                minWidth: slot,
                height: size * 2,
                padding: "0 22px",
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: size,
                color: tone,
                background: land > 0 ? (isBad ? `${C.danger}22` : C.panel) : "transparent",
                border: land > 0 ? `2px solid ${isBad ? C.danger : `${C.gray}66`}` : `2px dashed ${C.gray}44`,
                boxShadow: flash > 0.02 ? glow(C.neon, flash) : isBad ? glow(C.danger, 0.6 * badP) : "none",
                whiteSpace: "pre",
              }}
            >
              <span style={{ opacity: land, translate: `0px ${(1 - land) * 14}px` }}>{t.trim()}</span>
            </div>
            <div style={{ height: 34, display: "flex", alignItems: "center", gap: 8, opacity: land }}>
              <Icon name="lock" size={28} color={isBad ? C.danger : downstream > 0 ? C.danger : C.gray} />
            </div>
            <div
              style={{
                width: slot * 0.8,
                height: 4,
                borderRadius: 2,
                background: C.danger,
                opacity: downstream * 0.7,
                scale: `${downstream} 1`,
                transformOrigin: "left center",
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
