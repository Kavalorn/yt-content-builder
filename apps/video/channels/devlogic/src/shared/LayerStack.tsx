import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type StackLayer = {
  label: string;
  sub?: string;
  /** Relative thickness. Defaults to 1. */
  thickness?: number;
  accent?: string;
  /** Draws the slab as routed tracks rather than solid material. */
  hatched?: boolean;
};

/**
 * A cross-section: slabs stacked in physical order, seen from the side, with
 * some of them lit and a bracket naming what lives there.
 *
 * `MemoryStack` looks similar and answers a different question — it is one
 * horizontal track dividing a *budget*, where the order of the segments is
 * arbitrary. Here the order is the whole claim: up is up, the bottom slab is
 * fabricated first, and saying "the weights are in the upper metal layers"
 * means nothing unless the viewer can see which end is upper. `StageRail`
 * numbers steps in time, which is the other thing this is not.
 *
 * Layers are given top-first, the way a die photo is annotated, and they build
 * bottom-first, the way the die is actually made.
 */
export const LayerStack: React.FC<{
  /** Top of the array is the top of the stack. */
  layers: StackLayer[];
  /** Indices that light up. */
  highlight?: number[];
  /** Frame the highlight lands on. */
  highlightAt?: number;
  /** Caption above the stack. */
  label?: string;
  /** Bracket label beside the highlighted layers. */
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  /** Width of the label column on the right. */
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  layers,
  highlight = [],
  highlightAt = 0,
  label,
  note,
  noteAt = 0,
  width = 1120,
  height = 430,
  labelWidth = 400,
  accent = C.neon,
  delay = 0,
  stagger = 4,
  style,
}) => {
  const frame = useCurrentFrame();

  const total = layers.reduce((sum, l) => sum + (l.thickness ?? 1), 0);
  const gap = 4;
  const bracketW = note ? 260 : 0;
  const slabW = width - labelWidth - bracketW - 40;

  const lit = frame >= highlightAt && highlight.length > 0;
  const on = (i: number) => !lit || highlight.includes(i);

  // Exact pixel bands rather than flex, so the bracket can be positioned
  // against the same numbers the slabs use.
  let cursor = 0;
  const bands = layers.map((l) => {
    const h = ((l.thickness ?? 1) / total) * height;
    const top = cursor;
    cursor += h;
    return { top, height: h - gap };
  });

  const marked = highlight.length
    ? {
        top: Math.min(...highlight.map((i) => bands[i].top)),
        bottom: Math.max(...highlight.map((i) => bands[i].top + bands[i].height)),
      }
    : null;

  return (
    <div style={{ width, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 16,
            marginLeft: bracketW,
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

      <div style={{ position: "relative", width, height }}>
        {note && marked ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: marked.top,
              height: marked.bottom - marked.top,
              width: bracketW - 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 14,
              opacity: interpolate(frame, [noteAt, noteAt + 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 30,
                lineHeight: 1.2,
                color: accent,
                textAlign: "right",
              }}
            >
              {note}
            </span>
            <span
              style={{
                width: 3,
                height: "100%",
                background: accent,
                borderRadius: 2,
                boxShadow: glow(accent, 0.6),
              }}
            />
          </div>
        ) : null}

        {layers.map((l, i) => {
          const tone = l.accent ?? accent;
          const live = on(i);
          // Bottom slab first: fabrication order, and it makes the stack read
          // as growing upward instead of raining down.
          const step = delay + (layers.length - 1 - i) * stagger;
          const enter = interpolate(frame, [step, step + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });

          return (
            <div
              key={l.label}
              style={{
                position: "absolute",
                top: bands[i].top,
                left: bracketW,
                width: width - bracketW,
                height: bands[i].height,
                display: "flex",
                alignItems: "center",
                gap: 24,
                opacity: enter * (live ? 1 : 0.4),
              }}
            >
              <div
                style={{
                  width: slabW,
                  height: "100%",
                  borderRadius: 5,
                  border: `1px solid ${tone}${live ? "aa" : "33"}`,
                  background: l.hatched
                    ? `repeating-linear-gradient(90deg, ${tone}${
                        live ? "3a" : "14"
                      } 0 9px, transparent 9px 22px)`
                    : `linear-gradient(180deg, ${tone}${live ? "2e" : "12"}, ${tone}${
                        live ? "14" : "08"
                      })`,
                  boxShadow: live && lit ? glow(tone, 0.7) : "none",
                  scale: `${interpolate(enter, [0, 1], [0.94, 1])} 1`,
                }}
              />
              <div style={{ width: labelWidth, minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 27,
                    lineHeight: 1.15,
                    color: live ? C.white : C.gray,
                  }}
                >
                  {l.label}
                </div>
                {l.sub ? (
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: 18,
                      color: live ? tone : C.gray,
                      marginTop: 3,
                    }}
                  >
                    {l.sub}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
