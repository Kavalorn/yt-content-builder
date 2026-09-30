import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type EffortModel = {
  label: string;
  color: string;
  /** Score at the lowest setting, 0…1 of the plot height. */
  from: number;
  /** Score at the highest setting, 0…1. */
  to: number;
  /** Frame the curve starts drawing. */
  at?: number;
};

const SAMPLES = 80;
const BEND = 2.4;
const shape = (m: EffortModel, t: number) =>
  m.from + (m.to - m.from) * ((1 - Math.exp(-BEND * t)) / (1 - Math.exp(-BEND)));

/**
 * Score against how hard a model is allowed to think, for two releases of the
 * same line — and the one mark that makes the newer release news: the older
 * model's best, drawn as a ceiling across the whole plot, and the point where
 * the newer curve clears it.
 *
 * `LimitCurve` is growth against an external wall that some curves never
 * pass; here the wall is not external at all, it is the first model's own
 * maximum, and what matters is *where along the effort axis* the second one
 * gets past it. So the crossing is computed, not placed by hand, and the
 * stretch of effort from there to the top setting is tinted as the part you
 * no longer have to pay for. The axes carry names and end labels only —
 * vendors publish "higher at a lower setting", not the curves themselves.
 */
export const EffortCurve: React.FC<{
  models: EffortModel[];
  /** Index of the model whose best becomes the ceiling. */
  ceilingOf?: number;
  ceilingLabel: string;
  ceilingAt?: number;
  /** Index of the model whose crossing is marked. */
  crossOf?: number;
  crossLabel?: string;
  crossAt?: number;
  savedLabel?: string;
  xLabel?: string;
  yLabel?: string;
  lowLabel?: string;
  highLabel?: string;
  width?: number;
  height?: number;
  delay?: number;
  drawDuration?: number;
  style?: React.CSSProperties;
}> = ({
  models,
  ceilingOf = 0,
  ceilingLabel,
  ceilingAt,
  crossOf = 1,
  crossLabel,
  crossAt,
  savedLabel,
  xLabel = "reasoning effort",
  yLabel = "score",
  lowLabel = "low",
  highLabel = "max",
  width = 1400,
  height = 640,
  delay = 0,
  drawDuration = 36,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const padL = 70;
  const padB = 70;
  const padT = 30;
  // Room for the curve names printed past the top setting.
  const padR = 260;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const X = (t: number) => padL + t * plotW;
  const Y = (v: number) => padT + (1 - v) * plotH;
  const axisP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const ceilModel = models[ceilingOf];
  const ceiling = ceilModel ? ceilModel.to : 1;
  const cAt = ceilingAt ?? delay + drawDuration;
  const ceilP = interpolate(frame, [cAt, cAt + 18], [0, 1], { ...clamp, easing: EASE });

  const crossModel = models[crossOf];
  let crossT: number | null = null;
  if (crossModel) {
    for (let i = 0; i <= SAMPLES * 4; i++) {
      const t = i / (SAMPLES * 4);
      if (shape(crossModel, t) >= ceiling) {
        crossT = t;
        break;
      }
    }
  }
  const xAt = crossAt ?? cAt + 20;
  const crossP = interpolate(frame, [xAt, xAt + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {crossT !== null ? (
          <rect
            x={X(crossT)}
            y={padT}
            width={X(1) - X(crossT)}
            height={plotH}
            fill={`${C.neon}12`}
            opacity={crossP}
          />
        ) : null}

        <g opacity={axisP}>
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke={C.gray} strokeWidth={2} />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={padL + plotW}
            y2={padT + plotH}
            stroke={C.gray}
            strokeWidth={2}
          />
          <polygon
            points={`${padL + plotW + 14},${padT + plotH} ${padL + plotW},${padT + plotH - 7} ${padL + plotW},${padT + plotH + 7}`}
            fill={C.gray}
          />
          <polygon points={`${padL},${padT - 14} ${padL - 7},${padT} ${padL + 7},${padT}`} fill={C.gray} />
        </g>

        {ceilModel ? (
          <line
            x1={padL}
            y1={Y(ceiling)}
            x2={padL + plotW * ceilP}
            y2={Y(ceiling)}
            stroke={ceilModel.color}
            strokeWidth={3}
            strokeDasharray="14 10"
          />
        ) : null}

        {models.map((m, i) => {
          const at = m.at ?? delay + 10 + i * 20;
          const draw = interpolate(frame, [at, at + drawDuration], [0, 1], { ...clamp, easing: EASE });
          const d = Array.from({ length: SAMPLES + 1 }, (_, s) => {
            const t = s / SAMPLES;
            return `${s === 0 ? "M" : "L"}${X(t).toFixed(1)},${Y(shape(m, t)).toFixed(1)}`;
          }).join(" ");
          return (
            <g key={m.label} opacity={draw > 0 ? 1 : 0}>
              <path
                d={d}
                fill="none"
                stroke={m.color}
                strokeWidth={12}
                strokeOpacity={0.14}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${draw} 1`}
              />
              <path
                d={d}
                fill="none"
                stroke={m.color}
                strokeWidth={5}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${draw} 1`}
              />
              <circle cx={X(1)} cy={Y(m.to)} r={9} fill={m.color} opacity={draw > 0.98 ? 1 : 0} />
            </g>
          );
        })}

        {crossT !== null && crossModel ? (
          <g opacity={crossP}>
            <line
              x1={X(crossT)}
              y1={Y(ceiling)}
              x2={X(crossT)}
              y2={padT + plotH}
              stroke={C.neon}
              strokeWidth={2}
              strokeDasharray="6 8"
            />
            <circle cx={X(crossT)} cy={Y(ceiling)} r={16} fill="none" stroke={C.neon} strokeWidth={3} />
            <circle cx={X(crossT)} cy={Y(ceiling)} r={7} fill={C.neon} />
          </g>
        ) : null}
      </svg>

      {models.map((m, i) => {
        const at = m.at ?? delay + 10 + i * 20;
        const p = interpolate(frame, [at + drawDuration - 6, at + drawDuration + 8], [0, 1], clamp);
        return (
          <div
            key={m.label}
            style={{
              position: "absolute",
              left: X(1) + 22,
              top: Y(m.to),
              translate: "0 -50%",
              fontFamily: F.bold,
              fontSize: 32,
              color: m.color,
              whiteSpace: "nowrap",
              opacity: p,
            }}
          >
            {m.label}
          </div>
        );
      })}

      {ceilModel ? (
        <div
          style={{
            position: "absolute",
            left: padL + 18,
            top: Y(ceiling) - 50,
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: ceilModel.color,
            opacity: ceilP,
            whiteSpace: "nowrap",
          }}
        >
          {ceilingLabel}
        </div>
      ) : null}

      {crossT !== null && crossLabel ? (
        <div
          style={{
            position: "absolute",
            left: X(crossT),
            top: padT + plotH + 16,
            translate: "-50% 0",
            padding: "6px 16px",
            borderRadius: 8,
            background: C.bgDeep,
            border: `1px solid ${C.neon}`,
            fontFamily: F.bold,
            fontSize: 26,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.5),
            whiteSpace: "nowrap",
            opacity: crossP,
          }}
        >
          {crossLabel}
        </div>
      ) : null}

      {crossT !== null && savedLabel ? (
        <div
          style={{
            position: "absolute",
            left: (X(crossT) + X(1)) / 2,
            top: padT + plotH - 48,
            translate: "-50% 0",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.neon,
            whiteSpace: "nowrap",
            opacity: crossP,
          }}
        >
          {savedLabel}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: padL,
          top: padT + plotH + 18,
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
          opacity: axisP,
        }}
      >
        {lowLabel}
      </div>
      <div
        style={{
          position: "absolute",
          left: X(1),
          top: padT + plotH + 18,
          translate: "-50% 0",
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
          opacity: axisP,
        }}
      >
        {highLabel}
      </div>
      <div
        style={{
          position: "absolute",
          left: padL + plotW / 2,
          top: padT + plotH + 18,
          translate: "-50% 0",
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          opacity: axisP * (1 - crossP),
          whiteSpace: "nowrap",
        }}
      >
        {xLabel} →
      </div>
      <div
        style={{
          position: "absolute",
          left: padL - 44,
          top: padT + plotH / 2,
          translate: "-50% -50%",
          rotate: "-90deg",
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          opacity: axisP,
          whiteSpace: "nowrap",
        }}
      >
        {yLabel} →
      </div>
    </div>
  );
};
