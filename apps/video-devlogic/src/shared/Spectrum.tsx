import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type Band = {
  /** Label under the band group, e.g. "SUB", "MID", "AIR". */
  label?: string;
  /** 0…1 energy. */
  level: number;
};

/**
 * Energy against frequency — the x axis is Hz, not time.
 *
 * Every other visual in the registry that involves audio plots amplitude over
 * time, which cannot express the two claims this film keeps making: that one
 * encoder puts a hard shelf at 16 kHz and simply has nothing above it, and
 * that a bad separation leaves a ghost of the snare inside the vocal. Both are
 * statements about where energy sits in the spectrum at a single instant.
 *
 * `cutoff` (0…1 across the axis) draws the shelf and greys out everything past
 * it — the missing air is drawn as absence, not as a red warning, because
 * nothing is broken there; the content was never encoded.
 *
 * There is no measurement behind the band levels. They are drawn from the
 * narration's own description, so every instance passes `note` and says so.
 */
export const Spectrum: React.FC<{
  /** 0…1 energy per bin, low frequency first. */
  bins: number[];
  accent?: string;
  /** 0…1 position of a hard frequency shelf. Everything above is drawn as
   * missing rather than as a failure. */
  cutoff?: number;
  cutoffLabel?: string;
  /** Frequency axis labels, spread evenly. */
  axis?: string[];
  /** A highlighted region of the axis, 0…1 — e.g. "this is where the snare
   * bleeds through". */
  ghost?: { from: number; to: number; label: string; at?: number };
  label?: string;
  tag?: string;
  note?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  bins,
  accent = C.neon,
  cutoff,
  cutoffLabel,
  axis,
  ghost,
  label,
  tag,
  note,
  width = 820,
  height = 260,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ width, ...style }}>
      {label || tag ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 12,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 26,
              letterSpacing: 2,
              color: C.white,
            }}
          >
            {label}
          </span>
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 1.5,
              textTransform: "uppercase",
              color: accent,
            }}
          >
            {tag}
          </span>
        </div>
      ) : null}

      <div
        style={{
          position: "relative",
          height,
          borderRadius: 10,
          background: `${C.panel}55`,
          padding: "14px 16px",
          display: "flex",
          alignItems: "flex-end",
          gap: 3,
        }}
      >
        {bins.map((v, i) => {
          const pos = i / (bins.length - 1);
          const dead = cutoff !== undefined && pos > cutoff;
          const d = delay + i * 0.7;
          const g = interpolate(frame, [d, d + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          // Past the shelf the bar does not fall to zero over time — it was
          // never there. It draws as a dashed floor stub instead.
          const shown = dead ? 0.02 : v;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: `${shown * 100 * g}%`,
                minHeight: dead ? 3 : 0,
                borderRadius: 3,
                background: dead
                  ? `${C.gray}33`
                  : `linear-gradient(180deg, ${accent}, ${accent}44)`,
                boxShadow: dead ? undefined : `0 0 12px ${accent}33`,
              }}
            />
          );
        })}

        {cutoff !== undefined ? (
          <div
            style={{
              position: "absolute",
              top: 8,
              bottom: 8,
              left: `${16 + cutoff * (width - 32)}px`,
              width: 2,
              background: C.danger,
              boxShadow: glow(C.danger, 0.9),
              opacity: interpolate(frame, [delay + 20, delay + 30], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {cutoffLabel ? (
              <div
                style={{
                  position: "absolute",
                  top: -4,
                  left: 12,
                  whiteSpace: "nowrap",
                  fontFamily: F.mono,
                  fontSize: 17,
                  letterSpacing: 1,
                  color: C.danger,
                }}
              >
                {cutoffLabel}
              </div>
            ) : null}
          </div>
        ) : null}

        {ghost ? (
          <div
            style={{
              position: "absolute",
              top: 10,
              bottom: 10,
              left: `${16 + ghost.from * (width - 32)}px`,
              width: `${(ghost.to - ghost.from) * (width - 32)}px`,
              borderRadius: 8,
              border: `2px dashed ${C.danger}`,
              background: `${C.danger}12`,
              opacity: interpolate(
                frame,
                [ghost.at ?? delay + 24, (ghost.at ?? delay + 24) + 12],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -30,
                left: 0,
                whiteSpace: "nowrap",
                fontFamily: F.mono,
                fontSize: 16,
                letterSpacing: 1,
                color: C.danger,
              }}
            >
              {ghost.label}
            </div>
          </div>
        ) : null}
      </div>

      {axis ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 8,
            fontFamily: F.mono,
            fontSize: 15,
            color: `${C.gray}aa`,
            opacity: interpolate(frame, [delay + 12, delay + 24], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {axis.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 15,
            letterSpacing: 1.5,
            color: `${C.gray}cc`,
            marginTop: 10,
            opacity: interpolate(frame, [delay + 28, delay + 40], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};

/** A plausible full-range spectrum: strong lows, present mids, tapering air. */
export const fullSpectrum = (n = 42, seed = 3) =>
  new Array(n).fill(0).map((_, i) => {
    const pos = i / (n - 1);
    const shape = 0.95 - pos * 0.55;
    const wobble =
      (Math.abs(Math.sin((i + 1) * 12.9898 + seed) * 43758.5453) % 1) * 0.22;
    return Math.max(0.06, shape + wobble - 0.11);
  });
