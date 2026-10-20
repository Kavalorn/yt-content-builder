import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type AreaItem = {
  label?: string;
  value: number;
  /** Big figure under the square — "209M". */
  display?: string;
  sub?: string;
  accent?: string;
  /** Brand mark drawn before the label. */
  mark?: React.ReactNode;
  at?: number;
};

/**
 * Sizes as squares whose *area* is the value, standing on one baseline.
 *
 * `BarCompare` draws lengths, which is right for scores and wrong for "how
 * big is this model": a 12× bar reads as a long line, a 12× square reads as
 * mass — the way a parameter count is felt. Each square is filled with a
 * fine cell texture so it reads as stuff, not as a button, and `ratio` names
 * the multiple between two of them in a pill above the row. Squares grow up
 * from the baseline (scaleY), never zoom.
 */
export const AreaCompare: React.FC<{
  items: AreaItem[];
  /** Side of the largest square, in px. */
  maxSide?: number;
  gap?: number;
  ratio?: { label: string; sub?: string; at?: number; color?: string };
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ items, maxSide = 440, gap = 70, ratio, accent = C.neon, delay = 0, stagger = 12, style }) => {
  const frame = useCurrentFrame();
  const max = Math.max(...items.map((i) => i.value), 1e-9);
  const rP = ratio
    ? interpolate(frame, [ratio.at ?? delay, (ratio.at ?? delay) + 14], [0, 1], { ...clamp, easing: EASE })
    : 0;
  const rc = ratio?.color ?? C.white;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", ...style }}>
      {ratio ? (
        <div
          style={{
            marginBottom: 34,
            padding: "12px 30px",
            borderRadius: 999,
            border: `1.5px solid ${rc}88`,
            background: C.bgDeep,
            display: "flex",
            alignItems: "baseline",
            gap: 16,
            opacity: rP,
            translate: `0 ${(1 - rP) * 14}px`,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 46, color: rc, textShadow: textGlow(rc, 0.5) }}>
            {ratio.label}
          </span>
          {ratio.sub ? (
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1 }}>{ratio.sub}</span>
          ) : null}
        </div>
      ) : null}

      <div style={{ display: "flex", alignItems: "flex-start", gap }}>
        {items.map((it, i) => {
          const at = it.at ?? delay + i * stagger;
          const a = it.accent ?? accent;
          const side = Math.max(10, maxSide * Math.sqrt(it.value / max));
          const grow = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: EASE });
          const label = interpolate(frame, [at + 8, at + 22], [0, 1], { ...clamp, easing: EASE });
          const cell = Math.max(8, Math.min(22, side / 10));
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              {/* Every column is as tall as the largest square, so all of them share one baseline. */}
              <div style={{ height: maxSide, display: "flex", alignItems: "flex-end" }}>
              <div
                style={{
                  width: side,
                  height: side,
                  borderRadius: Math.min(14, side * 0.08),
                  border: `2px solid ${a}`,
                  background: `linear-gradient(0deg, ${a}40, ${a}14), repeating-linear-gradient(0deg, transparent 0 ${cell - 1}px, ${a}22 ${cell - 1}px ${cell}px), repeating-linear-gradient(90deg, transparent 0 ${cell - 1}px, ${a}22 ${cell - 1}px ${cell}px)`,
                  boxShadow: grow > 0.98 ? glow(a, 0.7) : "none",
                  transformOrigin: "center bottom",
                  scale: `1 ${grow}`,
                  opacity: grow > 0 ? 1 : 0,
                }}
              />
              </div>
              <div
                style={{
                  marginTop: 22,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  opacity: label,
                  translate: `0 ${(1 - label) * 10}px`,
                }}
              >
                {it.display ? (
                  <span style={{ fontFamily: F.bold, fontSize: 52, color: a, textShadow: textGlow(a, 0.5) }}>
                    {it.display}
                  </span>
                ) : null}
                {it.label || it.mark ? (
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      fontFamily: F.bold,
                      fontSize: 28,
                      color: C.white,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {it.mark}
                    {it.label}
                  </span>
                ) : null}
                {it.sub ? (
                  <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1, whiteSpace: "nowrap" }}>
                    {it.sub}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
