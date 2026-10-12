import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type CostPath = {
  label: string;
  /** Mono line under the label. */
  sub?: string;
  /** Paid on day one — drawn as the vertical step at the left edge. */
  upfront: number;
  /** Added every period after that — the slope. */
  perPeriod: number;
  color: string;
  dashed?: boolean;
  /** Frame this line starts drawing. Defaults to `delay`. */
  at?: number;
};

export type BreakEvenCross = {
  /** Indexes into `paths`. */
  a: number;
  b: number;
  /** Shown over the crossing when the two lines meet inside the axis. */
  label: string;
  /** Shown as a bracket at the right edge when they never meet. */
  missLabel?: string;
  at?: number;
  /** Fill the wedge after the crossing in the colour of the cheaper path. */
  shade?: boolean;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const money = (v: number) =>
  v >= 1000 ? `$${(v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : `$${v}`;

/**
 * Buy against rent as cumulative spend: a path that pays a lot on day one and
 * little after it, against one that pays nothing up front and keeps paying.
 * The upfront cost is drawn as the step it is, the running cost as the slope,
 * and the claim is where — or whether — the two lines cross.
 *
 * `LineChart` plots measured series and `FunctionPlot` arbitrary equations;
 * neither knows what a break-even is, so the crossing would have to be worked
 * out by hand and pinned on as a caption. Here the crossing is computed from
 * the same two numbers that draw the lines, so it cannot disagree with them:
 * inside the axis it is marked and the wedge after it is shaded as the
 * saving; outside it the gap at the right edge is bracketed as the verdict
 * (`missLabel`) — "never pays back" is drawn, not asserted.
 */
export const BreakEven: React.FC<{
  paths: CostPath[];
  /** Length of the x axis in periods (months, years…). */
  periods: number;
  /** Labels spread evenly from 0 to `periods`. */
  xTicks?: string[];
  /** Top of the y axis. Defaults to the largest end value plus headroom. */
  max?: number;
  yTicks?: number[];
  format?: (v: number) => string;
  xLabel?: string;
  cross?: BreakEvenCross;
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
  style?: React.CSSProperties;
}> = ({
  paths,
  periods,
  xTicks,
  max,
  yTicks,
  format = money,
  xLabel,
  cross,
  width = 1500,
  height = 640,
  delay = 0,
  drawDuration = 40,
  style,
}) => {
  const frame = useCurrentFrame();

  const padL = 120;
  const padR = 330;
  const padT = 40;
  const padB = 70;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const endOf = (p: CostPath) => p.upfront + p.perPeriod * periods;
  const top = max ?? Math.max(...paths.map(endOf)) * 1.12;
  const ticksY = yTicks ?? [0, top * 0.25, top * 0.5, top * 0.75].map((v) => Math.round(v / 100) * 100);

  const px = (x: number) => padL + (x / periods) * plotW;
  const py = (v: number) => padT + plotH - (Math.min(v, top) / top) * plotH;

  const axisIn = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  // The crossing, solved from the same numbers that draw the lines.
  let crossX: number | null = null;
  if (cross) {
    const A = paths[cross.a];
    const B = paths[cross.b];
    const dk = A.perPeriod - B.perPeriod;
    if (dk !== 0) {
      const x = (B.upfront - A.upfront) / dk;
      if (x > 0 && x <= periods) crossX = x;
    }
  }
  const crossAt = cross?.at ?? delay + drawDuration;
  const crossIn = cross
    ? interpolate(frame, [crossAt, crossAt + 16], [0, 1], { ...clamp, easing: EASE })
    : 0;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* grid + y labels */}
        {ticksY.map((v) => (
          <g key={v} opacity={axisIn}>
            <line x1={padL} x2={padL + plotW} y1={py(v)} y2={py(v)} stroke={C.panel} strokeWidth={1.5} />
            <text
              x={padL - 18}
              y={py(v) + 8}
              textAnchor="end"
              fill={C.gray}
              style={{ fontFamily: F.mono, fontSize: 22 }}
            >
              {format(v)}
            </text>
          </g>
        ))}
        <line
          x1={padL}
          x2={padL + plotW * axisIn}
          y1={py(0)}
          y2={py(0)}
          stroke={C.gray}
          strokeWidth={2}
        />
        {xTicks?.map((t, i) => (
          <text
            key={t}
            x={px((i / Math.max(1, xTicks.length - 1)) * periods)}
            y={py(0) + 40}
            textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}
            fill={C.gray}
            opacity={axisIn}
            style={{ fontFamily: F.mono, fontSize: 22 }}
          >
            {t}
          </text>
        ))}

        {/* saving wedge after the crossing */}
        {cross && crossX !== null && cross.shade
          ? (() => {
              const A = paths[cross.a];
              const B = paths[cross.b];
              const cheaper = endOf(A) < endOf(B) ? A : B;
              const yc = A.upfront + A.perPeriod * crossX;
              const pts = [
                `${px(crossX)},${py(yc)}`,
                `${px(periods)},${py(endOf(A))}`,
                `${px(periods)},${py(endOf(B))}`,
              ].join(" ");
              return <polygon points={pts} fill={cheaper.color} opacity={0.16 * crossIn} />;
            })()
          : null}

        {/* the paths */}
        {paths.map((p, i) => {
          const from = p.at ?? delay;
          const t = interpolate(frame, [from, from + drawDuration], [0, 1], { ...clamp, easing: EASE });
          if (t <= 0) return null;
          // The upfront step takes the first slice of the draw, the slope the rest.
          const stepShare = p.upfront > 0 ? 0.22 : 0;
          const step = stepShare > 0 ? Math.min(1, t / stepShare) : 1;
          const run = stepShare > 0 ? Math.max(0, (t - stepShare) / (1 - stepShare)) : t;
          const xEnd = periods * run;
          const d =
            `M${px(0)},${py(0)} L${px(0)},${py(p.upfront * step)}` +
            (run > 0 ? ` L${px(xEnd)},${py(p.upfront + p.perPeriod * xEnd)}` : "");
          return (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={p.color}
              strokeWidth={p.dashed ? 4 : 6}
              strokeDasharray={p.dashed ? "14 12" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: `drop-shadow(0 0 8px ${p.color}88)` }}
            />
          );
        })}

        {/* crossing marker */}
        {cross && crossX !== null ? (
          <g opacity={crossIn}>
            <line
              x1={px(crossX)}
              x2={px(crossX)}
              y1={padT}
              y2={py(0)}
              stroke={C.white}
              strokeWidth={2}
              strokeDasharray="6 8"
            />
            <circle
              cx={px(crossX)}
              cy={py(paths[cross.a].upfront + paths[cross.a].perPeriod * crossX)}
              r={12}
              fill={C.white}
              style={{ filter: `drop-shadow(0 0 12px ${C.white})` }}
            />
          </g>
        ) : null}

        {/* the miss: a bracket between the two ends */}
        {cross && crossX === null && cross.missLabel
          ? (() => {
              const ya = py(endOf(paths[cross.a]));
              const yb = py(endOf(paths[cross.b]));
              const x = px(periods) + 22;
              return (
                <g opacity={crossIn}>
                  <path
                    d={`M${x},${ya} L${x + 16},${ya} L${x + 16},${yb} L${x},${yb}`}
                    fill="none"
                    stroke={C.danger}
                    strokeWidth={3}
                  />
                </g>
              );
            })()
          : null}
      </svg>

      {/* end labels */}
      {paths.map((p, i) => {
        const done = (p.at ?? delay) + drawDuration;
        const t = interpolate(frame, [done - 6, done + 8], [0, 1], clamp);
        const missRight = cross && crossX === null && cross.missLabel ? 56 : 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px(periods) + 24 + missRight,
              top: py(endOf(p)) - 22,
              opacity: t,
              width: padR - 40 - missRight,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 28, color: p.color, lineHeight: 1.1 }}>{p.label}</div>
            {p.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, marginTop: 4 }}>{p.sub}</div>
            ) : null}
          </div>
        );
      })}

      {cross && crossX !== null ? (
        <div
          style={{
            position: "absolute",
            left: px(crossX),
            top: padT - 34,
            translate: "-50% -100%",
            opacity: crossIn,
            padding: "10px 22px",
            borderRadius: 999,
            background: `${C.bg}f0`,
            border: `1.5px solid ${C.white}`,
            fontFamily: F.bold,
            fontSize: 28,
            color: C.white,
            whiteSpace: "nowrap",
          }}
        >
          {cross.label}
        </div>
      ) : null}

      {cross && crossX === null && cross.missLabel ? (
        <div
          style={{
            position: "absolute",
            left: px(periods) - 20,
            // Centred on the bracket it names, inside the gap it describes.
            top: (py(endOf(paths[cross.a])) + py(endOf(paths[cross.b]))) / 2,
            translate: "-100% -50%",
            opacity: crossIn,
            fontFamily: F.bold,
            fontSize: 34,
            color: C.danger,
            textShadow: textGlow(C.danger, 0.5),
            whiteSpace: "nowrap",
          }}
        >
          {cross.missLabel}
        </div>
      ) : null}

      {xLabel ? (
        <div
          style={{
            position: "absolute",
            left: padL,
            width: plotW,
            top: py(0) + 56,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            opacity: axisIn,
          }}
        >
          {xLabel}
        </div>
      ) : null}
    </div>
  );
};
