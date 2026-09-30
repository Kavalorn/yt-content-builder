import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type RatioRow = {
  label: string;
  /** How many equal cost units this contender pays. Fractions draw a partial coin. */
  units: number;
  sub?: string;
  accent?: string;
  /** Drawn before the name — a brand mark. */
  mark?: React.ReactNode;
  /** Frame the first coin lands. */
  at?: number;
};

/**
 * "At a fifth of the cost", drawn as the cost itself: one row per contender,
 * each paying in identical coins, so 1 against 5 is counted rather than
 * estimated from two bar lengths.
 *
 * `BarCompare` and `CostSheet` both need the prices. Vendors often publish
 * only the ratio — "roughly one seventh of the cost per task" — and a bar
 * chart built on that would need a made-up absolute to hang from. Coins need
 * nothing but the ratio, and they land one at a time, so the longer row
 * physically takes longer to finish paying. `ratio` names the result once
 * both rows are down.
 */
export const CostRatio: React.FC<{
  rows: RatioRow[];
  /** Big label at the right — "≈ 1/5". */
  ratio?: string;
  ratioAt?: number;
  /** Mono caption under the ratio — "cost per task". */
  ratioSub?: string;
  coin?: number;
  gap?: number;
  /** Frames between coins in one row. */
  every?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  ratio,
  ratioAt,
  ratioSub,
  coin = 72,
  gap = 18,
  every = 4,
  labelWidth = 380,
  accent = C.qwen,
  delay = 0,
  stagger = 20,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const maxUnits = Math.max(...rows.map((r) => Math.ceil(r.units)));
  const coinsW = maxUnits * coin + (maxUnits - 1) * gap;
  const rAt = ratioAt ?? delay + rows.length * stagger + maxUnits * every;
  const ratioP = interpolate(frame, [rAt, rAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 70, ...style }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        {rows.map((r, i) => {
          const tint = r.accent ?? accent;
          const at = r.at ?? delay + i * stagger;
          const rowP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const n = Math.ceil(r.units);
          return (
            <div
              key={r.label}
              style={{
                display: "flex",
                alignItems: "center",
                opacity: rowP,
                translate: `0 ${(1 - rowP) * 14}px`,
              }}
            >
              <div
                style={{
                  width: labelWidth,
                  paddingRight: 24,
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                {r.mark}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontFamily: F.bold, fontSize: 36, color: tint, whiteSpace: "nowrap" }}>
                    {r.label}
                  </span>
                  {r.sub ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 19,
                        color: C.gray,
                        letterSpacing: 2,
                        textTransform: "uppercase",
                      }}
                    >
                      {r.sub}
                    </span>
                  ) : null}
                </div>
              </div>
              <div style={{ width: coinsW, display: "flex", gap }}>
                {Array.from({ length: n }, (_, k) => {
                  const cAt = at + 6 + k * every;
                  const cP = interpolate(frame, [cAt, cAt + 10], [0, 1], { ...clamp, easing: EASE });
                  const frac = Math.min(1, r.units - k);
                  return (
                    <div
                      key={k}
                      style={{
                        width: coin * frac,
                        height: coin,
                        overflow: "hidden",
                        opacity: cP,
                        translate: `0 ${(1 - cP) * -22}px`,
                      }}
                    >
                      <div
                        style={{
                          width: coin,
                          height: coin,
                          borderRadius: coin / 2,
                          border: `3px solid ${tint}`,
                          background: `radial-gradient(circle at 35% 30%, ${tint}55, ${tint}14 70%)`,
                          boxShadow: glow(tint, 0.35),
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontFamily: F.bold,
                          fontSize: coin * 0.5,
                          color: tint,
                        }}
                      >
                        $
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {ratio ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            opacity: ratioP,
            translate: `0 ${(1 - ratioP) * 18}px`,
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 110,
              lineHeight: 1,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
              whiteSpace: "nowrap",
            }}
          >
            {ratio}
          </span>
          {ratioSub ? (
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                color: C.gray,
                letterSpacing: 3,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              }}
            >
              {ratioSub}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
