import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, drift } from "./theme";

export type RulerWindow = {
  /** Start of the sub-span, in seconds along the ruler. */
  from: number;
  /** End of the sub-span, in seconds. */
  to: number;
  color?: string;
  label?: string;
  /** Draw it greyed and struck through — a sample you are told not to trust. */
  struck?: boolean;
  /** Frame the window appears at. */
  delay?: number;
};

/** `mm:ss` for anything under an hour — the only format this video needs. */
const clock = (s: number) => {
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
};

/** Tick spacing that lands on round clock values at any span. */
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800];
const tickStep = (span: number) =>
  STEPS.find((s) => span / s <= 12) ?? STEPS[STEPS.length - 1];

/**
 * Horizontal time axis: ticks, end labels, an optional playhead and
 * `windows[]` for marking sub-spans.
 *
 * Its reason to exist is one geometric fact the "falls apart" film is built
 * on: drawn to scale, ten seconds on a forty-five-minute axis is about four
 * pixels — thinner than the stroke of the line it sits on. Nothing else in
 * the registry can state that, because a bar chart would round it away.
 *
 * `rescaleAt` / `rescaleTo` perform the scale change as a **discrete
 * re-label** — the span swaps on one frame with a two-frame blink, never a
 * tween. CLAUDE.md rule 5 forbids the slow zoom this would otherwise be, and
 * the hard cut reads better anyway: the ruler did not travel, it was always
 * this long and you were looking at the wrong end of it.
 */
export const TimeRuler: React.FC<{
  /** Span the ruler represents, in seconds. */
  seconds: number;
  /** Frame of the hard re-label. Omit for a static ruler. */
  rescaleAt?: number;
  /** Span after the re-label, in seconds. */
  rescaleTo?: number;
  windows?: RulerWindow[];
  /** Playhead position in seconds along the current span, or null to hide. */
  playhead?: number | null;
  width?: number;
  /** Height of the track the windows and children are drawn into. */
  height?: number;
  accent?: string;
  delay?: number;
  /** Hide the tick row — for the moments where only the span matters. */
  ticks?: boolean;
  /** Drawn inside the track, stretched to its full width (waveform, curve). */
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  seconds,
  rescaleAt,
  rescaleTo,
  windows = [],
  playhead = null,
  width = 1480,
  height = 200,
  accent = C.neon,
  delay = 0,
  ticks = true,
  children,
  style,
}) => {
  const frame = useCurrentFrame();

  // Discrete, not interpolated. See the note above.
  const rescaled = rescaleAt !== undefined && frame >= rescaleAt;
  const span = rescaled ? (rescaleTo ?? seconds) : seconds;
  const step = tickStep(span);
  const marks = Math.floor(span / step);

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        opacity: enter,
        translate: `0px ${(1 - enter) * 16}px`,
        ...style,
      }}
    >
      {/* the track */}
      <div
        style={{
          position: "relative",
          height,
          borderLeft: `2px solid ${accent}`,
          borderRight: `2px solid ${accent}`,
          background: `linear-gradient(180deg, ${C.panel}33, transparent)`,
        }}
      >
        {children ? (
          <div style={{ position: "absolute", inset: 0 }}>{children}</div>
        ) : null}

        {windows.map((w, i) => {
          const wIn = interpolate(
            frame,
            [w.delay ?? delay, (w.delay ?? delay) + 8],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            },
          );
          const color = w.struck ? C.gray : (w.color ?? accent);
          return (
            <div
              key={`w-${i}`}
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${(w.from / span) * 100}%`,
                // No minimum width. A four-pixel window is the argument.
                width: `${((w.to - w.from) / span) * 100}%`,
                background: `${color}${w.struck ? "18" : "33"}`,
                borderLeft: `2px solid ${color}`,
                borderRight: `2px solid ${color}`,
                opacity: wIn,
              }}
            >
              {w.struck ? (
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: -6,
                    right: -6,
                    height: 2,
                    background: C.gray,
                  }}
                />
              ) : null}
              {w.label ? (
                <div
                  style={{
                    position: "absolute",
                    bottom: "100%",
                    left: "50%",
                    translate: "-50% -12px",
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 1,
                    color,
                    whiteSpace: "nowrap",
                  }}
                >
                  {w.label}
                </div>
              ) : null}
            </div>
          );
        })}

        {playhead === null ? null : (
          <div
            style={{
              position: "absolute",
              top: -10,
              bottom: -10,
              left: `${Math.max(0, Math.min(1, playhead / span)) * 100}%`,
              width: 3,
              marginLeft: -1.5,
              background: C.white,
              boxShadow: `0 0 16px ${C.white}, 0 0 34px ${accent}`,
            }}
          />
        )}
      </div>

      {/* the axis */}
      <div
        style={{
          position: "relative",
          height: ticks ? 26 : 8,
          borderTop: `2px solid ${accent}`,
        }}
      >
        {ticks
          ? Array.from({ length: marks + 1 }, (_, i) => (
              <div
                key={`t-${i}`}
                style={{
                  position: "absolute",
                  top: 0,
                  left: `${((i * step) / span) * 100}%`,
                  width: 1,
                  height: i % 5 === 0 ? 18 : 10,
                  background: `${accent}${i % 5 === 0 ? "AA" : "55"}`,
                }}
              />
            ))
          : null}
      </div>

      {/* end labels — numbers the voice never says, so they carry weight */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 12,
          fontFamily: F.mono,
          fontSize: 30,
          letterSpacing: 2,
          color: C.gray,
          // Two-frame blink on the re-label so the eye is told to re-read it.
          opacity:
            rescaleAt === undefined
              ? 1
              : interpolate(
                  frame,
                  [rescaleAt - 1, rescaleAt, rescaleAt + 2],
                  [1, 0.2, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                ),
        }}
      >
        <span>{clock(0)}</span>
        <span style={{ color: rescaled ? drift(1) : C.white }}>
          {clock(span)}
        </span>
      </div>
    </div>
  );
};
