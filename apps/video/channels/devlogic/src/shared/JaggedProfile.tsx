import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, mixHex } from "./theme";

export type ProfileColumn = {
  label: string;
  /** 0–1 height of the column. */
  value: number;
  /** Lit as a peak from `peakAt`. */
  peak?: boolean;
  icon?: IconName;
};

/**
 * Capability across domains as a skyline: one column per field, most of them
 * low, a few spiking — the "jagged frontier" shape.
 *
 * `BarCompare` ranks quantities with figures attached, and a score chart
 * implies a measured number per field. The jaggedness claim has no such
 * numbers; it is about *shape*, so the columns are unlabelled heights. `even`
 * draws the level an evenly-smart system would sit at, which is the line the
 * peaks break through, and `peakAt` lights the peaks while everything else
 * drains to grey — the moment the viewer is told which fields they are.
 */
export const JaggedProfile: React.FC<{
  columns: ProfileColumn[];
  width?: number;
  height?: number;
  /** Frame the columns start rising; they rise left to right. */
  growAt?: number;
  growOver?: number;
  /** 0–1 level of the dashed "evenly smart" reference line. */
  even?: number;
  evenLabel?: string;
  evenAt?: number;
  peakAt?: number;
  peakLabel?: string;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  columns,
  width = 1500,
  height = 480,
  growAt = 0,
  growOver = 30,
  even,
  evenLabel,
  evenAt = 0,
  peakAt,
  peakLabel,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const n = columns.length;
  const colGap = 18;
  const colW = (width - colGap * (n - 1)) / n;
  const peakE =
    peakAt === undefined ? 0 : interpolate(frame, [peakAt, peakAt + 16], [0, 1], { ...clamp, easing: EASE });
  const evenE = even === undefined ? 0 : interpolate(frame, [evenAt, evenAt + 18], [0, 1], { ...clamp, easing: EASE });
  const base = mixHex(C.teal, C.gray, 0.35);
  const dim = mixHex(C.panel, C.gray, 0.35);

  return (
    <div style={{ width, opacity: enter, ...style }}>
      <div style={{ position: "relative", height, borderBottom: `2px solid ${C.gray}55` }}>
        {columns.map((c, i) => {
          const at = growAt + (growOver * i) / Math.max(1, n - 1);
          const g = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE });
          const isPeak = c.peak === true;
          const color = isPeak ? mixHex(base, accent, peakE) : mixHex(base, dim, peakE);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                bottom: 0,
                left: i * (colW + colGap),
                width: colW,
                height: Math.max(0, c.value * height * g),
                borderRadius: "8px 8px 0 0",
                background: `linear-gradient(180deg, ${color}, ${color}33)`,
                border: `1.5px solid ${color}`,
                borderBottom: "none",
                boxShadow: isPeak && peakE > 0 ? glow(accent, peakE) : "none",
              }}
            />
          );
        })}

        {even !== undefined && evenE > 0 ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: even * height,
              width: `${evenE * 100}%`,
              borderTop: `2px dashed ${C.white}aa`,
            }}
          >
            {evenLabel ? (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: 10,
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.white,
                  opacity: 0.8,
                  whiteSpace: "nowrap",
                }}
              >
                {evenLabel}
              </div>
            ) : null}
          </div>
        ) : null}

        {peakLabel && peakE > 0
          ? columns.map((c, i) =>
              c.peak ? (
                <div
                  key={`p${i}`}
                  style={{
                    position: "absolute",
                    left: i * (colW + colGap),
                    width: colW,
                    bottom: c.value * height + 14,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 20,
                    letterSpacing: 2,
                    color: accent,
                    opacity: peakE,
                    textTransform: "uppercase",
                  }}
                >
                  {peakLabel}
                </div>
              ) : null,
            )
          : null}
      </div>

      <div style={{ position: "relative", height: 90, marginTop: 16 }}>
        {columns.map((c, i) => {
          const isPeak = c.peak === true;
          const color = isPeak ? mixHex(C.gray, accent, peakE) : C.gray;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * (colW + colGap),
                width: colW,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                opacity: isPeak ? 1 : 1 - 0.35 * peakE,
              }}
            >
              {c.icon ? <Icon name={c.icon} size={32} color={color} /> : null}
              <span
                style={{
                  fontFamily: F.regular,
                  fontSize: 22,
                  color: isPeak && peakE > 0.5 ? C.white : C.gray,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {c.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
