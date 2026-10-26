import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * The answer a classifier reaches for too often: every time it gave one label,
 * stacked as a pile of cells, on top of a dashed frame the size of how many
 * cases really carry that label. "Called 75 times, only 25 were" is the pile
 * towering over its frame; `tint` then recolours the calls whose true class
 * matters — the 14 melanomas filed under the favourite — inside the pile, so
 * the cost of the habit is in the same picture as the habit.
 *
 * A confusion matrix says all of this and nobody reads it in four seconds;
 * `ShiftBars` compares two measurements of the same thing, not a count against
 * its ceiling. The pile grows bottom-up in a sweep from `fillAt`, the frame
 * appears at `truthAt` (before or after — "it called it 75 times" then
 * "only 25 were"), and the cells that overflow the frame are what the ratio
 * pill names. The pile never claims which calls were right: the frame is the
 * size of the truth, not a set of cells.
 */
export const OverCall: React.FC<{
  /** The label it over-uses. */
  label: string;
  /** Who is calling it — the model's name. */
  owner?: React.ReactNode;
  mark?: React.ReactNode;
  calls: number;
  truth: number;
  callsLabel?: string;
  truthLabel?: string;
  cols?: number;
  cell?: number;
  gap?: number;
  fillAt?: number;
  fillOver?: number;
  truthAt?: number;
  tint?: { count: number; label: string; color?: string; at: number };
  ratio?: string;
  ratioAt?: number;
  accent?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  label,
  owner,
  mark,
  calls,
  truth,
  callsLabel = "calls",
  truthLabel = "real",
  cols = 5,
  cell = 30,
  gap = 6,
  fillAt = 20,
  fillOver = 40,
  truthAt = 0,
  tint,
  ratio,
  ratioAt,
  accent = C.neon,
  seed = 5,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const rowsCalls = Math.ceil(calls / cols);
  const rowsTruth = Math.ceil(truth / cols);
  const pitch = cell + gap;
  const height = Math.max(rowsCalls, rowsTruth) * pitch - gap;
  const width = cols * pitch - gap;
  const fill = interpolate(frame, [fillAt, fillAt + fillOver], [0, calls], clamp);
  const truthIn = interpolate(frame, [truthAt, truthAt + 14], [0, 1], { ...clamp, easing: EASE });
  const tintP = tint ? interpolate(frame, [tint.at, tint.at + 16], [0, 1], clamp) : 0;
  // 1e9, not Infinity: `interpolate` rejects a non-finite input range.
  const ratioP = interpolate(frame, [ratioAt ?? 1e9, (ratioAt ?? 1e9) + 12], [0, 1], { ...clamp, easing: EASE });
  const tintColor = tint?.color ?? C.danger;

  // Which calls get tinted: spread through the pile, deterministic.
  const tinted = new Set<number>();
  if (tint) {
    const rand = rng(seed);
    const pool = Array.from({ length: calls }, (_, i) => i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    pool.slice(0, tint.count).forEach((i) => tinted.add(i));
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 22,
        opacity: enter,
        translate: `0px ${interpolate(enter, [0, 1], [20, 0])}px`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 34 }}>
        <div style={{ position: "relative", width, height }}>
          {Array.from({ length: calls }, (_, i) => {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const on = Math.min(1, Math.max(0, fill - i));
            const t = tinted.has(i) ? tintP : 0;
            const color = t > 0.5 ? tintColor : accent;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: col * pitch,
                  top: height - (row + 1) * pitch + gap,
                  width: cell,
                  height: cell,
                  borderRadius: cell * 0.2,
                  background: color,
                  opacity: on * (t > 0.5 ? 1 : 0.85 - 0.35 * tintP * (tint ? 1 : 0)),
                  translate: `0px ${interpolate(on, [0, 1], [-18, 0])}px`,
                  boxShadow: t > 0.5 ? `0 0 14px ${tintColor}aa` : `0 0 8px ${accent}44`,
                }}
              />
            );
          })}
          <div
            style={{
              position: "absolute",
              left: -8,
              width: width + 16,
              bottom: -8,
              height: rowsTruth * pitch - gap + 16,
              border: `3px dashed ${C.white}`,
              borderRadius: 10,
              opacity: truthIn,
              boxShadow: "0 0 18px rgba(255,255,255,0.18)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: width + 22,
              bottom: rowsTruth * pitch - gap - 14,
              whiteSpace: "nowrap",
              fontFamily: F.mono,
              fontSize: 22,
              color: C.white,
              opacity: truthIn,
              letterSpacing: 1,
            }}
          >
            {truth} {truthLabel}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 150, paddingLeft: 90 }}>
          <div style={{ fontFamily: F.bold, fontSize: 64, color: accent, textShadow: textGlow(accent, 0.6), lineHeight: 1 }}>
            {Math.round(fill)}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
            {callsLabel}
          </div>
          {ratio ? (
            <div
              style={{
                alignSelf: "flex-start",
                padding: "6px 16px",
                borderRadius: 999,
                border: `2px solid ${accent}`,
                fontFamily: F.bold,
                fontSize: 30,
                color: accent,
                opacity: ratioP,
                translate: `0px ${interpolate(ratioP, [0, 1], [10, 0])}px`,
              }}
            >
              {ratio}
            </div>
          ) : null}
          {tint ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontFamily: F.mono,
                fontSize: 21,
                color: tintColor,
                opacity: tintP,
                whiteSpace: "nowrap",
              }}
            >
              <div style={{ width: 18, height: 18, borderRadius: 4, background: tintColor }} />
              {tint.count} {tint.label}
            </div>
          ) : null}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {mark}
          {owner ? <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{owner}</div> : null}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: accent, letterSpacing: 2, textTransform: "uppercase" }}>
          → {label}
        </div>
      </div>
    </div>
  );
};
