import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type BarItem = {
  label: string;
  value: number;
  display: string;
  accent?: string;
  /** Drawn before the label — a brand mark, for ranked lists of products. */
  mark?: React.ReactNode;
};

/** Horizontal bars for side-by-side numeric comparisons
 * (parameter counts, VRAM, latency ...). */
export const BarCompare: React.FC<{
  items: BarItem[];
  max?: number;
  delay?: number;
  /** Explicit per-bar entrance frames — overrides `delay`/`stagger`. Needed
   * whenever the bars are named by the narration at uneven intervals. */
  delays?: number[];
  stagger?: number;
  width?: number;
  barHeight?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  max,
  delay = 0,
  delays,
  stagger = 16,
  width = 900,
  barHeight = 54,
  style,
}) => {
  const frame = useCurrentFrame();
  const peak = max ?? Math.max(...items.map((i) => i.value));

  return (
    <div
      style={{ width, display: "flex", flexDirection: "column", gap: 30, ...style }}
    >
      {items.map((item, i) => {
        const d = delays?.[i] ?? delay + i * stagger;
        const p = interpolate(frame, [d, d + 26], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const accent = item.accent ?? C.neon;

        return (
          <div key={item.label} style={{ opacity: p > 0 ? 1 : 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: 12,
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  fontFamily: F.regular,
                  fontSize: 28,
                  letterSpacing: 2,
                  color: C.white,
                }}
              >
                {item.mark}
                {item.label}
              </span>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 38,
                  color: accent,
                  opacity: interpolate(p, [0.55, 1], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {item.display}
              </span>
            </div>
            <div
              style={{
                height: barHeight,
                borderRadius: 12,
                background: `${C.panel}88`,
                border: `1px solid ${accent}22`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${(item.value / peak) * 100 * p}%`,
                  borderRadius: 12,
                  background: `linear-gradient(90deg, ${accent}44, ${accent})`,
                  boxShadow: `0 0 30px ${accent}55`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
