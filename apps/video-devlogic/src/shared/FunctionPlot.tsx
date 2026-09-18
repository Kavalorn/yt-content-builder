import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type PlotCurve = {
  label?: string;
  color: string;
  /** Sampled as y = f(x) over `xRange`; discontinuities are handled by `steps`. */
  f: (x: number) => number;
  /** Draw as a dashed line — the curve that is not really there. */
  dashed?: boolean;
  /** Break the path at these x values instead of joining across them. */
  breaks?: number[];
  delay?: number;
  width?: number;
};

/**
 * A mathematical function on signed axes, with the origin actually drawn.
 *
 * `LineChart` plots data: categorical ticks along the bottom, one value per
 * tick, an end-point label with a unit. A function has none of those things —
 * it has a domain that runs through zero, a shape that only means something
 * relative to that zero, and often a second curve laid over the first that is
 * a *claim about* the first rather than another series. Straight-through
 * estimation is exactly that shape: the step you compute and the slope you
 * pretend it has, on one set of axes, or the picture makes no argument at all.
 *
 * `breaks` keeps a step function from drawing the vertical riser that a
 * sampled path would otherwise invent between −1 and +1.
 */
export const FunctionPlot: React.FC<{
  curves: PlotCurve[];
  xRange?: [number, number];
  yRange?: [number, number];
  xLabel?: string;
  yLabel?: string;
  /** Marker dropped on the x axis — the input value under discussion. */
  marks?: { x: number; label?: string; color?: string; at?: number }[];
  samples?: number;
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
  style?: React.CSSProperties;
}> = ({
  curves,
  xRange = [-3, 3],
  yRange = [-1.6, 1.6],
  xLabel,
  yLabel,
  marks,
  samples = 240,
  width = 720,
  height = 420,
  delay = 0,
  drawDuration = 34,
  style,
}) => {
  const frame = useCurrentFrame();
  const pad = 42;
  const [x0, x1] = xRange;
  const [y0, y1] = yRange;

  const px = (x: number) => pad + ((x - x0) / (x1 - x0)) * (width - pad * 2);
  const py = (y: number) => height - pad - ((y - y0) / (y1 - y0)) * (height - pad * 2);

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        opacity: appear,
        translate: `0px ${(1 - appear) * 16}px`,
        ...style,
      }}
    >
      <svg width={width} height={height} style={{ overflow: "visible" }}>
        <line
          x1={pad}
          y1={py(0)}
          x2={width - pad}
          y2={py(0)}
          stroke={`${C.gray}55`}
          strokeWidth={1.5}
        />
        <line
          x1={px(0)}
          y1={pad}
          x2={px(0)}
          y2={height - pad}
          stroke={`${C.gray}55`}
          strokeWidth={1.5}
        />

        {curves.map((curve, ci) => {
          const start = delay + (curve.delay ?? 0);
          const drawn = interpolate(frame, [start, start + drawDuration], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (drawn <= 0) return null;

          const segments: string[] = [];
          let path = "";
          let prevX: number | null = null;

          for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            if (t > drawn) break;
            const x = x0 + (x1 - x0) * t;
            const broke =
              prevX !== null &&
              (curve.breaks ?? []).some((b) => (prevX as number) < b && x >= b);
            if (broke) {
              segments.push(path);
              path = "";
            }
            const y = Math.max(y0, Math.min(y1, curve.f(x)));
            path += `${path === "" ? "M" : "L"}${px(x).toFixed(2)},${py(y).toFixed(2)}`;
            prevX = x;
          }
          segments.push(path);

          return segments.map((d, si) =>
            d === "" ? null : (
              <path
                key={`${ci}-${si}`}
                d={d}
                fill="none"
                stroke={curve.color}
                strokeWidth={curve.width ?? 4}
                strokeLinecap="round"
                strokeDasharray={curve.dashed ? "12 10" : undefined}
                style={{ filter: `drop-shadow(0 0 10px ${curve.color}66)` }}
              />
            ),
          );
        })}

        {(marks ?? []).map((m, i) => {
          const at = m.at ?? delay + 24;
          const p = interpolate(frame, [at, at + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const color = m.color ?? C.white;
          return (
            <g key={i} opacity={p}>
              <line
                x1={px(m.x)}
                y1={pad}
                x2={px(m.x)}
                y2={height - pad}
                stroke={`${color}66`}
                strokeWidth={2}
                strokeDasharray="6 8"
              />
              <circle cx={px(m.x)} cy={py(0)} r={7} fill={color} />
            </g>
          );
        })}
      </svg>

      {(marks ?? []).map((m, i) =>
        m.label ? (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px(m.x),
              top: height - pad + 12,
              translate: "-50% 0",
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 1,
              color: m.color ?? C.white,
              whiteSpace: "nowrap",
              opacity: interpolate(
                frame,
                [(m.at ?? delay + 24) + 6, (m.at ?? delay + 24) + 20],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            {m.label}
          </div>
        ) : null,
      )}

      {xLabel ? (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: py(0) + 10,
            fontFamily: F.mono,
            fontSize: 19,
            color: C.gray,
          }}
        >
          {xLabel}
        </div>
      ) : null}

      {yLabel ? (
        <div
          style={{
            position: "absolute",
            left: px(0) + 12,
            top: 2,
            fontFamily: F.mono,
            fontSize: 19,
            color: C.gray,
          }}
        >
          {yLabel}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: -46,
          display: "flex",
          gap: 26,
        }}
      >
        {curves.map((curve, i) =>
          curve.label ? (
            <CurveKey
              key={i}
              label={curve.label}
              color={curve.color}
              dashed={curve.dashed}
              delay={delay + (curve.delay ?? 0) + 10}
            />
          ) : null,
        )}
      </div>
    </div>
  );
};

const CurveKey: React.FC<{
  label: string;
  color: string;
  dashed?: boolean;
  delay: number;
}> = ({ label, color, dashed, delay }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <span
        style={{
          width: 34,
          height: 4,
          borderRadius: 2,
          background: dashed
            ? `repeating-linear-gradient(90deg, ${color} 0 8px, transparent 8px 14px)`
            : color,
          boxShadow: dashed ? undefined : glow(color, 0.4),
        }}
      />
      <span
        style={{
          fontFamily: F.regular,
          fontSize: 22,
          color: C.gray,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
    </div>
  );
};
