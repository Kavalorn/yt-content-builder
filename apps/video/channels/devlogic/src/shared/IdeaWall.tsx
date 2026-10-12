import React from "react";
import { Easing, interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type WallKeep = { index: number; label: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Ideas thrown at a wall: every card lands, a named few stick, and the rest
 * drop straight down into a pile on the floor — still on screen, still counted.
 *
 * `Ledger` strikes a row out of a list it already belongs to, and `TileField`
 * flips a random share of a population to "failed"; both describe items that
 * were *in* something. This is the step before that: a release as the outcome
 * of many attempts, where the shape of the claim is "few kept, many tried".
 * The pile has to stay visible, because the length of the discarded list is
 * the point — which is also why the dropped cards carry no words: what they
 * were is not known, only that there were many of them.
 *
 * Cards land in a shuffled order across `throwOver` frames from `throwAt`, the
 * kept ones light up on `keepAt`, and the rest fall from `fallAt`, spread over
 * `fallOver` frames. Every move is vertical — cards fall in their own column.
 */
export const IdeaWall: React.FC<{
  cols?: number;
  rows?: number;
  /** Cells that stick, by index (left to right, top to bottom), with a name. */
  keep: WallKeep[];
  throwAt?: number;
  throwOver?: number;
  keepAt?: number;
  fallAt?: number;
  fallOver?: number;
  keepLabel?: string;
  pileLabel?: string;
  /** Print how many have fallen. Off by default: the wall is usually drawn
   * to a made-up size, and a count would read as the real number. */
  pileCount?: boolean;
  width?: number;
  height?: number;
  accent?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  cols = 8,
  rows = 4,
  keep,
  throwAt = 0,
  throwOver = 60,
  keepAt = 80,
  fallAt = 110,
  fallOver = 40,
  keepLabel = "stuck",
  pileLabel = "fell off",
  pileCount = false,
  width = 1560,
  height = 820,
  accent = C.neon,
  seed = 7,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = cols * rows;
  const gap = 16;
  const wallH = Math.round(height * 0.66);
  const floorY = height - 64;
  const cardW = (width - gap * (cols + 1)) / cols;
  const cardH = (wallH - gap * (rows + 1)) / rows;

  const kept = new Map(keep.map((k) => [k.index, k.label]));

  // Shuffled landing order, fixed by the seed.
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => random(`ideawall-${seed}-${a}`) - random(`ideawall-${seed}-${b}`),
  );
  const landRank = new Map(order.map((idx, rank) => [idx, rank]));

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const keepT = interpolate(frame, [keepAt, keepAt + 12], [0, 1], { ...clamp, easing: EASE });

  // Fallen cards stack in their column on the floor, in the order they fall.
  const fallStart = (i: number) => fallAt + random(`ideawall-fall-${seed}-${i}`) * fallOver;
  const stackSlot = new Map<number, number>();
  for (let c = 0; c < cols; c++) {
    const inCol = Array.from({ length: rows }, (_, r) => r * cols + c)
      .filter((i) => !kept.has(i))
      .sort((a, b) => fallStart(a) - fallStart(b));
    inCol.forEach((i, k) => stackSlot.set(i, k));
  }

  let fallen = 0;
  const cards = Array.from({ length: n }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = gap + c * (cardW + gap);
    const y = gap + r * (cardH + gap);
    const land = throwAt + ((landRank.get(i) ?? 0) / n) * throwOver;
    const landT = interpolate(frame, [land, land + 8], [0, 1], { ...clamp, easing: EASE });
    const impact = interpolate(frame, [land + 2, land + 6, land + 16], [0, 1, 0], clamp);
    const isKept = kept.has(i);

    let dy = (1 - landT) * 70;
    let alpha = landT;
    if (!isKept) {
      const fs = fallStart(i);
      const fallT = interpolate(frame, [fs, fs + 20], [0, 1], {
        ...clamp,
        easing: Easing.in(Easing.quad),
      });
      const restY = floorY - cardH * 0.42 - (stackSlot.get(i) ?? 0) * 12 - y;
      dy += fallT * restY;
      alpha *= interpolate(fallT, [0, 1], [1, 0.42]);
      if (fallT >= 1) fallen += 1;
    }

    const lit = isKept ? keepT : 0;
    const border = isKept
      ? `1px solid ${accent}${lit > 0.5 ? "" : "55"}`
      : `1px solid ${C.gray}${impact > 0.2 ? "88" : "33"}`;

    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: cardW,
          height: cardH,
          borderRadius: 12,
          border,
          background: isKept
            ? `linear-gradient(160deg, ${accent}${lit > 0.5 ? "26" : "0d"}, ${C.panel}ee)`
            : `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
          boxShadow: isKept && lit > 0 ? glow(accent, 0.4 + lit * 0.6) : "0 10px 24px rgba(0,0,0,0.35)",
          opacity: alpha,
          translate: `0px ${dy}px`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: isKept ? "center" : "flex-start",
          padding: "0 18px",
          gap: 10,
          zIndex: isKept ? 2 : 1,
        }}
      >
        {isKept && lit > 0 ? (
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 24,
              lineHeight: 1.12,
              textAlign: "center",
              color: C.white,
              textShadow: textGlow(accent, 0.5),
              opacity: lit,
            }}
          >
            {kept.get(i)}
          </div>
        ) : (
          [0.78, 0.52].map((w, k) => (
            <div
              key={k}
              style={{
                width: `${(w - random(`ideawall-bar-${seed}-${i}-${k}`) * 0.25) * 100}%`,
                height: 10,
                borderRadius: 5,
                background: `${C.gray}${isKept ? "44" : "38"}`,
              }}
            />
          ))
        )}
      </div>
    );
  });

  const keptCount = Math.round(keepT * keep.length);

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {/* the wall */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          height: wallH,
          borderRadius: 18,
          border: `1px solid ${C.panel}`,
          background: `repeating-linear-gradient(0deg, ${C.panel}22 0 1px, transparent 1px ${cardH / 2 + gap / 2}px), ${C.bgDeep}aa`,
        }}
      />
      {/* the floor */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: floorY,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${C.gray}55, transparent)`,
        }}
      />
      {cards}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: floorY + 16,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: F.mono,
          fontSize: 26,
          letterSpacing: 2,
        }}
      >
        <span style={{ color: accent, opacity: keepT, textShadow: textGlow(accent, 0.4) }}>
          {keepLabel} · {keptCount}
        </span>
        <span style={{ color: C.gray, opacity: fallen > 0 ? 1 : 0 }}>
          {pileCount ? `${pileLabel} · ${fallen}` : pileLabel}
        </span>
      </div>
    </div>
  );
};
