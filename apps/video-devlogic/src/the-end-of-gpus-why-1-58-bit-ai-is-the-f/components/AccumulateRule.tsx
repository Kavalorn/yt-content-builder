import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

export type Pair = { a: number; w: -1 | 0 | 1 };

const COL = 118;
const GAP = 14;

/**
 * One row of a ternary matmul walked through by hand: an 8-bit activation, the
 * weight that decides what happens to it, and the accumulator that is the only
 * thing being written.
 *
 * `TernaryGrid` shows what the weights *are*; this shows what they *do*, which
 * is the claim the act is making — that a multiply never happens. The
 * contribution row prints `+37` and `−12` rather than `37 × 1`, because the
 * whole point is that the second form is never evaluated.
 */
export const AccumulateRule: React.FC<{
  pairs: Pair[];
  delay?: number;
  /** Frame the sweep starts. */
  startAt: number;
  /** Frames per column. */
  every?: number;
  style?: React.CSSProperties;
}> = ({ pairs, delay = 0, startAt, every = 24, style }) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const done = Math.max(
    0,
    Math.min(pairs.length, Math.floor((frame - startAt) / every) + 1),
  );
  // Nothing stays lit once the sweep has run off the end of the row.
  const active =
    frame >= startAt && frame < startAt + pairs.length * every ? done - 1 : -1;
  const acc = pairs
    .slice(0, done)
    .reduce((sum, p) => sum + p.a * p.w, 0);

  const lastEvent = startAt + (done - 1) * every;
  const kick =
    done > 0
      ? interpolate(frame, [lastEvent, lastEvent + 4, lastEvent + 14], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 58,
        opacity: appear,
        ...style,
      }}
    >
      <div style={{ display: "flex", gap: GAP }}>
        {pairs.map((p, i) => {
          const born = delay + 10 + i * 4;
          const bornP = interpolate(frame, [born, born + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const isActive = i === active;
          const seen = i < done;
          const tone = p.w === 1 ? C.neon : p.w === -1 ? C.teal : C.gray;
          const op = p.w === 1 ? `+${p.a}` : p.w === -1 ? `−${p.a}` : "skip";

          return (
            <div
              key={i}
              style={{
                width: COL,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
                opacity: bornP * (seen && !isActive ? 0.72 : 1),
                translate: `0px ${(1 - bornP) * 14}px`,
              }}
            >
              <Cell
                text={String(p.a)}
                color={C.minimax}
                lit={isActive}
                size={34}
              />
              <Arrow lit={isActive} />
              <Cell
                text={p.w === 1 ? "+1" : p.w === -1 ? "−1" : "0"}
                color={tone}
                lit={isActive}
                size={32}
                faint={p.w === 0}
              />
              <div
                style={{
                  height: 44,
                  display: "flex",
                  alignItems: "center",
                  fontFamily: F.mono,
                  fontSize: p.w === 0 ? 22 : 30,
                  color: p.w === 0 ? C.gray : C.white,
                  opacity: seen ? 1 : 0,
                  textShadow: isActive && p.w !== 0 ? textGlow(tone, 1) : "none",
                }}
              >
                {op}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          width: 300,
          padding: "34px 28px",
          borderRadius: 20,
          border: `1px solid ${C.neon}${done > 0 ? "88" : "33"}`,
          background: `${C.neon}0C`,
          boxShadow: glow(C.neon, 0.3 + kick * 0.9),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        <span
          style={{
            fontFamily: F.regular,
            fontSize: 20,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          accumulator
        </span>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 66,
            color: C.white,
            textShadow: textGlow(C.neon, 0.6 + kick),
          }}
        >
          {acc}
        </span>
      </div>
    </div>
  );
};

const Cell: React.FC<{
  text: string;
  color: string;
  lit: boolean;
  size: number;
  faint?: boolean;
}> = ({ text, color, lit, size, faint = false }) => (
  <div
    style={{
      width: COL,
      height: 78,
      borderRadius: 12,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: F.mono,
      fontSize: size,
      color: faint ? C.gray : color,
      background: `${color}${faint ? "08" : lit ? "26" : "14"}`,
      border: `1px solid ${color}${lit ? "CC" : faint ? "33" : "66"}`,
      boxShadow: lit ? glow(color, 0.8) : "none",
    }}
  >
    {text}
  </div>
);

const Arrow: React.FC<{ lit: boolean }> = ({ lit }) => (
  <svg width={16} height={20} viewBox="0 0 16 20" fill="none">
    <path
      d="M8 1 v14 M3 11 l5 5 5-5"
      stroke={lit ? C.neon : `${C.gray}66`}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
