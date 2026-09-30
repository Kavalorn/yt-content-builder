import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Several reasoning chains for one prompt, each drawn as the run of thinking
 * tokens it wants, against the token budget they are allowed — and what a
 * tighter budget (`capTo` at `capAt`) cuts off.
 *
 * A thinking budget is a length limit on a population of runs, not a number:
 * most chains finish well inside it and a few run into the wall. `BarCompare`
 * would draw each bar at its value and hide which ones were stopped;
 * `TimeRuler` has one axis and no population. Here every lane keeps the part
 * the budget cut as a hatched ghost, the chains that finished end on an
 * answer dot, and the ones that hit the wall end on a hard stop — so moving
 * the budget line shows exactly which runs it costs.
 */
export const ThinkBudget: React.FC<{
  /** Tokens each chain would use if nothing stopped it. */
  chains: number[];
  budget: number;
  budgetLabel?: string;
  /** Frame the budget line appears; defaults to just after `delay`. */
  budgetAt?: number;
  /** Axis end in tokens. */
  max?: number;
  capTo?: number;
  capToLabel?: string;
  capAt?: number;
  /** Frame the chains start growing, and how long they take. */
  growAt?: number;
  growDuration?: number;
  /** Node on the left that fans out into every lane. */
  source?: string;
  sourceSub?: string;
  width?: number;
  laneHeight?: number;
  laneGap?: number;
  accent?: string;
  capColor?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  chains,
  budget,
  budgetLabel,
  budgetAt,
  max,
  capTo,
  capToLabel,
  capAt = 0,
  growAt = 20,
  growDuration = 50,
  source,
  sourceSub,
  width = 1500,
  laneHeight = 34,
  laneGap = 18,
  accent = C.neon,
  capColor = C.qwen,
  delay = 0,
  stagger = 3,
  style,
}) => {
  const frame = useCurrentFrame();
  const axisMax = max ?? Math.max(budget, ...chains) * 1.12;
  const srcW = source ? 200 : 0;
  const fanW = source ? 90 : 0;
  const trackX = srcW + fanW;
  const trackW = width - trackX - 40;
  const n = chains.length;
  const headH = 58;
  const bodyH = n * laneHeight + (n - 1) * laneGap;
  const height = headH + bodyH + 20;
  const px = (tok: number) => trackX + (Math.min(tok, axisMax) / axisMax) * trackW;
  const head = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const move = capTo === undefined ? 0 : interpolate(frame, [capAt, capAt + 18], [0, 1], { ...clamp, easing: EASE });
  const cap = budget + ((capTo ?? budget) - budget) * move;
  const lineX = px(cap);
  const laneY = (i: number) => headH + i * (laneHeight + laneGap);
  const lineAt = budgetAt ?? delay + 10;
  const midY = headH + bodyH / 2;

  return (
    <div style={{ position: "relative", width, height, opacity: head, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {source
          ? chains.map((_, i) => {
              const at = delay + 6 + i * stagger;
              const e = interpolate(frame, [at, at + 12], [0, 1], clamp);
              const y = laneY(i) + laneHeight / 2;
              return (
                <path
                  key={i}
                  d={`M ${srcW} ${midY} C ${srcW + fanW * 0.6} ${midY}, ${trackX - fanW * 0.6} ${y}, ${trackX} ${y}`}
                  stroke={`${accent}66`}
                  strokeWidth={2}
                  fill="none"
                  opacity={e}
                />
              );
            })
          : null}
      </svg>

      {source ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: midY - 60,
            width: srcW - 10,
            height: 120,
            borderRadius: 18,
            border: `2px solid ${accent}`,
            background: `${C.panel}ee`,
            boxShadow: glow(accent, 0.6),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{source}</div>
          {sourceSub ? (
            <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
              {sourceSub}
            </div>
          ) : null}
        </div>
      ) : null}

      {chains.map((len, i) => {
        const at = delay + 6 + i * stagger;
        const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const g = interpolate(frame, [growAt + i * 2, growAt + i * 2 + growDuration * (len / axisMax) + 8], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const want = len * g;
        const kept = Math.min(want, cap);
        const cut = want > cap;
        const done = g >= 1;
        const top = laneY(i);
        return (
          <div key={i} style={{ position: "absolute", left: trackX, top, width: trackW, height: laneHeight, opacity: e }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 8, background: `${C.panel}77` }} />
            {cut ? (
              <div
                style={{
                  position: "absolute",
                  left: px(cap) - trackX,
                  width: px(want) - px(cap),
                  top: 4,
                  bottom: 4,
                  borderRadius: 6,
                  border: `1px dashed ${capColor}88`,
                  background: `repeating-linear-gradient(135deg, ${capColor}22 0 6px, transparent 6px 12px)`,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: 0,
                width: px(kept) - trackX,
                top: 0,
                bottom: 0,
                borderRadius: 8,
                background: `repeating-linear-gradient(90deg, ${accent}cc 0 14px, ${accent}88 14px 18px)`,
                boxShadow: glow(accent, 0.4),
              }}
            />
            {done ? (
              <div
                style={{
                  position: "absolute",
                  left: px(kept) - trackX - (cut ? 3 : laneHeight / 2),
                  top: cut ? -4 : 0,
                  width: cut ? 6 : laneHeight,
                  height: cut ? laneHeight + 8 : laneHeight,
                  borderRadius: cut ? 2 : 999,
                  background: cut ? capColor : C.white,
                  boxShadow: glow(cut ? capColor : C.white, 0.8),
                }}
              />
            ) : null}
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: lineX - 2,
          top: headH - 16,
          width: 4,
          height: bodyH + 32,
          background: capColor,
          boxShadow: glow(capColor, 0.9),
          opacity: interpolate(frame, [lineAt, lineAt + 14], [0, 1], clamp),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: lineX,
          top: 0,
          translate: "-50% 0",
          padding: "6px 16px",
          borderRadius: 10,
          background: C.bgDeep,
          border: `1px solid ${capColor}`,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 1,
          color: capColor,
          whiteSpace: "nowrap",
          opacity: interpolate(frame, [lineAt + 4, lineAt + 16], [0, 1], clamp),
        }}
      >
        {move > 0.5 && capToLabel ? capToLabel : budgetLabel ?? `${budget.toLocaleString("en-US")} tokens`}
      </div>
    </div>
  );
};
