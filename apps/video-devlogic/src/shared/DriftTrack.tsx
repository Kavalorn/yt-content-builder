import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, drift } from "./theme";

/**
 * The chunk row: a chapter rendered as the blocks a TTS tool actually
 * generates, each tinted along the `drift()` ramp by its position in the row.
 *
 * The tint is a property of the chunk's index, not of an animation — the row
 * is coloured the moment it appears. That is the argument: the drift already
 * happened while you were not listening, and no single block is the bad one.
 * `solo` dims everything except one block, which is what solo review actually
 * shows you; `unified` dissolves the seams into one continuous gradient bar,
 * which is what the stitched file sounds like. The same component in both
 * modes is the point — nothing about the row changed between them.
 */
export const DriftTrack: React.FC<{
  chunks?: number;
  /** Colour of chunk 0 — the reference identity. */
  from?: string;
  /** Colour of the last chunk — the cousin of it. */
  to?: string;
  /**
   * Fraction of the row that has drifted, measured from the right.
   * 0 keeps the whole row at `from` (the TEXT track, which never drifts);
   * 1 ramps across everything.
   */
  amount?: number;
  /** Index lit while the rest sits near black. Solo review is blind by design. */
  solo?: number | null;
  /** Indices carrying a tick — every chunk that passed on its own. */
  checks?: number[];
  seams?: boolean;
  /** Collapse to one continuous bar: the stitched file, not the chunk list. */
  unified?: boolean;
  /** Playhead across the row, 0…1. */
  playhead?: number | null;
  label?: string;
  width?: number;
  height?: number;
  delay?: number;
  /** Per-chunk entrance offset, in frames. 0 lands the whole row at once. */
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  chunks = 14,
  from = C.neon,
  to = C.qwen,
  amount = 1,
  solo = null,
  checks = [],
  seams = true,
  unified = false,
  playhead = null,
  label,
  width = 1480,
  height = 150,
  delay = 0,
  stagger = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  /** Where chunk `i` sits on the ramp, once `amount` of the row has drifted. */
  const tintAt = (i: number) => {
    if (amount <= 0) return 0;
    const p = chunks < 2 ? 1 : i / (chunks - 1);
    return Math.max(0, Math.min(1, (p - (1 - amount)) / amount));
  };

  return (
    <div
      style={{
        width,
        opacity: enter,
        translate: `0px ${(1 - enter) * 18}px`,
        ...style,
      }}
    >
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 14,
          }}
        >
          {label}
        </div>
      ) : null}

      <div style={{ position: "relative", height }}>
        {unified ? (
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 8,
              background: `linear-gradient(90deg, ${from}, ${drift(
                Math.max(0, 1 - amount),
              )} ${(1 - amount) * 100}%, ${to})`,
              boxShadow: `0 0 34px ${from}33`,
            }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              gap: seams ? 6 : 0,
              height: "100%",
            }}
          >
            {Array.from({ length: chunks }, (_, i) => {
              const color = drift(tintAt(i));
              const lit = solo === null || solo === i;
              const chunkIn =
                stagger === 0
                  ? 1
                  : interpolate(
                      frame,
                      [delay + i * stagger, delay + i * stagger + 8],
                      [0, 1],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    );
              return (
                <div
                  key={`c-${i}`}
                  style={{
                    flex: 1,
                    position: "relative",
                    borderRadius: seams ? 6 : 0,
                    background: lit
                      ? `linear-gradient(180deg, ${color}CC, ${color}66)`
                      : `${color}12`,
                    border: seams
                      ? `1px solid ${lit ? color : `${color}22`}`
                      : "none",
                    boxShadow:
                      lit && solo !== null ? `0 0 40px ${color}77` : "none",
                    opacity: chunkIn * (lit ? 1 : 0.35),
                  }}
                >
                  {checks.includes(i) ? (
                    <div
                      style={{
                        position: "absolute",
                        bottom: "100%",
                        left: "50%",
                        translate: "-50% -14px",
                      }}
                    >
                      <Icon name="check" size={34} color={C.neon} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {playhead === null ? null : (
          <div
            style={{
              position: "absolute",
              top: -12,
              bottom: -12,
              left: `${Math.max(0, Math.min(1, playhead)) * 100}%`,
              width: 3,
              marginLeft: -1.5,
              background: C.white,
              boxShadow: `0 0 16px ${C.white}`,
            }}
          />
        )}
      </div>
    </div>
  );
};
