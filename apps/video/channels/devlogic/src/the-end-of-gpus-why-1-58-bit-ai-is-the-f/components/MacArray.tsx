import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * A die with its functional units drawn as a grid, and a frame at which those
 * units stop being needed.
 *
 * `ExpertGrid` counts parameters and `TernaryGrid` spells out weight values —
 * both are pictures of a *model*. This is a picture of the chip underneath it:
 * the cells carry the operation the silicon is built around, and the whole
 * point of Act 6 is that the same die drawn twice, once full of `×+` and once
 * full of `±`, is two different industries.
 */
export const MacArray: React.FC<{
  cols?: number;
  rows?: number;
  /** What each functional unit does. */
  glyph?: string;
  dieLabel?: string;
  accent?: string;
  cell?: number;
  gap?: number;
  delay?: number;
  stagger?: number;
  /** Frame the units go dark — built for an operation nobody runs any more. */
  darkAt?: number;
  note?: string;
  noteAt?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 12,
  rows = 5,
  glyph = "×+",
  dieLabel = "GPU · TPU",
  accent = C.qwen,
  cell = 72,
  gap = 10,
  delay = 0,
  stagger = 0.8,
  darkAt,
  note,
  noteAt,
  style,
}) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const dark =
    darkAt === undefined
      ? 0
      : interpolate(frame, [darkAt, darkAt + 22], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const tone = dark > 0.5 ? C.gray : accent;
  const pads = Array.from({ length: cols }, (_, i) => i);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        opacity: appear,
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          padding: 30,
          borderRadius: 20,
          border: `2px solid ${tone}${dark > 0.5 ? "44" : "88"}`,
          background: `${tone}0A`,
          boxShadow: dark > 0.5 ? "none" : glow(tone, 0.5 * (1 - dark)),
        }}
      >
        {/* bond pads, so the block reads as a die and not as a table */}
        <div
          style={{
            position: "absolute",
            left: 30,
            right: 30,
            top: -7,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {pads.map((i) => (
            <div
              key={i}
              style={{
                width: 14,
                height: 5,
                borderRadius: 2,
                background: `${tone}${dark > 0.5 ? "33" : "88"}`,
              }}
            />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 30,
            right: 30,
            bottom: -7,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {pads.map((i) => (
            <div
              key={i}
              style={{
                width: 14,
                height: 5,
                borderRadius: 2,
                background: `${tone}${dark > 0.5 ? "33" : "88"}`,
              }}
            />
          ))}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
            gap,
          }}
        >
          {Array.from({ length: cols * rows }, (_, i) => {
            const at = delay + 8 + i * stagger;
            const p = interpolate(frame, [at, at + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            return (
              <div
                key={i}
                style={{
                  width: cell,
                  height: cell * 0.72,
                  borderRadius: 8,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: cell * 0.32,
                  color: tone,
                  background: `${tone}${dark > 0.5 ? "08" : "1C"}`,
                  border: `1px solid ${tone}${dark > 0.5 ? "22" : "77"}`,
                  opacity: p * (1 - dark * 0.55),
                }}
              >
                <span style={{ opacity: 1 - dark }}>{glyph}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          fontFamily: F.regular,
          fontSize: 24,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: tone,
        }}
      >
        {dieLabel}
      </div>

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 32,
            color: C.white,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 40, (noteAt ?? delay + 40) + 16],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
