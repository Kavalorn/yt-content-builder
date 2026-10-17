import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The library metaphor for sparse activation: a wall of shelves full of book
 * spines, and for each question only a handful of books slide out and light
 * up while the rest stay dark on the shelf. With `pickEvery`, a new question
 * arrives (its text from `questions`, cycled) and a different handful leaves,
 * the previous one sliding back.
 *
 * `MoeLayer` draws the same idea as the mechanism — router, wires, experts —
 * which is right for an engineer's eye and wrong for the one beat where the
 * narration reaches for an everyday picture. This is that picture, kept
 * literal: nothing on it is labelled as an expert or counted.
 */
export const BookShelf: React.FC<{
  shelves?: number;
  /** Books per shelf. */
  books?: number;
  /** Books pulled for each question. */
  k?: number;
  pickAt?: number;
  pickEvery?: number;
  holdAt?: number;
  /** Question chips shown above the shelves, one per round. */
  questions?: string[];
  width?: number;
  shelfHeight?: number;
  accent?: string;
  seed?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  shelves = 4,
  books = 30,
  k = 4,
  pickAt = 20,
  pickEvery,
  holdAt,
  questions,
  width = 1400,
  shelfHeight = 130,
  accent = C.neon,
  seed = "shelf",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const total = shelves * books;
  const clock = holdAt !== undefined ? Math.min(frame, holdAt) : frame;
  const picking = frame >= pickAt;
  const round = picking && pickEvery ? Math.max(0, Math.floor((clock - pickAt) / pickEvery)) : 0;
  const roundStart = pickAt + round * (pickEvery ?? 0);
  const since = frame - roundStart;

  const choose = (r: number) => {
    const s = new Set<number>();
    let j = 0;
    while (s.size < k) {
      s.add(Math.floor(random(`${seed}-pick-${r}-${j}`) * total));
      j += 1;
    }
    return s;
  };
  const now = picking ? choose(round) : new Set<number>();
  const before = picking && round > 0 ? choose(round - 1) : new Set<number>();
  const out = interpolate(since, [0, 12], [0, 1], { ...clamp, easing: EASE });
  const back = 1 - out;

  const inP = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const qP = interpolate(since, [-2, 8], [0, 1], { ...clamp, easing: EASE });
  const spineTones = ["#2A323A", "#323B44", "#28323A", "#36404A", "#243038"];

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34, opacity: inP, ...style }}>
      {questions && questions.length > 0 ? (
        <div
          style={{
            height: 66,
            padding: "0 34px",
            display: "flex",
            alignItems: "center",
            gap: 16,
            borderRadius: 999,
            background: `${C.panel}ee`,
            border: `1.5px solid ${accent}99`,
            fontFamily: F.mono,
            fontSize: 30,
            color: C.white,
            opacity: picking ? qP : 0.35,
            translate: `0px ${(1 - qP) * 10}px`,
          }}
        >
          <span style={{ color: accent }}>?</span>
          {picking ? questions[round % questions.length] : "…"}
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 0, width }}>
        {Array.from({ length: shelves }, (_, s) => {
          const widths = Array.from({ length: books }, (_, b) => 0.6 + random(`${seed}-w-${s}-${b}`) * 0.9);
          const sum = widths.reduce((a, v) => a + v, 0);
          const usable = width - 40 - (books - 1) * 4;
          return (
            <div key={s} style={{ position: "relative", height: shelfHeight + 18 }}>
              <div style={{ position: "absolute", left: 20, bottom: 18, display: "flex", alignItems: "flex-end", gap: 4 }}>
                {widths.map((wv, b) => {
                  const i = s * books + b;
                  const h = shelfHeight * (0.66 + random(`${seed}-h-${s}-${b}`) * 0.3);
                  const isNow = now.has(i);
                  const isBefore = before.has(i);
                  const lift = isNow ? out : isBefore ? back : 0;
                  const tone = spineTones[(s * 7 + b * 3) % spineTones.length];
                  return (
                    <div
                      key={b}
                      style={{
                        width: (wv / sum) * usable,
                        height: h,
                        borderRadius: 3,
                        background: lift > 0.05 ? `${accent}${isNow ? "cc" : "55"}` : tone,
                        border: `1px solid ${lift > 0.05 ? accent : `${C.gray}22`}`,
                        boxShadow: isNow && out > 0.5 ? `0 0 18px ${accent}88` : "none",
                        translate: `0px ${-lift * h * 0.42}px`,
                        opacity: picking && !isNow && !isBefore ? 0.55 : 1,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        padding: "10px 0",
                        alignItems: "center",
                      }}
                    >
                      <div style={{ width: "60%", height: 2, background: lift > 0.05 ? C.bg : `${C.gray}30` }} />
                      <div style={{ width: "60%", height: 2, background: lift > 0.05 ? C.bg : `${C.gray}30` }} />
                    </div>
                  );
                })}
              </div>
              {/* the shelf board */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 6,
                  height: 12,
                  borderRadius: 3,
                  background: `linear-gradient(180deg, ${C.teal}aa, ${C.teal}33)`,
                  boxShadow: `0 6px 18px rgba(0,0,0,0.45)`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
