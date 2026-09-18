import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type MemSegment = {
  label: string;
  /** Size in gigabytes. Drives the geometry. */
  gb: number;
  accent?: string;
  /**
   * Overrides the `NN GB` legend. Use it for a segment whose size is genuinely
   * not a fixed number — a KV cache has no size until you know the context
   * length and the concurrency — so the track can show it stacking without the
   * legend inventing a figure to go with it. Pair with `schematic`.
   */
  display?: string;
};

/**
 * A GPU's memory budget as one horizontal track: what is on the card, and
 * what you are trying to put on it.
 *
 * `BarCompare` cannot tell this story — it draws one independent value per row,
 * so "weights, and then the KV cache on top of the weights, against a ceiling
 * that does not move" comes out as three unrelated bars. Here the segments
 * stack in a single track, the card's capacity is a hard line, and anything
 * past that line is drawn in `C.danger`: the failure is a geometric fact on
 * screen rather than a caption claiming it.
 *
 * A segment that straddles the ceiling is split at it, so the exact gigabyte
 * where the deployment stops fitting is visible.
 */
export const MemoryStack: React.FC<{
  segments: MemSegment[];
  /** The card's VRAM, in GB — where the ceiling line is drawn. */
  capacity: number;
  /** Name of the card, shown at the ceiling. */
  capacityLabel?: string;
  /** Full-width value of the track. Defaults to whichever is larger. */
  scaleMax?: number;
  width?: number;
  height?: number;
  delay?: number;
  /** Frames between one segment finishing and the next starting to grow. */
  stagger?: number;
  growth?: number;
  /**
   * Printed under the scale when any part of the geometry is illustrative
   * rather than measured. The moment a segment carries a `display` override,
   * the track is drawing a shape and not a quantity, and the frame has to say
   * so — the same rule the drift curve follows in `tts-drift`.
   */
  schematic?: string;
  style?: React.CSSProperties;
}> = ({
  segments,
  capacity,
  capacityLabel,
  scaleMax,
  width = 1280,
  height = 82,
  delay = 0,
  stagger = 22,
  growth = 24,
  schematic,
  style,
}) => {
  const frame = useCurrentFrame();
  // The ceiling's name hangs above the track, at the ceiling's own x. With a
  // small capacity that x is at the far left — right where the first legend
  // entry is — so the label needs a band of its own rather than borrowing the
  // gap between the legend and the track.
  const band = capacityLabel ? 40 : 0;
  const total = segments.reduce((sum, s) => sum + s.gb, 0);
  const span = scaleMax ?? Math.max(capacity, total) * 1.08;
  const px = (gb: number) => (gb / span) * width;

  const trackIn = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  let cursor = 0;

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        gap: 14,
        opacity: trackIn,
        ...style,
      }}
    >
      {/* legend */}
      <div style={{ display: "flex", gap: 30, flexWrap: "wrap" }}>
        {segments.map((s, i) => {
          const accent = s.accent ?? C.neon;
          const d = delay + 10 + i * stagger;
          return (
            <div
              key={s.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                opacity: interpolate(frame, [d, d + 12], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }),
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: accent,
                  boxShadow: `0 0 12px ${accent}aa`,
                }}
              />
              <span
                style={{
                  fontFamily: F.regular,
                  fontSize: 25,
                  color: C.white,
                  letterSpacing: 1,
                }}
              >
                {s.label}
              </span>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 25,
                  color: accent,
                }}
              >
                {s.display ?? `${s.gb} GB`}
              </span>
            </div>
          );
        })}
      </div>

      <div style={{ position: "relative", width, height, marginTop: band }}>
        {/* track */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 14,
            background: `${C.panel}77`,
            border: `1px solid ${C.teal}33`,
            overflow: "hidden",
          }}
        >
          {segments.map((s, i) => {
            const accent = s.accent ?? C.neon;
            const from = cursor;
            cursor += s.gb;
            const d = delay + 10 + i * stagger;
            const p = interpolate(frame, [d, d + growth], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            const grown = from + s.gb * p;

            // Split at the ceiling so the overflow reads as overflow rather
            // than as a differently-coloured bar.
            const fitEnd = Math.min(grown, capacity);
            const pieces: {
              key: string;
              x: number;
              w: number;
              color: string;
              over: boolean;
            }[] = [];

            if (fitEnd > from) {
              pieces.push({
                key: `${s.label}-fit`,
                x: px(from),
                w: px(fitEnd - from),
                color: accent,
                over: false,
              });
            }
            if (grown > capacity) {
              const overFrom = Math.max(from, capacity);
              pieces.push({
                key: `${s.label}-over`,
                x: px(overFrom),
                w: px(grown - overFrom),
                color: C.danger,
                over: true,
              });
            }

            return pieces.map((piece) => (
              <div
                key={piece.key}
                style={{
                  position: "absolute",
                  left: piece.x,
                  top: 0,
                  width: piece.w,
                  height: "100%",
                  background: piece.over
                    ? `repeating-linear-gradient(135deg, ${C.danger}cc 0 10px, ${C.danger}66 10px 20px)`
                    : `linear-gradient(90deg, ${piece.color}55, ${piece.color})`,
                  boxShadow: `0 0 30px ${piece.color}55`,
                  borderRight:
                    piece.w > 2 ? `1px solid ${C.bgDeep}88` : undefined,
                }}
              />
            ));
          })}
        </div>

        {/* capacity ceiling */}
        <div
          style={{
            position: "absolute",
            left: px(capacity),
            top: -16,
            bottom: -16,
            width: 3,
            background: C.white,
            boxShadow: `0 0 14px ${C.white}aa`,
            opacity: interpolate(frame, [delay + 4, delay + 18], [0, 0.9], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        />
        {capacityLabel ? (
          <div
            style={{
              position: "absolute",
              left: px(capacity) + 14,
              top: -band + 2,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 2,
              color: C.white,
              whiteSpace: "nowrap",
              opacity: interpolate(frame, [delay + 6, delay + 20], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            {capacityLabel}
          </div>
        ) : null}
      </div>

      {/* scale */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: F.mono,
          fontSize: 19,
          color: C.gray,
          opacity: 0.7,
        }}
      >
        <span>0 GB</span>
        {schematic ? (
          <span style={{ letterSpacing: 2 }}>{schematic}</span>
        ) : null}
        <span>{Math.round(span)} GB</span>
      </div>
    </div>
  );
};
