import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type Tier = {
  label: string;
  sub?: string;
  accent?: string;
  /** Frame the row appears. Defaults to `delay + i * stagger`. */
  at?: number;
  /** Frame a strike line crosses the label and the row dims — "not this". */
  struckAt?: number;
  /** Frame the row lights up in its accent. */
  litAt?: number;
};

export type TierOccupant = {
  /** Index into `tiers`. */
  tier: number;
  /** What sits in the row: a logo, a monogram, an icon. */
  node: React.ReactNode;
  label?: string;
  /** Horizontal slot inside the row, 0 = leftmost. */
  slot: number;
  at?: number;
  /** Outlined, not filled — a seat that is claimed rather than shown. */
  claimed?: boolean;
};

/** 0…1 → two-digit hex alpha suffix. */
const alpha = (a: number) =>
  Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * A tier list, top tier first: which rows exist, which ones a claim rules out,
 * and who already sits in the one it names.
 *
 * `StepLadder` draws progress — each tread higher than the last — and has no
 * notion of residents. `ScoreGrid` / `WinBoard` need scores or outcomes per
 * contest. A positioning claim ("frontier, not catching up") has neither: it
 * is a statement about *which row* a product belongs in and *who it shares
 * that row with*. So the rows are the data, striking a row is the rhetoric,
 * and occupants dropping into a row is the answer.
 */
export const TierBoard: React.FC<{
  tiers: Tier[];
  occupants?: TierOccupant[];
  width?: number;
  rowHeight?: number;
  labelWidth?: number;
  /** Horizontal distance between occupant slots. */
  slotWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  tiers,
  occupants = [],
  width = 1500,
  rowHeight = 170,
  labelWidth = 400,
  slotWidth = 240,
  accent = C.neon,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 18, ...style }}>
      {tiers.map((t, i) => {
        const at = t.at ?? delay + i * stagger;
        const color = t.accent ?? accent;
        const enter = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const strike =
          t.struckAt === undefined
            ? 0
            : interpolate(frame, [t.struckAt, t.struckAt + 10], [0, 1], { ...clamp, easing: EASE });
        const lit =
          t.litAt === undefined
            ? 0
            : interpolate(frame, [t.litAt, t.litAt + 12], [0, 1], { ...clamp, easing: EASE });
        const residents = occupants.filter((o) => o.tier === i);

        return (
          <div
            key={t.label}
            style={{
              position: "relative",
              height: rowHeight,
              display: "flex",
              alignItems: "center",
              borderRadius: 18,
              border: `2px solid ${lit > 0 ? `${color}${alpha(0.25 + lit * 0.75)}` : `${C.gray}33`}`,
              background: `linear-gradient(90deg, ${color}${alpha(lit * 0.16)}, ${C.panel}66)`,
              boxShadow: lit > 0.5 ? glow(color, lit * 0.7) : "none",
              opacity: enter * (1 - strike * 0.6),
              translate: `0px ${(1 - enter) * 20}px`,
            }}
          >
            <div style={{ width: labelWidth, paddingLeft: 40, position: "relative" }}>
              <div
                style={{
                  display: "inline-block",
                  position: "relative",
                  fontFamily: F.bold,
                  fontSize: 46,
                  color: lit > 0.5 ? color : C.white,
                  textShadow: lit > 0.5 ? textGlow(color, lit) : "none",
                }}
              >
                {t.label}
                <div
                  style={{
                    position: "absolute",
                    left: -8,
                    right: -8,
                    top: "54%",
                    height: 5,
                    borderRadius: 3,
                    background: C.danger,
                    scale: `${strike} 1`,
                    transformOrigin: "left center",
                  }}
                />
              </div>
              {t.sub ? (
                <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray, marginTop: 6 }}>
                  {t.sub}
                </div>
              ) : null}
            </div>

            <div style={{ position: "relative", flex: 1, height: "100%" }}>
              {residents.map((o) => {
                const oa = o.at ?? at;
                const p = interpolate(frame, [oa, oa + 16], [0, 1], { ...clamp, easing: EASE });
                return (
                  <div
                    key={`${o.tier}-${o.slot}`}
                    style={{
                      position: "absolute",
                      left: o.slot * slotWidth,
                      top: 0,
                      bottom: 0,
                      width: slotWidth - 20,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 10,
                      opacity: p,
                      translate: `0px ${(1 - p) * -40}px`,
                    }}
                  >
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 18,
                        border: o.claimed ? `2px dashed ${color}` : "2px solid transparent",
                      }}
                    >
                      {o.node}
                    </div>
                    {o.label ? (
                      <div style={{ fontFamily: F.bold, fontSize: 24, color: o.claimed ? color : C.white }}>
                        {o.label}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
