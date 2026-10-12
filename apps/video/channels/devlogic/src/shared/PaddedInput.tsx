import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type PadLane = {
  label: string;
  sub?: string;
  accent?: string;
  /** Seconds of real input in this lane. */
  clip: number;
  /** Fills the rest of the window with padding the model still has to process. */
  padded?: boolean;
  /** Printed at the right — a latency, a step count. */
  result?: string;
  at?: number;
  padAt?: number;
  resultAt?: number;
};

const bars = (n: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const v = Math.sin(i * 1.7 + seed * 3.1) * 0.5 + Math.sin(i * 0.43 + seed) * 0.35;
    return 0.25 + Math.abs(v) * 0.7;
  });

/**
 * Real input against the fixed window a model makes of it: one lane per run,
 * the audio (or tokens, or frames) that was actually there drawn solid, and
 * the padding the model processes anyway drawn hatched to the end of the
 * window.
 *
 * `TimeRuler` marks spans on one axis, but every span on it is the same kind
 * of thing. The claim this shape carries is a difference in *work*: two
 * models fed the same five seconds, one reading five and one reading thirty.
 * That needs lanes side by side on a shared scale, padding as its own visibly
 * empty material, and the cost each run pays (`result`) at the end of its lane
 * — so "it grows with the clip" and "it is flat" are both read off the lane
 * lengths before anyone reads the numbers.
 */
export const PaddedInput: React.FC<{
  lanes: PadLane[];
  /** Fixed window length, in the same unit as `clip`. */
  window: number;
  ticks?: number[];
  unit?: string;
  padLabel?: string;
  resultLabel?: string;
  width?: number;
  labelWidth?: number;
  resultWidth?: number;
  laneHeight?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  window,
  ticks,
  unit = "s",
  padLabel = "padding",
  resultLabel,
  width = 1000,
  labelWidth = 300,
  resultWidth = 250,
  laneHeight = 76,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const axisP = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const tickList = ticks ?? [0, window / 2, window];
  const x = (v: number) => (v / window) * width;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, ...style }}>
      {/* Axis */}
      <div style={{ display: "flex", alignItems: "flex-end", opacity: axisP }}>
        <div style={{ width: labelWidth }} />
        <div style={{ position: "relative", width, height: 40 }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 1.5,
              background: `${C.gray}66`,
              transformOrigin: "left center",
              scale: `${axisP} 1`,
            }}
          />
          {tickList.map((t) => (
            <div
              key={t}
              style={{
                position: "absolute",
                left: x(t),
                bottom: 0,
                translate: "-50% 0px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>
                {t} {unit}
              </div>
              <div style={{ width: 1.5, height: 10, background: `${C.gray}88` }} />
            </div>
          ))}
        </div>
        <div
          style={{
            width: resultWidth,
            paddingLeft: 30,
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 2,
            color: C.gray,
            textTransform: "uppercase",
          }}
        >
          {resultLabel}
        </div>
      </div>

      {lanes.map((l, i) => {
        const tint = l.accent ?? accent;
        const at = l.at ?? delay + 10 + i * stagger;
        const laneP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const clipP = interpolate(frame, [at + 4, at + 22], [0, 1], { ...clamp, easing: EASE });
        const padAt = l.padAt ?? at + 24;
        const padP = l.padded
          ? interpolate(frame, [padAt, padAt + 24], [0, 1], { ...clamp, easing: EASE })
          : 0;
        const rAt = l.resultAt ?? at + 26;
        const resP = interpolate(frame, [rAt, rAt + 12], [0, 1], { ...clamp, easing: EASE });
        const clipW = x(l.clip);
        const n = Math.max(4, Math.round(clipW / 14));

        return (
          <div
            key={`${l.label}-${i}`}
            style={{
              display: "flex",
              alignItems: "center",
              height: laneHeight,
              opacity: laneP,
              translate: `0px ${(1 - laneP) * 14}px`,
            }}
          >
            <div style={{ width: labelWidth, paddingRight: 28, boxSizing: "border-box" }}>
              <div style={{ fontFamily: F.bold, fontSize: 30, color: tint, textAlign: "right" }}>
                {l.label}
              </div>
              {l.sub ? (
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 19,
                    color: C.gray,
                    textAlign: "right",
                    marginTop: 4,
                  }}
                >
                  {l.sub}
                </div>
              ) : null}
            </div>

            <div
              style={{
                position: "relative",
                width,
                height: laneHeight - 18,
                borderRadius: 10,
                background: `${C.bgDeep}aa`,
                border: `1px solid ${C.gray}22`,
                overflow: "hidden",
              }}
            >
              {/* Real input */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: clipW,
                  transformOrigin: "left center",
                  scale: `${clipP} 1`,
                  background: `linear-gradient(90deg, ${tint}55, ${tint}30)`,
                  borderRight: `2px solid ${tint}`,
                  boxShadow: clipP > 0.9 ? glow(tint, 0.35) : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-evenly",
                  padding: "0 6px",
                  boxSizing: "border-box",
                }}
              >
                {bars(n, i + l.clip).map((h, k) => (
                  <div
                    key={k}
                    style={{
                      width: 4,
                      height: `${h * 70}%`,
                      borderRadius: 2,
                      background: tint,
                      opacity: 0.85,
                    }}
                  />
                ))}
              </div>

              {/* Padding, processed anyway */}
              {l.padded && l.clip < window ? (
                <div
                  style={{
                    position: "absolute",
                    left: clipW,
                    top: 0,
                    bottom: 0,
                    width: x(window) - clipW,
                    transformOrigin: "left center",
                    scale: `${padP} 1`,
                    background: `repeating-linear-gradient(135deg, ${tint}2a 0px, ${tint}2a 8px, transparent 8px, transparent 18px)`,
                    borderRight: `2px solid ${tint}aa`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: 20,
                      letterSpacing: 3,
                      color: tint,
                      textTransform: "uppercase",
                      opacity: padP,
                      padding: "4px 12px",
                      borderRadius: 6,
                      background: `${C.bg}cc`,
                    }}
                  >
                    {padLabel}
                  </div>
                </div>
              ) : null}
            </div>

            <div
              style={{
                width: resultWidth,
                paddingLeft: 30,
                boxSizing: "border-box",
                fontFamily: F.display,
                fontSize: 44,
                color: C.white,
                textShadow: textGlow(tint, 0.6),
                opacity: resP,
                translate: `${(1 - resP) * -14}px 0px`,
                whiteSpace: "nowrap",
              }}
            >
              {l.result}
            </div>
          </div>
        );
      })}
    </div>
  );
};
