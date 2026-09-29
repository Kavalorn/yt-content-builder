import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type CacheSegment = {
  /** Short name of the block — "system", "tool call", "summary". */
  label: string;
  /** Relative width inside the strip. Defaults to 1. */
  size?: number;
  /** Puts a restore point on this block's left edge. */
  anchor?: boolean;
};

/**
 * A prompt drawn as the ordered blocks it is made of, and what an edit in the
 * middle of it costs: everything after the edit stops being reusable.
 *
 * `TokenStream` is the neighbour that already says something about the past —
 * but its unit is one token and its claim is about the arithmetic of a single
 * generation step. The claim here is structural and lives a level up: a prompt
 * is a *sequence of named regions*, an agent rewrites one region in place, and
 * the damage is the span from that region to the end. Drawn per token that
 * span is invisible; drawn as blocks it is the whole picture, and the fix
 * (`restore="anchor"`) is the same picture with the band starting later rather
 * than a second diagram the viewer has to learn.
 *
 * `ParagraphStack` has the same strip shape but its blocks are prose and its
 * markers are edit points in a text, with no notion of anything being
 * invalidated downstream — a cut there costs nothing.
 */
export const PrefixCache: React.FC<{
  segments: CacheSegment[];
  /** Index of the block that gets rewritten. Omit for a clean strip. */
  editAt?: number;
  /** Frame the edit lands. */
  editFrame?: number;
  editLabel?: string;
  /**
   * Where recomputation has to restart once the edit lands: `"zero"` is the
   * whole prompt again, `"anchor"` is the nearest restore point at or before
   * the edited block.
   */
  restore?: "zero" | "anchor";
  /** Frame the recompute band appears. Defaults to 10 frames after the edit. */
  restoreAt?: number;
  /** Caption under the recompute band — what that span costs. */
  costLabel?: string;
  /** Caption over the strip. */
  label?: string;
  /** Printed once above the first restore point. */
  anchorLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  editColor?: string;
  lossColor?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  segments,
  editAt,
  editFrame = 0,
  editLabel = "rewritten in place",
  restore = "zero",
  restoreAt,
  costLabel,
  label,
  anchorLabel = "restore point",
  width = 1520,
  height = 300,
  accent = C.neon,
  editColor = C.qwen,
  lossColor = C.danger,
  delay = 0,
  stagger = 4,
  style,
}) => {
  const frame = useCurrentFrame();

  const total = segments.reduce((s, seg) => s + (seg.size ?? 1), 0);
  const gap = 8;
  const usable = width - gap * (segments.length - 1);

  const lefts: number[] = [];
  const widths: number[] = [];
  let cursor = 0;
  for (const seg of segments) {
    const w = (usable * (seg.size ?? 1)) / total;
    lefts.push(cursor);
    widths.push(w);
    cursor += w + gap;
  }

  const anchors = segments
    .map((s, i) => (s.anchor ? i : -1))
    .filter((i) => i >= 0);

  const from =
    editAt === undefined || restore === "zero"
      ? 0
      : Math.max(0, ...anchors.filter((i) => i <= editAt));

  const bandAt = restoreAt ?? editFrame + 10;
  const stripTop = 88;
  const stripH = 104;

  const band = interpolate(frame, [bandAt, bandAt + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const bandLeft = lefts[from] - 12;
  const bandWidth = width - bandLeft + 12;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {label ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 2,
            color: C.gray,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {label}
        </div>
      ) : null}

      {/* restore points sit on block edges, above the strip */}
      {anchors.map((i, n) => {
        const e = interpolate(
          frame,
          [delay + i * stagger + 6, delay + i * stagger + 20],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
        );
        return (
          <div
            key={`anchor-${segments[i].label}`}
            style={{
              position: "absolute",
              left: lefts[i] - 5,
              top: stripTop - 26,
              opacity: e,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                rotate: "45deg",
                background: accent,
                boxShadow: glow(accent, 0.7),
              }}
            />
            {n === 0 && anchorLabel ? (
              <div
                style={{
                  position: "absolute",
                  left: 18,
                  top: -6,
                  whiteSpace: "nowrap",
                  fontFamily: F.mono,
                  fontSize: 17,
                  letterSpacing: 1,
                  color: accent,
                }}
              >
                {anchorLabel}
              </div>
            ) : null}
          </div>
        );
      })}

      {/* the prompt itself */}
      {segments.map((seg, i) => {
        const e = interpolate(
          frame,
          [delay + i * stagger, delay + i * stagger + 13],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
        );
        const edited = editAt === i && frame >= editFrame;
        const lost = i >= from && frame >= bandAt;
        const color = edited ? editColor : lost ? lossColor : accent;

        return (
          <div
            key={`${seg.label}-${i}`}
            style={{
              position: "absolute",
              left: lefts[i],
              top: stripTop,
              width: widths[i],
              height: stripH,
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 8px",
              overflow: "hidden",
              border: `1px solid ${color}${lost ? "88" : "55"}`,
              background: lost
                ? `repeating-linear-gradient(135deg, ${color}26 0px, ${color}26 7px, transparent 7px, transparent 15px)`
                : `${color}1A`,
              boxShadow: edited ? glow(color, 0.9) : "none",
              opacity: e,
              translate: `0px ${(1 - e) * 14}px`,
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 1,
                textAlign: "center",
                lineHeight: 1.25,
                whiteSpace: "nowrap",
                color: lost && !edited ? `${C.white}99` : C.white,
              }}
            >
              {seg.label}
            </span>
          </div>
        );
      })}

      {/* the edit marker */}
      {editAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: lefts[editAt] + widths[editAt] / 2 - 170,
            top: stripTop + stripH + 12,
            width: 340,
            textAlign: "center",
            opacity: interpolate(frame, [editFrame, editFrame + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              margin: "0 auto 8px",
              rotate: "45deg",
              background: editColor,
              boxShadow: glow(editColor, 0.8),
            }}
          />
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 1,
              color: editColor,
              whiteSpace: "nowrap",
            }}
          >
            {editLabel}
          </div>
        </div>
      ) : null}

      {/* everything from the restore point onwards has to be built again */}
      <div
        style={{
          position: "absolute",
          left: bandLeft,
          top: stripTop - 16,
          width: bandWidth,
          height: stripH + 32,
          borderRadius: 16,
          border: `2px dashed ${lossColor}${band > 0.5 ? "AA" : "55"}`,
          background: `${lossColor}0D`,
          opacity: band,
        }}
      />
      {costLabel ? (
        <div
          style={{
            position: "absolute",
            left: bandLeft,
            top: stripTop + stripH + 78,
            width: bandWidth,
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 28,
            color: lossColor,
            opacity: interpolate(frame, [bandAt + 10, bandAt + 24], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {costLabel}
        </div>
      ) : null}
    </div>
  );
};
