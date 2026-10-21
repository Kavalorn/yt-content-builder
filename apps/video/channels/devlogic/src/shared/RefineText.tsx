import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type RefineDraft = {
  text: string;
  /** Frame this draft replaces the one before it. */
  at: number;
  /** What the badge says in `stampsAt` — usually the step number. */
  label?: string;
  /** Frame its matching words light up. Defaults to `at + 8`. */
  lockAt?: number;
};

const tokenize = (s: string) =>
  s.replace(/\.\.\./g, "…").match(/[\w'’-]+|[^\s\w]/g) ?? [];
const norm = (t: string) => t.toLowerCase();
const isPunct = (t: string) => !/\w/.test(t);

/** Index pairs (a, b) on one longest common subsequence of two token lists. */
const lcsPairs = (a: string[], b: string[]): [number, number][] => {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        norm(a[i]) === norm(b[j])
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (norm(a[i]) === norm(b[j])) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return pairs;
};

/** Tokens grouped into layout units, so punctuation never wraps away from its word. */
const unitsOf = (tokens: string[]) => {
  const units: number[][] = [];
  tokens.forEach((t, i) => {
    if (isPunct(t) && units.length > 0 && t !== "—") units[units.length - 1].push(i);
    else units.push([i]);
  });
  return units;
};

/**
 * One sentence developing in place rather than being typed: every draft is the
 * whole sentence, the next draft replaces it where it stands, and the words
 * that already agree with a reference light up as they lock in. Words that do
 * not agree yet stay grey and blurred, and the blur lifts draft by draft — the
 * picture of a parallel, coarse-to-fine text generator (diffusion LMs,
 * next-scale models, iterative refinement).
 *
 * `TokenStream` and `Terminal` produce text left to right; that is the
 * opposite claim. `WordErrors` flips single words of a fixed transcript; here
 * the whole line, its length included, is allowed to change on every step.
 * Agreement is computed (longest common subsequence against `reference`), not
 * hand-marked, so the lit words are honest for whatever drafts are passed.
 *
 * `stampsAt` puts, above every word of the last draft, the label of the draft
 * it first appeared in. They pop in step order, not reading order — the
 * scattered pattern is the proof that nothing was written left to right.
 */
export const RefineText: React.FC<{
  drafts: RefineDraft[];
  /** What counts as right. Usually the human reference or the final draft. */
  reference: string;
  size?: number;
  width?: number | string;
  /** Blur in px on a non-matching word of the first draft; lifts to 0 by the last. */
  blur?: number;
  /** Frames one draft takes to replace the previous. */
  swap?: number;
  stampsAt?: number;
  stampEvery?: number;
  lineHeight?: number;
  align?: "left" | "center";
  accent?: string;
  color?: string;
  style?: React.CSSProperties;
}> = ({
  drafts,
  reference,
  size = 52,
  width = "100%",
  blur = 3,
  swap = 10,
  stampsAt,
  stampEvery = 10,
  lineHeight = 1.5,
  align = "left",
  accent = C.neon,
  color = C.white,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ref = tokenize(reference);
  const toks = drafts.map((d) => tokenize(d.text));
  const last = toks.length - 1;

  // First draft each word of the last draft appears in, aligned by LCS.
  const firstSeen = toks[last].map(() => last);
  for (let d = last; d >= 0; d--) {
    for (const [, j] of lcsPairs(toks[d], toks[last])) firstSeen[j] = d;
  }
  const order = [...new Set(firstSeen)].sort((a, b) => a - b);

  const longest = toks.reduce((best, t, i) => (t.join(" ").length > toks[best].join(" ").length ? i : best), 0);

  const renderDraft = (d: number, live: boolean) => {
    const tokens = toks[d];
    const hit = new Set(lcsPairs(tokens, ref).map(([i]) => i));
    const lockAt = drafts[d].lockAt ?? drafts[d].at + 8;
    const lock = interpolate(frame, [lockAt, lockAt + 12], [0, 1], { ...clamp, easing: EASE });
    const progress = last === 0 ? 1 : d / last;
    const fog = blur * (1 - progress);

    return (
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: align === "center" ? "center" : "flex-start",
          rowGap: 0,
          fontFamily: F.bold,
          fontSize: size,
          lineHeight,
          visibility: live ? "visible" : "hidden",
        }}
      >
        {unitsOf(tokens).map((unit, u) => (
          <span key={u} style={{ display: "inline-flex", marginRight: size * 0.28 }}>
            {unit.map((i) => {
              const t = tokens[i];
              const ok = hit.has(i);
              const lit = ok ? lock : 0;
              const stampRank = order.indexOf(firstSeen[i]);
              const stamp =
                stampsAt !== undefined && d === last
                  ? interpolate(frame, [stampsAt + stampRank * stampEvery, stampsAt + stampRank * stampEvery + 8], [0, 1], { ...clamp, easing: EASE })
                  : 0;
              return (
                <span
                  key={i}
                  style={{
                    position: "relative",
                    color: ok ? (isPunct(t) ? accent : color) : C.gray,
                    opacity: ok ? 1 : 0.62,
                    filter: !ok && fog > 0.05 ? `blur(${fog}px)` : undefined,
                    textShadow: lit > 0 ? textGlow(accent, 0.35 * lit) : "none",
                  }}
                >
                  {t}
                  {ok && !isPunct(t) && lit > 0 ? (
                    <span
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: size * 0.12,
                        height: Math.max(3, size * 0.06),
                        borderRadius: 2,
                        background: accent,
                        boxShadow: `0 0 10px ${accent}`,
                        scale: `${lit} 1`,
                        transformOrigin: "left center",
                      }}
                    />
                  ) : null}
                  {stamp > 0 ? (
                    <span
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -size * 0.38,
                        translate: `-50% ${(1 - stamp) * 8}px`,
                        opacity: stamp,
                        fontFamily: F.mono,
                        fontSize: size * 0.34,
                        lineHeight: 1,
                        padding: `${size * 0.05}px ${size * 0.12}px`,
                        borderRadius: 6,
                        color: C.bgDeep,
                        background: accent,
                        boxShadow: `0 0 12px ${accent}88`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {drafts[firstSeen[i]].label ?? firstSeen[i] + 1}
                    </span>
                  ) : null}
                </span>
              );
            })}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div style={{ position: "relative", width, ...style }}>
      {/* The longest draft, invisible, sizes the box so a shorter one never
          collapses the layout under the next. */}
      {renderDraft(longest, false)}
      {drafts.map((d, i) => {
        const next = drafts[i + 1]?.at;
        const fadeIn = interpolate(frame, [d.at, d.at + swap], [0, 1], { ...clamp, easing: EASE });
        const fadeOut = next === undefined ? 1 : interpolate(frame, [next, next + swap], [1, 0], clamp);
        const opacity = Math.min(fadeIn, fadeOut);
        if (opacity <= 0) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              opacity,
              filter: fadeIn < 1 ? `blur(${(1 - fadeIn) * 6}px)` : undefined,
            }}
          >
            {renderDraft(i, true)}
          </div>
        );
      })}
    </div>
  );
};
