import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * One generated sequence as its tokens, each carrying the importance weight
 * a policy-gradient update gives it, against the trust band `[lo, hi]` — and
 * what the update rule does to the tokens that fall outside that band.
 *
 * `mode="drop"` is the PPO / GRPO habit: a token whose ratio left the band
 * contributes nothing, so its bar greys out and its cell goes dark.
 * `mode="clip"` is the CISPO move: the weight is cut down to the band edge but
 * the token keeps its gradient, so the bar is trimmed (the cut part stays as a
 * ghost) and the cell stays lit. Two of these stacked are the whole argument;
 * `BarCompare` and `TileField` can show values or a share, but not a rule
 * acting on a specific subset of a sequence while the rest stays put.
 */
export const ClipBand: React.FC<{
  /** Importance ratio per token; 1 means "same as the old policy". */
  weights: number[];
  band?: [number, number];
  mode: "drop" | "clip";
  /** Frame the rule is applied. Before it every bar is drawn at full height. */
  applyAt?: number;
  label?: string;
  sub?: string;
  /** Right-hand readout, e.g. "tokens learning". */
  countLabel?: string;
  /** Top of the weight axis. */
  top?: number;
  width?: number;
  height?: number;
  accent?: string;
  dropColor?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  weights,
  band = [0.8, 1.2],
  mode,
  applyAt = 40,
  label,
  sub,
  countLabel = "tokens learning",
  top = 2,
  width = 1560,
  height = 250,
  accent = C.neon,
  dropColor = C.danger,
  delay = 0,
  stagger = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const labelW = 300;
  const countW = 220;
  const plotW = width - labelW - countW;
  const cellH = 34;
  const plotH = height - cellH - 16;
  const n = weights.length;
  const slot = plotW / n;
  const barW = Math.max(6, slot * 0.56);
  const [lo, hi] = band;
  const y = (w: number) => plotH * (1 - Math.min(w, top) / top);
  const head = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const apply = interpolate(frame, [applyAt, applyAt + 16], [0, 1], { ...clamp, easing: EASE });
  const outside = weights.filter((w) => w < lo || w > hi).length;
  const learning = mode === "drop" ? Math.round(n - outside * apply) : n;
  const tint = mode === "drop" ? dropColor : accent;

  return (
    <div style={{ display: "flex", alignItems: "center", width, height, opacity: head, ...style }}>
      <div style={{ width: labelW, paddingRight: 24, display: "flex", flexDirection: "column", gap: 8 }}>
        {label ? <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</div> : null}
        {sub ? (
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: tint,
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>

      <div style={{ position: "relative", width: plotW, height }}>
        <svg width={plotW} height={plotH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <rect x={0} y={y(hi)} width={plotW} height={y(lo) - y(hi)} fill={`${C.teal}26`} />
          <line x1={0} x2={plotW} y1={y(hi)} y2={y(hi)} stroke={C.teal} strokeWidth={2} strokeDasharray="8 8" />
          <line x1={0} x2={plotW} y1={y(lo)} y2={y(lo)} stroke={C.teal} strokeWidth={2} strokeDasharray="8 8" />
          <line x1={0} x2={plotW} y1={plotH} y2={plotH} stroke={`${C.gray}55`} strokeWidth={2} />
          {weights.map((w, i) => {
            const at = delay + 6 + i * stagger;
            const g = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
            const out = w < lo || w > hi;
            const x = i * slot + (slot - barW) / 2;
            const full = y(w);
            const edge = y(w > hi ? hi : lo);
            const shown = out && mode === "clip" ? full + (edge - full) * apply : full;
            const color = !out ? accent : mode === "drop" ? (apply > 0.5 ? `${C.gray}` : C.qwen) : C.qwen;
            const barOpacity = out && mode === "drop" ? 1 - apply * 0.75 : 1;
            return (
              <g key={i} opacity={g}>
                {out && mode === "clip" ? (
                  <rect
                    x={x}
                    y={full}
                    width={barW}
                    height={Math.max(0, edge - full)}
                    fill="none"
                    stroke={`${C.qwen}88`}
                    strokeDasharray="4 4"
                    opacity={apply}
                  />
                ) : null}
                <rect
                  x={x}
                  y={shown}
                  width={barW}
                  height={Math.max(2, plotH - shown)}
                  rx={3}
                  fill={color}
                  opacity={barOpacity * (out ? 0.95 : 0.8)}
                />
              </g>
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: plotH + 12,
            width: plotW,
            height: cellH,
            display: "flex",
          }}
        >
          {weights.map((w, i) => {
            const out = w < lo || w > hi;
            const dead = out && mode === "drop" ? apply : 0;
            const lit = out && mode === "clip" ? apply : 0;
            return (
              <div key={i} style={{ width: slot, display: "flex", justifyContent: "center" }}>
                <div
                  style={{
                    width: barW + 6,
                    height: cellH,
                    borderRadius: 6,
                    background: dead > 0.5 ? C.bgDeep : `${accent}${lit > 0.5 ? "66" : "33"}`,
                    border: `2px solid ${dead > 0.5 ? `${dropColor}aa` : `${accent}88`}`,
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.bold,
                    fontSize: 18,
                    color: dropColor,
                  }}
                >
                  {dead > 0.5 ? "×" : ""}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ width: countW, paddingLeft: 30, display: "flex", flexDirection: "column", gap: 6 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 54,
            color: learning === n ? accent : dropColor,
            opacity: interpolate(frame, [applyAt, applyAt + 10], [0, 1], clamp),
          }}
        >
          {learning}/{n}
        </div>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 1.5,
            textTransform: "uppercase",
            color: C.gray,
            opacity: interpolate(frame, [applyAt, applyAt + 10], [0, 1], clamp),
          }}
        >
          {countLabel}
        </div>
      </div>
    </div>
  );
};
