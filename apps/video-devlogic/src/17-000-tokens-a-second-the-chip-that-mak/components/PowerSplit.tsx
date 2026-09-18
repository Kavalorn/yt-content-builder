import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * One accelerator's energy budget as a single bar, with the majority segment
 * deliberately unnamed until the script names it.
 *
 * Specific to this film rather than shared, because the whole value of the
 * shape is that it appears three times across the cold open in the same place
 * on screen: first as "a sliver computes and the rest is a question mark",
 * then with the question mark answered, then with numbers on it. A general
 * proportion bar would let any caller skip the withheld beat, which is the
 * only reason this exists instead of `BarCompare`.
 */
export const PowerSplit: React.FC<{
  /** 0…1 share that actually reaches the arithmetic. */
  computeShare: number;
  /** Placeholder printed in the majority segment before it is named. */
  unknownLabel?: string;
  /** Names the majority segment. Omit to keep the placeholder. */
  revealLabel?: string;
  revealAt?: number;
  computeLabel?: string;
  /** Percentage captions, revealed together at `numbersAt`. */
  numbers?: [string, string];
  numbersAt?: number;
  title?: string;
  width?: number;
  height?: number;
  delay?: number;
  growDuration?: number;
  style?: React.CSSProperties;
}> = ({
  computeShare,
  unknownLabel = "?",
  revealLabel,
  revealAt = 0,
  computeLabel = "compute",
  numbers,
  numbersAt = 0,
  title,
  width = 1440,
  height = 132,
  delay = 0,
  growDuration = 24,
  style,
}) => {
  const frame = useCurrentFrame();

  const grow = interpolate(frame, [delay, delay + growDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const named = revealLabel !== undefined && frame >= revealAt;
  const swap = interpolate(frame, [revealAt, revealAt + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const bulk = named ? C.danger : C.gray;

  return (
    <div style={{ width, ...style }}>
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 14,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {title}
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          width,
          height,
          borderRadius: 10,
          border: `1px solid ${C.panel}`,
          background: `${C.bgDeep}aa`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: (1 - computeShare) * width * grow,
            height: "100%",
            background: named
              ? `linear-gradient(90deg, ${C.danger}3a, ${C.danger}20)`
              : `repeating-linear-gradient(135deg, ${C.panel}cc 0 14px, ${C.bgDeep}cc 14px 28px)`,
            borderRight: `1px solid ${bulk}55`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <span
            style={{
              fontFamily: named ? F.bold : F.mono,
              fontSize: named ? 44 : 64,
              color: named ? C.white : C.gray,
              textShadow: named ? textGlow(C.danger, 1) : "none",
              whiteSpace: "nowrap",
              opacity: named ? swap : 1 - swap,
            }}
          >
            {named ? revealLabel : unknownLabel}
          </span>
        </div>

        <div
          style={{
            width: computeShare * width * grow,
            height: "100%",
            background: `linear-gradient(90deg, ${C.neon}30, ${C.neon}18)`,
            boxShadow: glow(C.neon, 0.6),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 26,
              color: C.neon,
              whiteSpace: "nowrap",
              opacity: grow,
            }}
          >
            {computeLabel}
          </span>
        </div>
      </div>

      {numbers ? (
        <div
          style={{
            display: "flex",
            width,
            marginTop: 12,
            opacity: interpolate(frame, [numbersAt, numbersAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <span
            style={{
              width: (1 - computeShare) * width,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 30,
              color: C.danger,
            }}
          >
            {numbers[0]}
          </span>
          <span
            style={{
              width: computeShare * width,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 30,
              color: C.neon,
            }}
          >
            {numbers[1]}
          </span>
        </div>
      ) : null}
    </div>
  );
};
