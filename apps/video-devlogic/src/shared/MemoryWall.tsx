import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "./theme";

/**
 * Compute on one side, memory on the other, and the distance between them.
 *
 * `FlowChain` draws a pipeline, where every stage is worth the same and the
 * arrows are plumbing. The von Neumann bottleneck is the opposite statement:
 * the arrow is the expensive part and the boxes are cheap, which is why the
 * two cost bars sit *under the bus* rather than under the dies. Nothing about
 * that reads if the crossing is a decorative connector.
 *
 * `fused` collapses the gap to nothing — the same two boxes, no bus, no
 * traffic. That is the whole processing-in-memory claim, and it lands because
 * it is the identical diagram with the expensive part deleted, not a new one
 * the viewer has to learn.
 */
export const MemoryWall: React.FC<{
  computeLabel?: string;
  computeSub?: string;
  memoryLabel?: string;
  memorySub?: string;
  /** Text inside the travelling packet — "16-bit weight". */
  payload?: string;
  /** Frame the traffic starts. Omit for a still diagram. */
  trafficAt?: number;
  /** Frames one operand takes to cross. */
  travel?: number;
  /** 0…1 bar lengths for the two costs, plus their captions. */
  moveCost?: number;
  computeCost?: number;
  moveLabel?: string;
  computeCostLabel?: string;
  costsAt?: number;
  /** Slides the dies together and removes the bus. */
  fused?: boolean;
  fusedAt?: number;
  fusedNote?: string;
  accent?: string;
  costColor?: string;
  width?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  computeLabel = "compute cores",
  computeSub,
  memoryLabel = "memory",
  memorySub,
  payload,
  trafficAt,
  travel = 46,
  moveCost,
  computeCost,
  moveLabel = "moving the operand",
  computeCostLabel = "the arithmetic",
  costsAt,
  fused = false,
  fusedAt = 0,
  fusedNote,
  accent = C.neon,
  costColor = C.danger,
  width = 1420,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const dieW = 330;
  const dieH = 208;
  const busH = 52;

  /** 1 = full gap, 0 = the two dies touching. */
  const spread = fused
    ? interpolate(frame, [fusedAt, fusedAt + 26], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE_IO,
      })
    : 1;

  const busW = (width - dieW * 2) * spread;
  const showCosts = moveCost !== undefined && computeCost !== undefined;
  const costsFrom = costsAt ?? delay + 30;

  return (
    <div
      style={{
        width,
        opacity: appear,
        translate: `0px ${(1 - appear) * 18}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: dieH,
        }}
      >
        <Die
          label={computeLabel}
          sub={computeSub}
          accent={accent}
          width={dieW}
          height={dieH}
          grid
        />

        <div
          style={{
            width: busW,
            height: busH,
            position: "relative",
            opacity: spread,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: busH / 2 - 1,
              left: 0,
              right: 0,
              height: 2,
              background: `repeating-linear-gradient(90deg, ${C.gray}66 0 14px, transparent 14px 26px)`,
            }}
          />
          {trafficAt !== undefined
            ? [0, 1, 2].map((lane) => {
                const period = travel;
                const t = (frame - trafficAt - lane * (period / 3)) / period;
                if (t < 0) return null;
                const phase = t % 1;
                // Memory → cores: the fetch that costs more than the maths.
                const x = interpolate(phase, [0, 1], [busW - 96, 0]);
                return (
                  <div
                    key={lane}
                    style={{
                      position: "absolute",
                      left: x,
                      top: busH / 2 - 15,
                      height: 30,
                      padding: "0 12px",
                      display: "flex",
                      alignItems: "center",
                      borderRadius: 6,
                      background: `${costColor}22`,
                      border: `1px solid ${costColor}AA`,
                      boxShadow: glow(costColor, 0.5),
                      fontFamily: F.mono,
                      fontSize: 15,
                      letterSpacing: 1,
                      color: costColor,
                      whiteSpace: "nowrap",
                      opacity: interpolate(
                        phase,
                        [0, 0.08, 0.9, 1],
                        [0, 1, 1, 0],
                      ),
                    }}
                  >
                    {payload ?? "data"}
                  </div>
                );
              })
            : null}
        </div>

        <Die
          label={memoryLabel}
          sub={memorySub}
          accent={fused ? accent : C.gray}
          width={dieW}
          height={dieH}
        />
      </div>

      {fusedNote ? (
        <div
          style={{
            marginTop: 26,
            textAlign: "center",
            fontFamily: F.regular,
            fontSize: 26,
            color: accent,
            opacity: interpolate(frame, [fusedAt + 20, fusedAt + 38], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {fusedNote}
        </div>
      ) : null}

      {showCosts ? (
        <div
          style={{
            marginTop: 46,
            display: "flex",
            flexDirection: "column",
            gap: 20,
            width: width * 0.78,
            marginLeft: "auto",
            marginRight: "auto",
          }}
        >
          <CostBar
            label={moveLabel}
            value={moveCost as number}
            color={costColor}
            delay={costsFrom}
          />
          <CostBar
            label={computeCostLabel}
            value={computeCost as number}
            color={accent}
            delay={costsFrom + 14}
          />
        </div>
      ) : null}
    </div>
  );
};

const Die: React.FC<{
  label: string;
  sub?: string;
  accent: string;
  width: number;
  height: number;
  grid?: boolean;
}> = ({ label, sub, accent, width, height, grid = false }) => (
  <div
    style={{
      width,
      height,
      flexShrink: 0,
      borderRadius: 18,
      border: `1px solid ${accent}77`,
      background: `linear-gradient(160deg, rgba(42,50,58,0.94), rgba(20,24,29,0.94))`,
      boxShadow: glow(accent, 0.5),
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      position: "relative",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 18,
        display: "grid",
        gridTemplateColumns: `repeat(${grid ? 6 : 3}, 1fr)`,
        gridAutoRows: grid ? "1fr" : "10px",
        gap: grid ? 6 : 8,
        opacity: 0.22,
      }}
    >
      {Array.from({ length: grid ? 24 : 18 }, (_, i) => (
        <div
          key={i}
          style={{
            borderRadius: 3,
            background: accent,
          }}
        />
      ))}
    </div>
    <div
      style={{
        position: "relative",
        fontFamily: F.bold,
        fontSize: 30,
        color: C.white,
        textAlign: "center",
        padding: "0 18px",
      }}
    >
      {label}
    </div>
    {sub ? (
      <div
        style={{
          position: "relative",
          fontFamily: F.mono,
          fontSize: 19,
          letterSpacing: 1.5,
          color: accent,
        }}
      >
        {sub}
      </div>
    ) : null}
  </div>
);

const CostBar: React.FC<{
  label: string;
  value: number;
  color: string;
  delay: number;
}> = ({ label, value, color, delay }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div style={{ opacity: p > 0 ? 1 : 0 }}>
      <div
        style={{
          fontFamily: F.regular,
          fontSize: 24,
          color: C.gray,
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <div
        style={{
          height: 22,
          borderRadius: 6,
          background: "rgba(255,255,255,0.05)",
        }}
      >
        <div
          style={{
            width: `${value * 100 * p}%`,
            height: "100%",
            borderRadius: 6,
            background: `linear-gradient(90deg, ${color}, ${color}55)`,
            boxShadow: glow(color, 0.5),
          }}
        />
      </div>
    </div>
  );
};
