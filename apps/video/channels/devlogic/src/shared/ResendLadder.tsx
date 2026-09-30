import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type ResendBlock = { label: string; size: number; accent?: string };

/**
 * An agent session as the requests it actually sends: every step resends the
 * same context — files, instructions, the history so far — plus a small new
 * part on top, and the meter on the right is what all of that is billed.
 *
 * `PrefixCache` is about one prompt and what an edit in the middle of it
 * invalidates; `TokenStream` is about one generation. Neither shows the thing
 * that makes caching a line item for agents: across a session the repeated
 * part dwarfs the new part within a few steps. At `cachedAt` the repeated
 * blocks turn hatched — they stay on screen because the model still reads
 * them, they just stop costing full price — and the meter drops to match.
 * Step one keeps its colour: the first send is never cached.
 */
export const ResendLadder: React.FC<{
  /** Context resent unchanged on every step, bottom first. */
  blocks: ResendBlock[];
  /** Context that grows by `per` every step — the conversation so far. */
  history?: { label: string; per: number; accent?: string };
  /** The new part of each request. */
  fresh: ResendBlock;
  steps?: number;
  /** Frame the first step lands, and frames between steps. */
  stepAt?: number;
  stepEvery?: number;
  /** Frame the repeated part is repriced as cached. */
  cachedAt?: number;
  cachedLabel?: string;
  /** Cached price as a fraction of the full one. */
  cacheRate?: number;
  meterLabel?: string;
  stepLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  cacheColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  blocks,
  history,
  fresh,
  steps = 8,
  stepAt = 10,
  stepEvery = 10,
  cachedAt,
  cachedLabel = "cached",
  cacheRate = 0.05,
  meterLabel = "billed",
  stepLabel = "step",
  width = 1560,
  height = 560,
  accent = C.neon,
  cacheColor = C.teal,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const legendW = 330;
  const meterW = 170;
  const areaW = width - legendW - meterW;
  const slot = areaW / steps;
  const colW = slot * 0.62;
  const plotH = height - 56;
  const base = blocks.reduce((s, b) => s + b.size, 0);
  const per = history?.per ?? 0;
  const repeatedOf = (i: number) => base + per * i;
  const maxUnits = repeatedOf(steps - 1) + fresh.size;
  const px = plotH / maxUnits;
  const k =
    cachedAt === undefined
      ? 0
      : interpolate(frame, [cachedAt, cachedAt + 18], [0, 1], { ...clamp, easing: EASE });
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const shown = (i: number) =>
    interpolate(frame, [stepAt + i * stepEvery, stepAt + i * stepEvery + 10], [0, 1], {
      ...clamp,
      easing: EASE,
    });

  let fullTotal = 0;
  let billed = 0;
  for (let i = 0; i < steps; i++) {
    const rep = repeatedOf(i);
    fullTotal += rep + fresh.size;
    const rate = i === 0 ? 1 : 1 - k * (1 - cacheRate);
    billed += shown(i) * (rep * rate + fresh.size);
  }
  const meterFill = billed / fullTotal;

  const legend: { label: string; color: string; hatched?: boolean; p: number }[] = [
    { label: fresh.label, color: fresh.accent ?? accent, p: headP },
    ...(history
      ? [{ label: history.label, color: history.accent ?? C.gray, p: headP }]
      : []),
    ...[...blocks].reverse().map((b) => ({ label: b.label, color: b.accent ?? C.teal, p: headP })),
    { label: cachedLabel, color: cacheColor, hatched: true, p: k },
  ];

  const hatch = `repeating-linear-gradient(135deg, ${cacheColor}66 0 6px, ${cacheColor}18 6px 12px)`;

  const segment = (key: string, h: number, color: string, cached: boolean, glowing: boolean) => (
    <div key={key} style={{ position: "relative", height: h, borderRadius: 4, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: color,
          opacity: cached ? 0.85 - 0.6 * k : 0.85,
          boxShadow: glowing ? glow(color, 0.7) : "none",
        }}
      />
      {cached ? <div style={{ position: "absolute", inset: 0, background: hatch, opacity: k }} /> : null}
    </div>
  );

  return (
    <div style={{ display: "flex", alignItems: "flex-end", width, height, ...style }}>
      <div
        style={{
          width: legendW,
          height: plotH,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          gap: 20,
          paddingBottom: 6,
        }}
      >
        {legend.map((l) => (
          <div
            key={l.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              opacity: l.p,
              translate: `0 ${(1 - l.p) * 12}px`,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 6,
                background: l.hatched ? hatch : l.color,
                border: l.hatched ? `1px solid ${cacheColor}` : "none",
              }}
            />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                color: l.hatched ? C.white : C.gray,
                letterSpacing: 1,
                whiteSpace: "nowrap",
              }}
            >
              {l.label}
            </span>
          </div>
        ))}
      </div>

      <div style={{ position: "relative", width: areaW, height }}>
        {Array.from({ length: steps }, (_, i) => {
          const p = shown(i);
          const cached = i > 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * slot + (slot - colW) / 2,
                bottom: 0,
                width: colW,
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: 3,
                opacity: p,
                translate: `0 ${(1 - p) * 30}px`,
              }}
            >
              {segment("fresh", fresh.size * px, fresh.accent ?? accent, false, true)}
              {history && per * i > 0
                ? segment("hist", per * i * px, history.accent ?? C.gray, cached, false)
                : null}
              {[...blocks]
                .reverse()
                .map((b) => segment(b.label, b.size * px, b.accent ?? C.teal, cached, false))}
              <div
                style={{
                  height: 44,
                  marginTop: 8,
                  textAlign: "center",
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: C.gray,
                }}
              >
                {i === 0 ? `${stepLabel} 1` : i + 1}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          width: meterW,
          height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-end",
          opacity: headP,
        }}
      >
        <div
          style={{
            position: "relative",
            width: 54,
            height: plotH - 4,
            borderRadius: 10,
            border: `1px solid ${C.qwen}88`,
            background: `${C.panel}88`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: `${meterFill * 100}%`,
              background: `linear-gradient(0deg, ${C.qwen}, ${C.qwen}66)`,
              boxShadow: glow(C.qwen, 0.6),
            }}
          />
        </div>
        <div
          style={{
            height: 44,
            marginTop: 12,
            fontFamily: F.mono,
            fontSize: 20,
            color: C.qwen,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          {meterLabel}
        </div>
      </div>
    </div>
  );
};
