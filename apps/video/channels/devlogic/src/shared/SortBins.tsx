import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type SortBin = { label: string; icon?: IconName };

export type SortItem = {
  text: string;
  /** Where the item came from — "Steam", "survey", "post on X". */
  tag?: string;
  /** Index into `bins`. */
  bin: number;
  /** Confidence printed on the chip that flies to the bin, 0…1. */
  p?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FLY = Easing.bezier(0.65, 0, 0.35, 1);

/**
 * Items sorted, one by one, into a fixed row of categories that existed before
 * the first item arrived — labelling against a closed set.
 *
 * `RouteSplit` shows the *share* that went each way and `GroupMap` a static
 * many-to-few wiring; neither shows the act of classifying, which is the claim
 * whenever the categories are given and the work is only "which one". Here the
 * current item sits at the top, gets a bin and a confidence, and flies there as
 * a chip; bins count what they have received. `locked` + `lockAt` puts a lock
 * on every bin: nothing new may be invented, the menu is closed.
 *
 * Items cycle (`count` may exceed `items.length`) so a short list reads as an
 * endless pile. `every` below ~10 frames turns it into a stream.
 */
export const SortBins: React.FC<{
  bins: SortBin[];
  items: SortItem[];
  /** Pill on the current item — "Which theme?". */
  question?: string;
  binsAt?: number;
  sortAt?: number;
  every?: number;
  travel?: number;
  /** Sort events to run; defaults to one pass over `items`. */
  count?: number;
  locked?: boolean;
  lockAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  bins,
  items,
  question,
  binsAt,
  sortAt,
  every = 24,
  travel = 18,
  count,
  locked = false,
  lockAt,
  width = 1560,
  height = 720,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = bins.length;
  const events = count ?? items.length;
  const binGap = 22;
  const binW = (width - binGap * (n - 1)) / n;
  const binH = 190;
  const binTop = height - binH;
  const cardW = 700;
  const cardTop = 30;
  const cardBottom = 230;
  const start = sortAt ?? delay + 20;
  const dwell = Math.max(6, Math.min(22, every - 2));
  // The chip's fade needs room on both ends of its flight.
  const fly = Math.max(10, travel);
  const bAt = binsAt ?? delay;

  const binX = (b: number) => b * (binW + binGap) + binW / 2;

  // Final tallies normalise the fill bars, so the tallest bin ends full.
  const finals = bins.map(() => 0);
  for (let i = 0; i < events; i++) finals[items[i % items.length].bin] += 1;
  const maxFinal = Math.max(1, ...finals);

  const landed = bins.map(() => 0);
  const flights: React.ReactNode[] = [];
  const cards: React.ReactNode[] = [];

  for (let i = 0; i < events; i++) {
    const it = items[i % items.length];
    const t0 = start + i * every;
    const flyFrom = t0 + dwell;
    const flyTo = flyFrom + fly;
    if (frame >= flyTo) {
      landed[it.bin] += 1;
      continue;
    }
    if (frame < t0 - 1) continue;

    // The item card at the top.
    const cIn = interpolate(frame, [t0, t0 + 6], [0, 1], { ...clamp, easing: EASE });
    const cOut = interpolate(frame, [flyFrom - 3, flyFrom + 2], [1, 0], clamp);
    const tagIn = interpolate(frame, [t0 + dwell * 0.45, t0 + dwell * 0.45 + 5], [0, 1], clamp);
    if (cIn * cOut > 0.001) {
      cards.push(
        <div
          key={`card-${i}`}
          style={{
            position: "absolute",
            left: width / 2 - cardW / 2,
            top: cardTop,
            width: cardW,
            height: cardBottom - cardTop,
            boxSizing: "border-box",
            padding: "22px 30px",
            borderRadius: 20,
            background: "rgba(42,50,58,0.92)",
            border: `1px solid ${accent}55`,
            boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
            opacity: cIn * cOut,
            translate: `0px ${(1 - cIn) * -18}px`,
          }}
        >
          {it.tag ? (
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 18,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
                marginBottom: 10,
              }}
            >
              {it.tag}
            </div>
          ) : null}
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 32,
              lineHeight: 1.25,
              color: C.white,
            }}
          >
            “{it.text}”
          </div>
          <div
            style={{
              position: "absolute",
              right: 22,
              bottom: -20,
              padding: "6px 18px",
              borderRadius: 999,
              background: C.bg,
              border: `1px solid ${accent}`,
              fontFamily: F.mono,
              fontSize: 20,
              color: accent,
              opacity: tagIn,
              boxShadow: glow(accent, 0.5),
            }}
          >
            {bins[it.bin].label}
            {it.p !== undefined ? ` · ${Math.round(it.p * 100)}%` : ""}
          </div>
        </div>,
      );
    }

    // The chip flying to its bin.
    if (frame >= flyFrom) {
      const t = interpolate(frame, [flyFrom, flyTo], [0, 1], { ...clamp, easing: FLY });
      const x = interpolate(t, [0, 1], [width / 2, binX(it.bin)]);
      const y = interpolate(t, [0, 1], [cardBottom + 10, binTop + 40]);
      const o = interpolate(frame, [flyFrom, flyFrom + 3, flyTo - 4, flyTo], [0, 1, 1, 0], clamp);
      flights.push(
        <div
          key={`fly-${i}`}
          style={{
            position: "absolute",
            left: x - 60,
            top: y - 18,
            width: 120,
            height: 36,
            borderRadius: 999,
            background: `${accent}22`,
            border: `1px solid ${accent}`,
            boxShadow: glow(accent, 0.7),
            fontFamily: F.mono,
            fontSize: 18,
            color: accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: o,
          }}
        >
          {it.p !== undefined ? `${Math.round(it.p * 100)}%` : "✓"}
        </div>,
      );
    }
  }

  const lockIn =
    locked && lockAt !== undefined
      ? interpolate(frame, [lockAt, lockAt + 12], [0, 1], { ...clamp, easing: EASE })
      : locked
        ? 1
        : 0;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {question ? (
        <div
          style={{
            position: "absolute",
            left: width / 2 + cardW / 2 + 26,
            top: cardTop + 20,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: accent,
            whiteSpace: "nowrap",
            opacity: interpolate(frame, [start - 10, start], [0, 1], clamp),
          }}
        >
          {question}
        </div>
      ) : null}

      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {bins.map((b, i) => (
          <line
            key={b.label}
            x1={width / 2}
            y1={cardBottom + 10}
            x2={binX(i)}
            y2={binTop - 6}
            stroke={C.teal}
            strokeWidth={1.5}
            strokeDasharray="4 8"
            opacity={0.35 * interpolate(frame, [bAt + 6, bAt + 20], [0, 1], clamp)}
          />
        ))}
      </svg>

      {cards}
      {flights}

      {bins.map((b, i) => {
        const bIn = interpolate(frame, [bAt + i * 3, bAt + i * 3 + 14], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const fill = landed[i] / maxFinal;
        return (
          <div
            key={b.label}
            style={{
              position: "absolute",
              left: i * (binW + binGap),
              top: binTop,
              width: binW,
              height: binH,
              boxSizing: "border-box",
              borderRadius: 18,
              border: `1px solid ${landed[i] > 0 ? `${accent}88` : `${C.gray}44`}`,
              background: "rgba(26,30,35,0.85)",
              overflow: "hidden",
              opacity: bIn,
              translate: `0px ${(1 - bIn) * 30}px`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: `${fill * 100}%`,
                background: `linear-gradient(180deg, ${accent}10, ${accent}2c)`,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 14,
                right: 16,
                opacity: lockIn,
              }}
            >
              <Icon name="lock" size={24} color={C.gray} />
            </div>
            {b.icon ? <Icon name={b.icon} size={40} color={accent} /> : null}
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 28,
                color: C.white,
                textAlign: "center",
                position: "relative",
              }}
            >
              {b.label}
            </div>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                color: landed[i] > 0 ? accent : C.gray,
                position: "relative",
              }}
            >
              {landed[i]}
            </div>
          </div>
        );
      })}
    </div>
  );
};
