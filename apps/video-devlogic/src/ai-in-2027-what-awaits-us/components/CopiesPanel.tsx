import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { CountUp } from "../../shared/Stat";
import { C, EASE, F, textGlow } from "../../shared/theme";

/**
 * "Thirty times faster than a person", drawn as work finished in the same
 * stretch of time rather than as a spinning dial.
 *
 * A clock face was the obvious picture and it is unusable: a hand turning
 * thirty times faster than a two-second sweep moves half a revolution per
 * frame, so at 30 fps it aliases into a jitter and reads as *broken*, not
 * fast. Blocks completed inside one shared interval have no such ceiling —
 * fifty of them still read as fifty.
 */
export const SpeedRows: React.FC<{
  /** How many blocks the model finishes while the person finishes one. */
  factor: number;
  from: number;
  to: number;
  width?: number;
  accent?: string;
}> = ({ factor, from, to, width = 560, accent = C.qwen }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Rows have to come out even, or the last one reads as a shortfall.
  const cols = factor <= 12 ? factor : Math.ceil(factor / 2);
  const rows = Math.ceil(factor / cols);

  return (
    <div style={{ width }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          color: C.gray,
          marginBottom: 10,
        }}
      >
        A PERSON · ONE INTERVAL
      </div>
      <div
        style={{
          height: 44,
          borderRadius: 6,
          border: `1px solid ${C.gray}55`,
          background: `linear-gradient(90deg, ${C.gray}22, transparent)`,
          width: `${p * 100}%`,
        }}
      />

      <div style={{ height: 30 }} />

      <div
        style={{
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          color: accent,
          marginBottom: 10,
        }}
      >
        ONE COPY · THE SAME INTERVAL
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 4,
        }}
      >
        {Array.from({ length: factor }).map((_, i) => {
          const done = p * factor > i;
          return (
            <div
              key={i}
              style={{
                height: rows > 1 ? 20 : 44,
                borderRadius: 3,
                background: done ? `${accent}88` : `${accent}12`,
                border: `1px solid ${accent}${done ? "" : "33"}`,
                boxShadow: done ? `0 0 8px ${accent}55` : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

/**
 * The population of a model release: how many copies are running, and how much
 * each one gets through.
 *
 * Act 4 and act 6 use it with different numbers and an identical layout, which
 * is the point — the second appearance has to read as the same measurement
 * taken again, so that only the numbers are new.
 */
export const CopiesPanel: React.FC<{
  copies: number;
  /** "thinking about N times faster than a person" */
  factor: number;
  gridAt: number;
  countAt: number;
  speedAt: number;
  accent?: string;
}> = ({ copies, factor, gridAt, countAt, speedAt, accent = C.qwen }) => {
  const frame = useCurrentFrame();
  const countIn = interpolate(frame, [countAt, countAt + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 90,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ opacity: countIn }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 96,
              lineHeight: 1,
              color: accent,
              textShadow: textGlow(accent, 1.1),
            }}
          >
            <CountUp to={copies} delay={countAt} duration={26} group />
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 4,
              color: C.gray,
              marginTop: 8,
            }}
          >
            COPIES · IN PARALLEL
          </div>
        </div>

        <ExpertGrid
          cols={30}
          rows={9}
          mode="dense"
          accent={accent}
          cell={16}
          gap={5}
          delay={gridAt}
          stagger={0.35}
        />
      </div>

      <SpeedRows factor={factor} from={speedAt} to={speedAt + 40} accent={accent} />
    </div>
  );
};
