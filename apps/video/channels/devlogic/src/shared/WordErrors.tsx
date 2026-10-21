import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type WordError = {
  /** Index of the word in `text`, counted on spaces. */
  index: number;
  /** What the model wrote instead. Omitted — the word was dropped, so it is struck through. */
  heard?: string;
  /** Frame this error flips. Defaults to `flipAt + order × flipEvery`. */
  at?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A transcript as the words it is made of, and the ones the model got wrong.
 *
 * A word error rate is a count, so this draws the count: the passage sits on
 * screen, and the errors flip inside it one by one — the misheard word written
 * over in the error colour, a dropped word struck through — while the counter
 * in the corner climbs. Two of these side by side over the same `text` make
 * "15 against 4" something the viewer can count rather than a pair of figures
 * to compare. `TileField` and `CoverageGrid` do the same with anonymous
 * cells; here the cells are the words, which is what makes it a transcript.
 *
 * `abstract` draws every word as a bar of its length instead of type — for a
 * long document (an hour of transcript) where only the density of the marks
 * matters.
 */
export const WordErrors: React.FC<{
  text: string;
  errors: (WordError | number)[];
  flipAt?: number;
  flipEvery?: number;
  /** Words appear left to right over this many frames, starting at `delay`. 0 — all at once. */
  typeOver?: number;
  label?: React.ReactNode;
  sub?: string;
  mark?: React.ReactNode;
  /** Live count of flipped errors in the header. */
  counter?: boolean;
  /** Text after the count. Defaults to "errors / N words". */
  counterLabel?: string;
  /** Words that matter (key terms): outlined in `accent` until an error lands on them. */
  keys?: number[];
  keysAt?: number;
  abstract?: boolean;
  size?: number;
  lineHeight?: number;
  width?: number;
  accent?: string;
  errorColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  errors,
  flipAt = 30,
  flipEvery = 4,
  typeOver = 0,
  label,
  sub,
  mark,
  counter = true,
  counterLabel,
  keys = [],
  keysAt = 0,
  abstract = false,
  size = 26,
  lineHeight = 1.55,
  width = 820,
  accent = C.neon,
  errorColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const byIndex = new Map<number, { heard?: string; at: number }>();
  errors.forEach((e, order) => {
    const err = typeof e === "number" ? { index: e } : e;
    byIndex.set(err.index, { heard: err.heard, at: err.at ?? flipAt + order * flipEvery });
  });
  const flipped = [...byIndex.values()].filter((e) => frame >= e.at).length;

  return (
    <div
      style={{
        width,
        padding: "30px 36px 34px",
        borderRadius: 24,
        background: "linear-gradient(160deg, rgba(42,50,58,0.9) 0%, rgba(26,30,35,0.88) 100%)",
        border: `1px solid ${accent}44`,
        boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
        opacity: enter,
        translate: `0 ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      {label || counter ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 22,
            paddingBottom: 18,
            borderBottom: `1px solid ${C.panel}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {mark}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, whiteSpace: "nowrap" }}>{label}</span>
              {sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
                  {sub}
                </span>
              ) : null}
            </div>
          </div>
          {counter ? (
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 72,
                  lineHeight: 1,
                  color: flipped > 0 ? errorColor : C.gray,
                  textShadow: flipped > 0 ? textGlow(errorColor, 0.7) : "none",
                  minWidth: 90,
                  textAlign: "right",
                }}
              >
                {flipped}
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1.5 }}>
                {counterLabel ?? `errors / ${words.length} words`}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          columnGap: abstract ? size * 0.32 : size * 0.3,
          rowGap: abstract ? size * 0.5 : size * (lineHeight - 1.15),
        }}
      >
        {words.map((w, i) => {
          const shown = typeOver > 0 ? interpolate(frame, [delay + (i / words.length) * typeOver, delay + (i / words.length) * typeOver + 6], [0, 1], clamp) : 1;
          const err = byIndex.get(i);
          const hit = err !== undefined && frame >= err.at;
          const pop = err ? interpolate(frame, [err.at, err.at + 4, err.at + 10], [0, -6, 0], clamp) : 0;

          if (abstract) {
            return (
              <div
                key={i}
                style={{
                  width: Math.max(2, w.length) * size * 0.42,
                  height: size * 0.46,
                  borderRadius: size * 0.12,
                  background: hit ? errorColor : `${C.gray}40`,
                  boxShadow: hit ? `0 0 10px ${errorColor}88` : "none",
                  opacity: shown,
                  translate: `0 ${pop}px`,
                }}
              />
            );
          }

          const dropped = hit && err.heard === undefined;
          const key = !hit && frame >= keysAt && keys.includes(i);
          return (
            <span
              key={i}
              style={{
                fontFamily: F.regular,
                fontSize: size,
                lineHeight: 1.15,
                padding: "2px 6px",
                margin: "0 -6px",
                borderRadius: 6,
                color: hit ? errorColor : key ? accent : `${C.white}dd`,
                background: hit ? `${errorColor}22` : key ? `${accent}18` : "transparent",
                boxShadow: hit ? `inset 0 -3px 0 ${errorColor}` : key ? `inset 0 -3px 0 ${accent}` : "none",
                textDecoration: dropped ? "line-through" : "none",
                opacity: shown,
                translate: `0 ${pop}px`,
                whiteSpace: "nowrap",
              }}
            >
              {hit && err.heard !== undefined ? err.heard : w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
