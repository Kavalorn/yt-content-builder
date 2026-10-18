import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A price as a physical stack of identical coins, seen slightly from above:
 * one coin per unit, landing one after another from `at`, bottom first.
 * Two towers on one floor make "sixteen times more" a height you can see.
 */
export const CoinTower: React.FC<{
  coins: number;
  at: number;
  /** Frames between coins. */
  every?: number;
  width?: number;
  /** Vertical step between stacked coins. */
  step?: number;
  accent: string;
}> = ({ coins, at, every = 5, width = 210, step = 30, accent }) => {
  const frame = useCurrentFrame();
  const face = width * 0.32;
  const height = face + (coins - 1) * step + step * 0.6;
  const landed = Math.max(0, Math.min(coins, Math.floor((frame - at) / every) + 1));

  return (
    <div style={{ position: "relative", width, height }}>
      {Array.from({ length: coins }, (_, k) => {
        const cAt = at + k * every;
        const p = interpolate(frame, [cAt, cAt + 9], [0, 1], { ...clamp, easing: EASE });
        const bottom = k * step;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: 0,
              bottom,
              width,
              height: face + step * 0.6,
              opacity: p,
              translate: `0px ${(1 - p) * -46}px`,
            }}
          >
            {/* rim: the coin's edge, visible under the face */}
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                width,
                height: face,
                borderRadius: "50%",
                background: `${accent}55`,
                border: `3px solid ${accent}`,
                boxSizing: "border-box",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: step * 0.6 - 2,
                width,
                height: face,
                borderRadius: "50%",
                background: `radial-gradient(ellipse at 40% 35%, ${accent}66, #1A1E23 78%)`,
                border: `3px solid ${accent}`,
                boxSizing: "border-box",
                boxShadow: k === landed - 1 ? glow(accent, 0.6) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: face * 0.5,
                color: accent,
              }}
            >
              $
            </div>
          </div>
        );
      })}
    </div>
  );
};
