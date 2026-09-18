import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, drift } from "./theme";

/** Relative paragraph widths that read as prose rather than as a bar chart. */
export const DEFAULT_PARAGRAPHS = [3, 5, 4, 6, 3, 5, 4, 4, 6, 3];

/**
 * Normalised 0…1 positions of the gaps between paragraphs — where a cut is
 * allowed to land. Exported so a scene can snap a bad cut onto the nearest
 * legal seam instead of hard-coding the arithmetic twice.
 */
export const gapsOf = (paragraphs: number[] = DEFAULT_PARAGRAPHS) => {
  const total = paragraphs.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let acc = 0;
  for (let i = 0; i < paragraphs.length - 1; i++) {
    acc += paragraphs[i];
    out.push(acc / total);
  }
  return out;
};

/** Nearest legal cut position to `at`. */
export const snapToGap = (at: number, paragraphs?: number[]) =>
  gapsOf(paragraphs).reduce((best, g) =>
    Math.abs(g - at) < Math.abs(best - at) ? g : best,
  );

export type Cut = {
  /** Position along the strip, 0…1. */
  at: number;
  /** `gap` lands between paragraphs (fine); `mid` lands inside one (not). */
  kind?: "gap" | "mid";
  delay?: number;
};

/**
 * A chapter drawn as a horizontal strip of paragraph blocks, each block ruled
 * with text lines so it reads as prose, with a playhead and `cuts[]` markers.
 *
 * It exists so the film can make one claim visually three times over: the same
 * chapter, cut badly, then cut correctly. A cut at a paragraph gap is `C.neon`;
 * a cut through a block is `C.danger` — the only place in that video where red
 * means what red normally means, because a seam mid-sentence is the one thing
 * here that is an actual failure rather than a slope.
 */
export const ParagraphStack: React.FC<{
  /** Relative widths of the paragraphs. */
  paragraphs?: number[];
  /** Text lines ruled inside each block. */
  lines?: number;
  /** Playhead position along the strip, 0…1, or null to hide. */
  playhead?: number | null;
  cuts?: Cut[];
  /**
   * Fraction of the strip that has drifted, measured from the right — the
   * blocks the playhead has already passed. 0 keeps the whole chapter at the
   * reference identity, which is what the TEXT track does.
   */
  amount?: number;
  label?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  paragraphs = DEFAULT_PARAGRAPHS,
  lines = 5,
  playhead = null,
  cuts = [],
  amount = 0,
  label,
  width = 1480,
  height = 260,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const total = paragraphs.reduce((a, b) => a + b, 0);

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const tintAt = (p: number) => {
    if (amount <= 0) return 0;
    return Math.max(0, Math.min(1, (p - (1 - amount)) / amount));
  };

  let acc = 0;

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

      <div style={{ position: "relative", height, display: "flex", gap: 10 }}>
        {paragraphs.map((w, i) => {
          const mid = (acc + w / 2) / total;
          acc += w;
          const color = drift(tintAt(mid));
          return (
            <div
              key={`p-${i}`}
              style={{
                flex: w,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 10,
                padding: "18px 14px",
                borderRadius: 8,
                background: `${color}0F`,
                border: `1px solid ${color}44`,
              }}
            >
              {Array.from({ length: lines }, (_, l) => (
                <div
                  key={`l-${l}`}
                  style={{
                    height: 8,
                    borderRadius: 4,
                    // Ragged last line, so the block reads as a paragraph.
                    width: l === lines - 1 ? "62%" : "100%",
                    background: color,
                    opacity: 0.85,
                  }}
                />
              ))}
            </div>
          );
        })}

        {cuts.map((cut, i) => {
          const bad = cut.kind === "mid";
          const color = bad ? C.danger : C.neon;
          const cutIn = interpolate(
            frame,
            [cut.delay ?? delay, (cut.delay ?? delay) + 8],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            },
          );
          return (
            <div
              key={`cut-${i}`}
              style={{
                position: "absolute",
                top: -18,
                bottom: -18,
                left: `${Math.max(0, Math.min(1, cut.at)) * 100}%`,
                width: 0,
                borderLeft: `3px dashed ${color}`,
                opacity: cutIn,
                filter: `drop-shadow(0 0 10px ${color}99)`,
              }}
            />
          );
        })}

        {playhead === null ? null : (
          <div
            style={{
              position: "absolute",
              top: -24,
              bottom: -24,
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
