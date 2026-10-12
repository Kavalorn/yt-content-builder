import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type ScalePan = {
  label: string;
  sub?: string;
  icon?: IconName;
  accent?: string;
  /** Weights stacked on the pan, bottom first. */
  weights?: string[];
  /** Frame the first weight lands; the rest follow `weightEvery` apart. */
  at?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A two-pan balance: one thing weighed against another, and the moment the
 * beam settles to a side.
 *
 * `LevelGauges` shows several quantities moving together, `BarCompare` puts
 * two numbers side by side — both assume the quantities are measured. A
 * trade-off that is a judgement, not a measurement ("is it worth the
 * complexity it brings?") has no numbers to plot; what it has is a direction,
 * and a balance shows exactly that and nothing more.
 *
 * `tilt` runs −1 (left pan down) … 1 (right pan down) and is reached from
 * `from` with a damped spring at `tiltAt`, so the beam settles instead of
 * sliding. The beam is drawn from computed end points rather than rotated,
 * and the pans only ever move vertically.
 */
export const BalanceScale: React.FC<{
  left: ScalePan;
  right: ScalePan;
  from?: number;
  tilt?: number;
  tiltAt?: number;
  weightEvery?: number;
  verdict?: string;
  verdictAt?: number;
  verdictColor?: string;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  left,
  right,
  from = 0,
  tilt = 0,
  tiltAt = 30,
  weightEvery = 6,
  verdict,
  verdictAt = 60,
  verdictColor = C.neon,
  width = 1300,
  height = 640,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const settle = spring({ frame: frame - tiltAt, fps, config: { damping: 9, mass: 1.1, stiffness: 70 } });
  const t = from + (tilt - from) * settle;

  const cx = width / 2;
  const pivotY = 120;
  const half = width * 0.34;
  const maxAngle = (11 * Math.PI) / 180;
  const a = maxAngle * t;
  const dx = Math.cos(a) * half;
  const dy = Math.sin(a) * half;
  const ends = [
    { x: cx - dx, y: pivotY - dy },
    { x: cx + dx, y: pivotY + dy },
  ];
  const hang = 150;
  const panW = 340;
  const baseY = height - 70;

  const pans: ScalePan[] = [left, right];
  const verdictT = verdict ? interpolate(frame, [verdictAt, verdictAt + 12], [0, 1], { ...clamp, easing: EASE }) : 0;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* post and base */}
        <line x1={cx} y1={pivotY} x2={cx} y2={baseY} stroke={C.teal} strokeWidth={8} strokeLinecap="round" />
        <path
          d={`M ${cx - 130} ${baseY + 22} L ${cx - 60} ${baseY - 8} L ${cx + 60} ${baseY - 8} L ${cx + 130} ${baseY + 22} Z`}
          fill={C.panel}
          stroke={`${C.teal}aa`}
          strokeWidth={2}
        />
        {/* beam */}
        <line
          x1={ends[0].x}
          y1={ends[0].y}
          x2={ends[1].x}
          y2={ends[1].y}
          stroke={accent}
          strokeWidth={9}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 10px ${accent}88)` }}
        />
        <circle cx={cx} cy={pivotY} r={18} fill={C.bg} stroke={accent} strokeWidth={5} />
        {/* strings and dishes */}
        {ends.map((e, i) => {
          const tint = pans[i].accent ?? accent;
          const py = e.y + hang;
          return (
            <g key={i}>
              <line x1={e.x} y1={e.y} x2={e.x - panW / 2 + 20} y2={py} stroke={`${C.gray}88`} strokeWidth={2} />
              <line x1={e.x} y1={e.y} x2={e.x + panW / 2 - 20} y2={py} stroke={`${C.gray}88`} strokeWidth={2} />
              <path
                d={`M ${e.x - panW / 2} ${py} Q ${e.x} ${py + 56} ${e.x + panW / 2} ${py} Z`}
                fill={`${tint}22`}
                stroke={tint}
                strokeWidth={3}
              />
            </g>
          );
        })}
      </svg>

      {ends.map((e, i) => {
        const p = pans[i];
        const tint = p.accent ?? accent;
        const py = e.y + hang;
        const weights = p.weights ?? [];
        const at = p.at ?? delay + 10;
        return (
          <React.Fragment key={i}>
            {/* weights, resting on the dish */}
            <div
              style={{
                position: "absolute",
                left: e.x - panW / 2 + 30,
                width: panW - 60,
                top: py - 8,
                transform: "translateY(-100%)",
                display: "flex",
                flexDirection: "column-reverse",
                alignItems: "center",
                gap: 6,
              }}
            >
              {weights.map((w, k) => {
                const wt = interpolate(frame, [at + k * weightEvery, at + k * weightEvery + 10], [0, 1], {
                  ...clamp,
                  easing: EASE,
                });
                return (
                  <div
                    key={w}
                    style={{
                      padding: "8px 18px",
                      borderRadius: 10,
                      background: `${tint}2a`,
                      border: `1px solid ${tint}`,
                      fontFamily: F.mono,
                      fontSize: 22,
                      color: C.white,
                      whiteSpace: "nowrap",
                      opacity: wt,
                      translate: `0px ${(1 - wt) * -40}px`,
                    }}
                  >
                    {w}
                  </div>
                );
              })}
            </div>
            {/* the pan's name, travelling with it */}
            <div
              style={{
                position: "absolute",
                left: e.x - 220,
                width: 440,
                top: py + 50,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {p.icon ? <Icon name={p.icon} size={40} color={tint} /> : null}
                <span style={{ fontFamily: F.bold, fontSize: 40, color: tint, textShadow: textGlow(tint, 0.4) }}>{p.label}</span>
              </div>
              {p.sub ? <span style={{ fontFamily: F.regular, fontSize: 24, color: C.gray }}>{p.sub}</span> : null}
            </div>
          </React.Fragment>
        );
      })}

      {verdict ? (
        <div
          style={{
            position: "absolute",
            left: cx - 260,
            width: 520,
            top: baseY + 34,
            display: "flex",
            justifyContent: "center",
            opacity: verdictT,
            translate: `0px ${(1 - verdictT) * 14}px`,
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 32,
              color: C.bg,
              background: verdictColor,
              padding: "6px 22px",
              borderRadius: 10,
              boxShadow: glow(verdictColor, 0.8),
            }}
          >
            {verdict}
          </span>
        </div>
      ) : null}
    </div>
  );
};
