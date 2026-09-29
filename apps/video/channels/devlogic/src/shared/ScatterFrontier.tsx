import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type FrontierPoint = {
  label: string;
  sub?: string;
  /** 0…1 along the cost axis — cheaper to the left. */
  x: number;
  /** 0…1 along the quality axis — better upward. */
  y: number;
  accent?: string;
  /** Frame the dot lands on. */
  at?: number;
  /** Sitting behind the frontier: drawn hollow, because the frontier is the
   * claim and this point is the evidence for it. */
  dominated?: boolean;
};

/**
 * Contenders on a cost-versus-quality plane, with the frontier drawn through
 * the ones that are not dominated.
 *
 * `ScoreDuel` measures one benchmark between two entries and `ScoreGrid`
 * compares many criteria across many platforms; both need every cell to be a
 * number the source printed. The Pareto claim is different in kind: it is
 * about the *shape of the field* — which configuration nobody can beat on both
 * axes at once — and it is usually made from figures that were never published
 * on a common scale. So the axes here are labelled but unnumbered, positions
 * are relative to the other contenders rather than absolute, and the drawn
 * object is the envelope line. Roomy enough that a point can be placed where
 * it belongs and still be read as "cheap and nearly as good", which is the
 * entire sentence a frontier chart is asked to replace.
 */
export const ScatterFrontier: React.FC<{
  points: FrontierPoint[];
  xLabel: string;
  yLabel: string;
  /** Indices into `points`, in the order the frontier line runs. */
  frontier?: number[];
  frontierAt?: number;
  frontierLabel?: string;
  frontierSub?: string;
  width?: number;
  height?: number;
  delay?: number;
  stagger?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  points,
  xLabel,
  yLabel,
  frontier = [],
  frontierAt = 0,
  frontierLabel,
  frontierSub,
  width = 1420,
  height = 640,
  delay = 0,
  stagger = 14,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();

  const pad = { top: 70, right: 90, bottom: 96, left: 120 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const px = (v: number) => pad.left + v * plotW;
  const py = (v: number) => pad.top + (1 - v) * plotH;

  // The frontier draws itself left to right, once the points are down.
  const draw = interpolate(frame, [frontierAt, frontierAt + 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const path = frontier
    .map((i, k) => `${k === 0 ? "M" : "L"} ${px(points[i].x)} ${py(points[i].y)}`)
    .join(" ");

  const dash = 2400;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {/* axes */}
        <line
          x1={pad.left}
          y1={py(0)}
          x2={px(1) + 26}
          y2={py(0)}
          stroke={C.teal}
          strokeWidth={2}
        />
        <line
          x1={pad.left}
          y1={py(0)}
          x2={pad.left}
          y2={pad.top - 26}
          stroke={C.teal}
          strokeWidth={2}
        />
        <path
          d={`M ${px(1) + 26} ${py(0)} l -12 -7 l 0 14 z`}
          fill={C.teal}
        />
        <path
          d={`M ${pad.left} ${pad.top - 26} l -7 12 l 14 0 z`}
          fill={C.teal}
        />
        {/* the frontier envelope */}
        {frontier.length > 1 ? (
          <path
            d={path}
            fill="none"
            stroke={accent}
            strokeWidth={4}
            strokeDasharray={dash}
            strokeDashoffset={dash * (1 - draw)}
            style={{ filter: `drop-shadow(0 0 14px ${accent}88)` }}
          />
        ) : null}
      </svg>

      {/* axis captions */}
      <div
        style={{
          position: "absolute",
          left: pad.left - 34,
          top: pad.top,
          height: plotH,
          display: "flex",
          alignItems: "center",
          writingMode: "vertical-rl",
          transform: "rotate(180deg)",
          fontFamily: F.mono,
          fontSize: 23,
          letterSpacing: 2,
          color: C.gray,
          whiteSpace: "nowrap",
        }}
      >
        {yLabel}
      </div>
      <div
        style={{
          position: "absolute",
          left: pad.left,
          top: py(0) + 26,
          fontFamily: F.mono,
          fontSize: 23,
          letterSpacing: 2,
          color: C.gray,
        }}
      >
        {xLabel} →
      </div>

      {points.map((p, i) => {
        const at = p.at ?? delay + i * stagger;
        const enter = interpolate(frame, [at, at + 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const color = p.accent ?? accent;
        const x = px(p.x);
        const y = py(p.y);
        const flip = p.x > 0.62;
        return (
          <React.Fragment key={p.label}>
            <div
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: 26,
                height: 26,
                marginLeft: -13,
                marginTop: -13,
                borderRadius: 999,
                background: p.dominated ? C.bg : color,
                border: `3px solid ${color}`,
                boxShadow: p.dominated ? "none" : glow(color, 0.9),
                opacity: enter,
                transform: `scale(${0.4 + enter * 0.6})`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: flip ? x - 22 : x + 22,
                top: y - 34,
                textAlign: flip ? "right" : "left",
                opacity: enter,
                translate: `0 ${(1 - enter) * 12}px`,
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: p.dominated ? C.gray : C.white,
                  whiteSpace: "nowrap",
                }}
              >
                {p.label}
              </div>
              {p.sub ? (
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.gray,
                    whiteSpace: "nowrap",
                  }}
                >
                  {p.sub}
                </div>
              ) : null}
            </div>
          </React.Fragment>
        );
      })}

      {/* the frontier's own name, once the line has landed */}
      {frontierLabel ? (
        <div
          style={{
            position: "absolute",
            left: px(0.36),
            top: py(0.99) - 26,
            padding: "12px 24px",
            borderRadius: 999,
            border: `1.5px solid ${accent}66`,
            background: `${C.bg}D9`,
            opacity: interpolate(frame, [frontierAt + 26, frontierAt + 42], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 28, color: accent }}>
            {frontierLabel}
          </span>
          {frontierSub ? (
            <span style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>
              {frontierSub}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};