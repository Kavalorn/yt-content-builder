import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * A latency distribution drawn as a histogram, with the average and a tail
 * percentile marked on the same bars.
 *
 * `BarCompare` and `ScoreDuel` treat latency as one number per system, which
 * is exactly the habit a p95 argument is against: the average sits in the
 * hump, and the requests users remember live in the long right tail. The
 * shape is a log-normal (the usual shape of service latency), so the tail is
 * visibly longer than the body; bars past the percentile take `tailColor` at
 * `tailAt`, after the average has been shown sitting somewhere unremarkable.
 * The axis is unlabelled on purpose — the figure is about where to look, not
 * about any particular system's milliseconds.
 */
export const LatencyTail: React.FC<{
  bins?: number;
  /** Log-normal σ — larger means a longer tail. */
  spread?: number;
  percentile?: number;
  avgLabel?: string;
  tailLabel?: string;
  avgAt?: number;
  tailAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  tailColor?: string;
  axisLabel?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  bins = 46,
  spread = 0.62,
  percentile = 0.95,
  avgLabel = "average",
  tailLabel = "p95",
  avgAt,
  tailAt,
  width = 1400,
  height = 460,
  accent = C.teal,
  tailColor = C.white,
  axisLabel = "latency →",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const maxX = 4.2;
  const xs = Array.from({ length: bins }, (_, i) => ((i + 0.5) / bins) * maxX);
  const pdf = xs.map((x) => Math.exp(-((Math.log(x) - 0) ** 2) / (2 * spread * spread)) / x);
  const total = pdf.reduce((a, b) => a + b, 0);
  const mean = xs.reduce((a, x, i) => a + x * pdf[i], 0) / total;
  let acc = 0;
  let pIdx = bins - 1;
  for (let i = 0; i < bins; i++) {
    acc += pdf[i] / total;
    if (acc >= percentile) {
      pIdx = i;
      break;
    }
  }
  const peak = Math.max(...pdf);
  const gap = 4;
  const bw = (width - gap * (bins - 1)) / bins;
  const plotH = height - 70;
  const xOf = (x: number) => (x / maxX) * width;
  const aa = avgAt ?? delay + 30;
  const ta = tailAt ?? delay + 50;
  const avgIn = interpolate(frame, [aa, aa + 14], [0, 1], { ...clamp, easing: EASE });
  const tailIn = interpolate(frame, [ta, ta + 16], [0, 1], { ...clamp, easing: EASE });

  const marker = (x: number, label: string, color: string, e: number, strong: boolean) => (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 0,
        height: plotH + 10,
        opacity: e,
        translate: `-50% ${(1 - e) * -10}px`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 2,
          textTransform: "uppercase",
          color,
          padding: "6px 14px",
          borderRadius: 999,
          border: `2px solid ${color}`,
          background: C.bgDeep,
          boxShadow: strong ? glow(color, 0.8) : "none",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </div>
      <div style={{ flex: 1, width: strong ? 3 : 2, background: color, opacity: strong ? 1 : 0.7 }} />
    </div>
  );

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {pdf.map((v, i) => {
        const e = interpolate(frame, [delay + i * 0.7, delay + i * 0.7 + 10], [0, 1], { ...clamp, easing: EASE });
        const h = Math.max(4, (v / peak) * (plotH - 70));
        const tail = i > pIdx;
        const color = tail && tailIn > 0 ? tailColor : accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: i * (bw + gap),
              bottom: 60,
              width: bw,
              height: h,
              borderRadius: "4px 4px 0 0",
              background: color,
              opacity: e * (tail ? 0.55 + 0.45 * tailIn : 0.85),
              boxShadow: tail && tailIn > 0 ? `0 0 10px ${tailColor}66` : "none",
              translate: `0px ${(1 - e) * 16}px`,
            }}
          />
        );
      })}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 58, height: 2, background: C.gray, opacity: 0.4 }} />
      <div
        style={{
          position: "absolute",
          right: 0,
          bottom: 14,
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 2,
          color: C.gray,
        }}
      >
        {axisLabel}
      </div>
      {marker(xOf(mean), avgLabel, C.gray, avgIn, false)}
      {marker((pIdx + 1) * (bw + gap) - gap / 2, tailLabel, tailColor, tailIn, true)}
    </div>
  );
};
