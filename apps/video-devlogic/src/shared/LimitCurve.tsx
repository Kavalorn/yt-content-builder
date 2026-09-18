import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type LimitPath = {
  label: string;
  color: string;
  /** The wall stops it: the curve bends and flattens just under the ceiling
   * instead of crossing it. */
  capped?: boolean;
  dashed?: boolean;
  /** Frames after the component's own `delay` before this curve starts drawing. */
  delay?: number;
};

/** Normalised growth, 0 → 1 across the axis. */
const growth = (t: number) => (Math.exp(2.6 * t) - 1) / (Math.exp(2.6) - 1);

/**
 * A quantity growing over time against a named hard limit, where some curves
 * flatten under it and some go through.
 *
 * `LineChart` plots measured series and `FunctionPlot` plots equations; both
 * treat the axis as the subject. A physical-limit argument is the opposite: the
 * numbers do not matter, the *shape* is the claim — that demand keeps climbing
 * while the thing serving it saturates, and that the distance between the two
 * is the problem being described. So the wall is a first-class object with its
 * own name, curves are declared `capped` or not rather than given data, and the
 * gap between two endpoints can be bracketed and labelled.
 *
 * The same drawing therefore states "copper stops here", "light does not" and
 * "the grid will not keep up" without the viewer relearning a chart each time.
 */
export const LimitCurve: React.FC<{
  paths: LimitPath[];
  /** 0…1 height of the wall inside the plot. */
  ceiling?: number;
  ceilingLabel: string;
  ceilingColor?: string;
  xLabel?: string;
  yLabel?: string;
  /** Bracket between the first two curve endpoints, and when it lands. */
  gapLabel?: string;
  gapAt?: number;
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
  style?: React.CSSProperties;
}> = ({
  paths,
  ceiling = 0.6,
  ceilingLabel,
  ceilingColor = C.danger,
  xLabel,
  yLabel,
  gapLabel,
  gapAt,
  width = 1180,
  height = 520,
  delay = 0,
  drawDuration = 42,
  style,
}) => {
  const frame = useCurrentFrame();

  const padL = 64;
  const padR = 30;
  const padT = 26;
  const padB = 62;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  /** Value 0…1.18 → y. 1.18 leaves headroom above an uncapped curve. */
  const yOf = (v: number) => padT + plotH * (1 - v / 1.18);
  const yc = yOf(ceiling);

  const valueAt = (p: LimitPath, t: number) => {
    const g = growth(t);
    return p.capped
      ? ceiling * 0.985 * ((1 - Math.exp(-3.4 * g)) / (1 - Math.exp(-3.4)))
      : g * 1.12;
  };

  const dOf = (p: LimitPath) => {
    const pts: string[] = [];
    for (let s = 0; s <= 80; s++) {
      const t = s / 80;
      pts.push(
        `${s === 0 ? "M" : "L"} ${(padL + t * plotW).toFixed(1)} ${yOf(valueAt(p, t)).toFixed(1)}`,
      );
    }
    return pts.join(" ");
  };

  const endY = (i: number) => (paths[i] ? yOf(valueAt(paths[i], 1)) : yc);

  const gapP =
    gapLabel && paths.length > 1
      ? interpolate(frame, [gapAt ?? delay + drawDuration, (gapAt ?? delay + drawDuration) + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        })
      : 0;

  const wall = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* axes */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={padT + plotH}
          stroke={C.panel}
          strokeWidth={2}
        />
        <line
          x1={padL}
          y1={padT + plotH}
          x2={padL + plotW}
          y2={padT + plotH}
          stroke={C.panel}
          strokeWidth={2}
        />

        {/* the wall */}
        <g opacity={wall}>
          <rect
            x={padL}
            y={yc - 4}
            width={plotW}
            height={4}
            fill={ceilingColor}
            opacity={0.35}
          />
          <line
            x1={padL}
            y1={yc}
            x2={padL + plotW}
            y2={yc}
            stroke={ceilingColor}
            strokeWidth={2.5}
            strokeDasharray="12 8"
          />
          <text
            x={padL + 10}
            y={yc - 16}
            fill={ceilingColor}
            style={{ fontFamily: F.mono, fontSize: 25, letterSpacing: 1.5 }}
          >
            {ceilingLabel}
          </text>
        </g>

        {paths.map((p, i) => {
          const d = delay + (p.delay ?? 0);
          const draw = interpolate(frame, [d, d + drawDuration], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (draw <= 0) return null;
          return (
            <g key={p.label}>
              <path
                d={dOf(p)}
                stroke={p.color}
                strokeWidth={4}
                fill="none"
                pathLength={1}
                strokeDasharray={p.dashed ? "0.016 0.016" : "1 1"}
                strokeDashoffset={p.dashed ? 0 : 1 - draw}
                opacity={p.dashed ? draw * 0.85 : 1}
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 10px ${p.color}66)` }}
              />
              <text
                x={padL + plotW - 6}
                y={endY(i) + (i === 0 ? -20 : 34)}
                textAnchor="end"
                fill={p.color}
                opacity={interpolate(frame, [d + drawDuration - 10, d + drawDuration + 6], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
                style={{ fontFamily: F.regular, fontSize: 26 }}
              >
                {p.label}
              </text>
            </g>
          );
        })}

        {/* the distance between where it wanted to go and where it got */}
        {gapP > 0 ? (
          <g opacity={gapP}>
            <line
              x1={padL + plotW - 54}
              y1={endY(0)}
              x2={padL + plotW - 54}
              y2={endY(1)}
              stroke={C.white}
              strokeWidth={2}
            />
            <text
              x={padL + plotW - 68}
              y={(endY(0) + endY(1)) / 2 + 8}
              textAnchor="end"
              fill={C.white}
              style={{ fontFamily: F.bold, fontSize: 27 }}
            >
              {gapLabel}
            </text>
          </g>
        ) : null}

        {xLabel ? (
          <text
            x={padL + plotW}
            y={height - 18}
            textAnchor="end"
            fill={C.gray}
            style={{ fontFamily: F.regular, fontSize: 23 }}
          >
            {xLabel}
          </text>
        ) : null}
        {yLabel ? (
          <text
            x={-padT - 4}
            y={22}
            textAnchor="end"
            transform="rotate(-90)"
            fill={C.gray}
            style={{ fontFamily: F.regular, fontSize: 23 }}
          >
            {yLabel}
          </text>
        ) : null}
      </svg>
    </div>
  );
};
