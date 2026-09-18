import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type LadderStep = {
  label: string;
  /** Short caption under the tread — a date, a rank, a unit. */
  sub?: string;
  accent?: string;
};

/**
 * Milestones as a staircase: each step stands higher than the one before it.
 *
 * `FlowChain` puts its nodes on one line and joins them with arrows, which
 * reads as "then, then, then" — sequence without altitude. A capability ladder
 * is a claim about *height*: the interesting thing is not that the fourth item
 * comes after the third, it is that each tread clears the one below it, and
 * that the last one has nothing above it. `openTop` leaves the top step
 * running past the plot area for exactly that reason — drawing a ceiling would
 * claim a limit the source never states.
 */
export const StepLadder: React.FC<{
  steps: LadderStep[];
  /** Per-step entrance frames. Overrides `delay` / `stagger`. */
  delays?: number[];
  delay?: number;
  stagger?: number;
  width?: number;
  /** Height of the plot area the risers are drawn into. */
  height?: number;
  accent?: string;
  openTop?: boolean;
  style?: React.CSSProperties;
}> = ({
  steps,
  delays,
  delay = 0,
  stagger = 16,
  width = 1440,
  height = 480,
  accent = C.neon,
  openTop = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = steps.length;

  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        alignItems: "flex-end",
        gap: 16,
        ...style,
      }}
    >
      {steps.map((s, i) => {
        const d = delays?.[i] ?? delay + i * stagger;
        const p = interpolate(frame, [d, d + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const color = s.accent ?? accent;
        // The top step is allowed past the plot area when `openTop`.
        const target =
          (height * (i + 1)) / n + (openTop && i === n - 1 ? height * 0.12 : 0);

        return (
          <div
            key={s.label}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              height: "100%",
            }}
          >
            <div
              style={{
                opacity: p,
                translate: `0px ${(1 - p) * 18}px`,
                marginBottom: 14,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  lineHeight: 1.15,
                  color: C.white,
                }}
              >
                {s.label}
              </div>
              {s.sub ? (
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 2,
                    color,
                    textShadow: textGlow(color, 0.7),
                    marginTop: 6,
                  }}
                >
                  {s.sub}
                </div>
              ) : null}
            </div>

            <div
              style={{
                height: target * p,
                borderRadius: "8px 8px 0 0",
                background: `linear-gradient(180deg, ${color}44, ${color}0D)`,
                borderTop: `3px solid ${color}`,
                borderLeft: `1px solid ${color}44`,
                borderRight: `1px solid ${color}44`,
                boxShadow: `0 -6px 30px ${color}22`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
