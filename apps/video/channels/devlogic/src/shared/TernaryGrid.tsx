import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const hash = (i: number, seed: number) => {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A quantised weight matrix drawn as the cells it actually contains: +1, −1,
 * and the zeros.
 *
 * `ExpertGrid` also draws a block of cells, but its claim is about *how many*
 * parameters are resident — every cell is the same kind of thing and only the
 * count matters. Here the claim is about the alphabet: a weight is one of
 * three symbols, and the third symbol is the interesting one. So the cells
 * carry glyphs, the two signs get different fills, and `holes` empties the
 * zeros out rather than colouring them — because the point of a zero weight is
 * that it is a connection that no longer exists, not a connection with a small
 * value.
 *
 * The layout is deterministic from `seed`, so the same matrix can be shown in
 * several scenes and the viewer recognises it.
 */
export const TernaryGrid: React.FC<{
  rows?: number;
  cols?: number;
  /** 0…1 share of cells holding zero. */
  zeros?: number;
  seed?: number;
  cell?: number;
  gap?: number;
  /** Draw zeros as empty slots instead of a value. */
  holes?: boolean;
  /** Frame the zeros empty out. Defaults to the moment they appear. */
  holesAt?: number;
  /** Row/column index of a single cell to keep lit while the rest sit back. */
  focus?: { row: number; col: number };
  focusAt?: number;
  plus?: string;
  minus?: string;
  label?: string;
  note?: string;
  noteAt?: number;
  legend?: boolean;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows = 8,
  cols = 14,
  zeros = 0.34,
  seed = 7,
  cell = 46,
  gap = 8,
  holes = false,
  holesAt,
  focus,
  focusAt,
  plus = C.neon,
  minus = C.teal,
  label,
  note,
  noteAt,
  legend = false,
  delay = 0,
  stagger = 0.6,
  style,
}) => {
  const frame = useCurrentFrame();

  const values = useMemo(() => {
    const n = rows * cols;
    return Array.from({ length: n }, (_, i) => {
      const h = hash(i, seed);
      if (h < zeros) return 0;
      return hash(i + 1000, seed) < 0.5 ? -1 : 1;
    });
  }, [rows, cols, zeros, seed]);

  const emptyFrom = holesAt ?? delay;
  const empty = holes
    ? interpolate(frame, [emptyFrom, emptyFrom + 18], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      })
    : 0;

  const focusOn =
    focus === undefined
      ? 0
      : interpolate(
          frame,
          [focusAt ?? delay, (focusAt ?? delay) + 14],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
        );

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 18, ...style }}
    >
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 2,
            color: C.gray,
            opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {label}
        </div>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap,
        }}
      >
        {values.map((v, i) => {
          const at = delay + i * stagger;
          const p = interpolate(frame, [at, at + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const isFocus =
            focus !== undefined &&
            Math.floor(i / cols) === focus.row &&
            i % cols === focus.col;
          const back = focus === undefined ? 1 : 1 - focusOn * (isFocus ? 0 : 0.72);

          const accent = v === 1 ? plus : v === -1 ? minus : C.gray;
          const zeroed = v === 0;
          const solidity = zeroed ? 1 - empty : 1;

          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: cell * 0.44,
                color: accent,
                background: zeroed
                  ? `rgba(255,255,255,${0.03 * solidity})`
                  : `${accent}1F`,
                border: `1px solid ${accent}${zeroed ? "33" : "AA"}`,
                boxShadow:
                  zeroed || !isFocus ? undefined : glow(accent, 1.1 * focusOn),
                opacity: p * back * (zeroed ? 0.35 + 0.65 * solidity : 1),
              }}
            >
              {zeroed ? (empty > 0.5 ? "" : "0") : v === 1 ? "+1" : "−1"}
            </div>
          );
        })}
      </div>

      {legend ? (
        <div style={{ display: "flex", gap: 30, marginTop: 4 }}>
          <LegendKey glyph="+1" color={plus} text="add" delay={delay + 20} />
          <LegendKey glyph="−1" color={minus} text="subtract" delay={delay + 26} />
          <LegendKey glyph="0" color={C.gray} text="skip" delay={delay + 32} />
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 26,
            color: C.gray,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 30, (noteAt ?? delay + 30) + 16],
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

const LegendKey: React.FC<{
  glyph: string;
  color: string;
  text: string;
  delay: number;
}> = ({ glyph, color, text, delay }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <span
        style={{
          width: 42,
          height: 32,
          borderRadius: 6,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.mono,
          fontSize: 18,
          color,
          background: `${color}1F`,
          border: `1px solid ${color}88`,
        }}
      >
        {glyph}
      </span>
      <span style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>
        {text}
      </span>
    </div>
  );
};
