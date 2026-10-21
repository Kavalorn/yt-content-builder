import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, F, textGlow } from "../../shared/theme";

export type PassRow = {
  label: string;
  sub?: string;
  passes: number;
  color: string;
  at: number;
  display?: string;
};

/**
 * Sampling steps counted, not described: one tick per pass through the
 * generator, every row on the same scale, drawn at one constant speed — so
 * 128 steps physically takes ten times longer to draw than 12. Past about
 * 3 px a tick, the row turns into a solid hatched bar.
 */
export const PassStrip: React.FC<{
  rows: PassRow[];
  /** Passes that fill the whole track. */
  scale: number;
  width?: number;
  labelWidth?: number;
  valueWidth?: number;
  height?: number;
  /** Frames to draw a full-width track. */
  over?: number;
  style?: React.CSSProperties;
}> = ({ rows, scale, width = 1700, labelWidth = 260, valueWidth = 230, height = 54, over = 60, style }) => {
  const frame = useCurrentFrame();
  const track = width - labelWidth - valueWidth;
  const pitch = track / scale;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 26, ...style }}>
      {rows.map((r, i) => {
        const full = (r.passes / scale) * track;
        const dur = Math.max(6, (r.passes / scale) * over);
        const drawn = interpolate(frame, [r.at, r.at + dur], [0, full], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const shown = interpolate(frame, [r.at, r.at + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const done = interpolate(frame, [r.at + dur, r.at + dur + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const dense = pitch < 4;
        const count = Math.min(r.passes, Math.ceil(drawn / pitch));
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", opacity: shown }}>
            <div style={{ width: labelWidth }}>
              <div style={{ fontFamily: F.bold, fontSize: 36, color: r.color }}>{r.label}</div>
              {r.sub ? <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 2 }}>{r.sub}</div> : null}
            </div>
            <div style={{ width: track, height, position: "relative" }}>
              {dense ? (
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    height,
                    width: drawn,
                    borderRadius: 4,
                    background: `repeating-linear-gradient(90deg, ${r.color}dd 0px, ${r.color}dd ${Math.max(1, pitch * 0.6)}px, ${r.color}44 ${Math.max(1, pitch * 0.6)}px, ${r.color}44 ${Math.max(2, pitch)}px)`,
                  }}
                />
              ) : (
                new Array(count).fill(0).map((_, k) => (
                  <div
                    key={k}
                    style={{
                      position: "absolute",
                      left: k * pitch,
                      top: 0,
                      width: Math.max(2, pitch - Math.min(6, pitch * 0.3)),
                      height,
                      borderRadius: Math.min(6, pitch * 0.2),
                      background: r.color,
                      opacity: 0.9,
                    }}
                  />
                ))
              )}
            </div>
            <div
              style={{
                width: valueWidth,
                textAlign: "right",
                fontFamily: F.bold,
                fontSize: 44,
                color: r.color,
                opacity: done,
                textShadow: textGlow(r.color, 0.4),
                whiteSpace: "nowrap",
              }}
            >
              {r.display ?? `${r.passes} steps`}
            </div>
          </div>
        );
      })}
    </div>
  );
};
