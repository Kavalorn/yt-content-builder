import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

export type MultiplierStep = {
  /** The multiplier itself: 1.5, 4, 10. */
  value: number;
  /** Frame it lands on — the word, not a round second. */
  at: number;
};

/**
 * The research progress multiplier: one week of human work in, more than a
 * week of progress out.
 *
 * Act 2 draws it at 1.5 and act 4 walks it to 10, and both use the same
 * `max` so the two frames are directly comparable from memory. That is the
 * whole reason this is a component and not two bespoke layouts — at 1.5 the
 * amber bar is a stub next to a scale that looks absurdly generous, and the
 * viewer is meant to remember that stub when the same scale fills up eight
 * minutes of scenario later.
 *
 * The value snaps rather than counting: the narration names three discrete
 * numbers, and a counter rolling through 2.7 would invent a reading that was
 * never taken.
 */
export const Multiplier: React.FC<{
  steps: MultiplierStep[];
  max?: number;
  width?: number;
  accent?: string;
  /** Caption under the delivered bar. */
  note?: string;
  delay?: number;
}> = ({
  steps,
  max = 10,
  width = 1180,
  accent = C.qwen,
  note,
  delay = 0,
}) => {
  const frame = useCurrentFrame();

  const reached = steps.filter((s) => frame >= s.at);
  const current = reached[reached.length - 1];
  const previous = reached.length > 1 ? reached[reached.length - 2] : undefined;

  // The bar travels between two named readings; it never rests on a number
  // nobody said.
  const value = current
    ? interpolate(
        frame,
        [current.at, current.at + 11],
        [previous?.value ?? 0, current.value],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
      )
    : 0;

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const row = (
    label: string,
    fraction: number,
    color: string,
    strong: boolean,
  ) => (
    <div style={{ width }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          color: C.gray,
          marginBottom: 10,
        }}
      >
        {label}
      </div>
      <div
        style={{
          height: strong ? 64 : 44,
          borderRadius: 8,
          background: "rgba(160,170,178,0.08)",
          border: "1px solid rgba(160,170,178,0.18)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${Math.min(1, fraction) * 100}%`,
            background: `linear-gradient(90deg, ${color}66, ${color}22)`,
            borderRight: `3px solid ${color}`,
            boxShadow: strong ? `0 0 30px ${color}44` : "none",
          }}
        />
      </div>
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 60,
        opacity: enter,
        translate: `0px ${(1 - enter) * 16}px`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {row("ONE WEEK OF HUMAN WORK", 1 / max, C.gray, false)}
        {row("PROGRESS THAT COMES OUT", value / max, accent, true)}
        {note ? (
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 24,
              color: C.gray,
              marginTop: -6,
            }}
          >
            {note}
          </div>
        ) : null}
      </div>

      <div
        style={{
          fontFamily: F.bold,
          fontSize: 132,
          lineHeight: 1,
          color: accent,
          textShadow: textGlow(accent, 1.2),
          opacity: current ? 1 : 0,
          minWidth: 250,
          textAlign: "center",
        }}
      >
        ×{current ? current.value : ""}
      </div>
    </div>
  );
};
