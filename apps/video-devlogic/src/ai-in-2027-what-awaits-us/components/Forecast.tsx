import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

export type ForecastBar = { label: string; mass: number };

/**
 * A forecast whose most likely year is not its median year.
 *
 * The authors' own note says both things at once — 2027 was the single most
 * likely year, and the medians are somewhat longer — and a sentence makes that
 * sound like a contradiction or a retraction. It is neither: it is an ordinary
 * right-skewed distribution, where the tallest bar and the halfway point are
 * not the same bar. Once the shape is on screen the note stops needing a
 * defence.
 *
 * There are no numbers on the vertical axis and the panel says so. The film
 * has the mode and the direction of the median from the note, and nothing
 * else; drawing a curve with values would fabricate a distribution nobody
 * published.
 */
export const Forecast: React.FC<{
  bars: ForecastBar[];
  /** Index of the tallest bar. */
  modeIndex: number;
  /** Where the halfway point falls — fractional, in bar widths. */
  medianAt: number;
  delay?: number;
  medianAtFrame?: number;
  width?: number;
  height?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  bars,
  modeIndex,
  medianAt,
  delay = 0,
  medianAtFrame,
  width = 1080,
  height = 300,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();
  const peak = Math.max(...bars.map((b) => b.mass));

  return (
    <div style={{ width, ...style }}>
      <div
        style={{
          position: "relative",
          height,
          display: "flex",
          alignItems: "flex-end",
          gap: 14,
        }}
      >
        {bars.map((b, i) => {
          const d = delay + i * 5;
          const p = interpolate(frame, [d, d + 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const isMode = i === modeIndex;
          return (
            <div
              key={b.label}
              style={{
                flex: 1,
                height: (b.mass / peak) * height * p,
                borderRadius: "6px 6px 0 0",
                background: isMode
                  ? `linear-gradient(180deg, ${accent}77, ${accent}18)`
                  : "rgba(160,170,178,0.14)",
                borderTop: `3px solid ${isMode ? accent : `${C.gray}88`}`,
              }}
            />
          );
        })}

        {medianAtFrame === undefined ? null : (
          <div
            style={{
              position: "absolute",
              top: -34,
              bottom: -6,
              left: `${((medianAt + 0.5) / bars.length) * 100}%`,
              width: 2,
              background: C.white,
              boxShadow: `0 0 14px ${C.white}aa`,
              opacity: interpolate(
                frame,
                [medianAtFrame, medianAtFrame + 10],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: "100%",
                left: "50%",
                translate: "-50% -6px",
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              MEDIAN
            </div>
          </div>
        )}

        <div
          style={{
            position: "absolute",
            top: -34,
            left: `${((modeIndex + 0.5) / bars.length) * 100}%`,
            translate: "-50% 0",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: accent,
            whiteSpace: "nowrap",
            opacity: interpolate(frame, [delay + 14, delay + 26], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          MOST LIKELY
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 14,
          borderTop: `2px solid ${C.gray}44`,
          paddingTop: 12,
        }}
      >
        {bars.map((b, i) => (
          <div
            key={b.label}
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 26,
              letterSpacing: 2,
              color: i === modeIndex ? accent : C.gray,
            }}
          >
            {b.label}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 16,
          fontFamily: F.mono,
          fontSize: 19,
          letterSpacing: 2,
          color: `${C.gray}99`,
        }}
      >
        schematic — shape, not measurement
      </div>
    </div>
  );
};
