import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/** Deterministic scatter, so a share never lands as a block in the corner. */
const scatter = (i: number, seed: number) => {
  const s = Math.sin(i * 78.233 + seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

const Person: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <circle cx="12" cy="7" r="4.2" />
    <path d="M3.6 22c0-4.6 3.8-8.2 8.4-8.2s8.4 3.6 8.4 8.2Z" />
  </svg>
);

/**
 * A share of a population, drawn as the population.
 *
 * Every proportion in this film is small and specific — twelve percent of the
 * world's compute, one American in ten, one in five — and a percentage on a
 * card is a number the viewer files away without picturing. Countable units
 * make the same claim visible: you can check one-in-five by looking at it.
 *
 * `TileField` flips a share of its tiles to a fail colour, which is a
 * different sentence (something went wrong with that share). Here nothing has
 * failed; a part of a group is simply doing something the rest is not.
 *
 * `extinguishTo` is the one destructive use: the population going dark in the
 * race ending. It sweeps in scattered order rather than left to right, because
 * a progress bar of people would read as a schedule.
 */
export const DotGrid: React.FC<{
  cols: number;
  rows: number;
  /** How many units are lit. Scattered deterministically unless `litFirst`. */
  lit?: number;
  /** Light the first `lit` units instead of scattering them. */
  litFirst?: boolean;
  /** Frame the share lights up. Before it the whole field reads as one group,
   * which is what lets the narration name the share and the picture answer. */
  litAt?: number;
  litColor?: string;
  dimColor?: string;
  glyph?: "square" | "person";
  size?: number;
  gap?: number;
  delay?: number;
  stagger?: number;
  /** Frames over which every unit goes dark. */
  extinguishFrom?: number;
  extinguishTo?: number;
  seed?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({
  cols,
  rows,
  lit = 0,
  litFirst = false,
  litAt,
  litColor = C.neon,
  dimColor = C.gray,
  glyph = "square",
  size = 26,
  gap = 10,
  delay = 0,
  stagger = 0.6,
  extinguishFrom,
  extinguishTo,
  seed = 7,
  label,
  style,
}) => {
  const frame = useCurrentFrame();
  const total = cols * rows;

  const wipe =
    extinguishFrom === undefined
      ? 0
      : interpolate(
          frame,
          [extinguishFrom, extinguishTo ?? extinguishFrom + 30],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );

  // Which indices are lit: the lowest `lit` scatter scores, so the set is
  // stable for a given seed and spread across the field.
  const ranked = Array.from({ length: total }, (_, i) => ({
    i,
    r: scatter(i, seed),
  }))
    .sort((a, b) => a.r - b.r)
    .slice(0, lit)
    .map((x) => x.i);
  const litSet = litFirst
    ? Array.from({ length: lit }, (_, i) => i)
    : ranked;

  return (
    <div style={{ display: "inline-block", ...style }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${size}px)`,
          gap,
        }}
      >
        {Array.from({ length: total }).map((_, i) => {
          const on =
            litSet.indexOf(i) >= 0 && (litAt === undefined || frame >= litAt);
          const dead = wipe > scatter(i, seed + 3);
          const d = delay + i * stagger;
          const p = interpolate(frame, [d, d + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const color = dead ? "#333B44" : on ? litColor : dimColor;
          const alpha = dead ? 1 : on ? 1 : 0.28;

          return (
            <div
              key={i}
              style={{
                width: size,
                height: size,
                opacity: p * alpha,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {glyph === "person" ? (
                <Person size={size} color={color} />
              ) : (
                <div
                  style={{
                    width: size,
                    height: size,
                    borderRadius: 4,
                    background: on && !dead ? `${color}55` : `${color}1A`,
                    border: `1px solid ${color}${on && !dead ? "" : "55"}`,
                    boxShadow: on && !dead ? `0 0 10px ${color}66` : "none",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {label ? (
        <div
          style={{
            marginTop: 18,
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 3,
            color: C.gray,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
