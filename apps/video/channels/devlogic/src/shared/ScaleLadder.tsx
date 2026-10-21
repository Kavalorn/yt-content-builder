import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow, mixHex } from "./theme";

/**
 * A coarse-to-fine hierarchy of discrete codes, drawn as a ladder: a tiny top
 * rung (a handful of codes for the whole input), each rung below longer, the
 * bottom rung one code per token. This is the shape of multiscale residual
 * VQ (next-scale prediction, VAR, NCM): a generator writes it top down, one
 * whole rung per step, every code of a rung at once.
 *
 * `StrideStack` is its nearest neighbour and the wrong one here: its rows all
 * span the same width because they are the same stretch of input, shortened
 * by a stride — nothing is generated and no code has an identity. Here every
 * cell is a codebook entry with its own tint, rungs light in one beat
 * (`fillAt` / `fillEvery`), and the probes the hierarchy is famous for are
 * built in: `frozen` locks the top rungs, `regenAt` redraws everything under
 * them with new codes (tinted `regenColor` for good), `swap` replaces a few
 * codes on one rung. `bracket` names a range of rungs ("concept", "plot").
 */
export const ScaleLadder: React.FC<{
  /** Codes per rung, coarsest first. */
  rungs: number[];
  /** Largest cell side; cells shrink so the widest rung fits `width`. */
  cell?: number;
  width?: number;
  rungHeight?: number;
  gap?: number;
  rowGap?: number;
  /** Frame the top rung lands. Omit to show the ladder already built. */
  fillAt?: number;
  fillEvery?: number;
  /** Per-rung landing frames; overrides `fillAt` / `fillEvery`. */
  rungAt?: number[];
  /** Top rungs held fixed — a lock sits at the end of each. */
  frozen?: number;
  frozenAt?: number;
  /** Frame the unfrozen rungs start being redrawn with new codes. */
  regenAt?: number;
  regenEvery?: number;
  regenColor?: string;
  swap?: { rung: number; cells: number[]; at: number; color?: string };
  /** Rungs outlined from `focusAt`; the rest dim. */
  focus?: number[];
  focusAt?: number;
  labels?: (string | null)[];
  labelsAt?: number;
  labelWidth?: number;
  bracket?: { from: number; to: number; label: string; at: number; color?: string };
  /** One word per bottom-rung cell, drawn under it and wired to it. */
  tokens?: string[];
  tokensAt?: number;
  /** Print code ids inside cells wide enough to hold them. */
  codes?: boolean;
  accent?: string;
  seed?: string;
  style?: React.CSSProperties;
}> = ({
  rungs,
  cell = 64,
  width = 1400,
  rungHeight,
  gap = 6,
  rowGap = 12,
  fillAt,
  fillEvery = 20,
  rungAt,
  frozen = 0,
  frozenAt = 0,
  regenAt,
  regenEvery = 6,
  regenColor = C.qwen,
  swap,
  focus,
  focusAt = 0,
  labels,
  labelsAt = 0,
  labelWidth = 150,
  bracket,
  tokens,
  tokensAt = 0,
  codes = true,
  accent = C.neon,
  seed = "ladder",
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const widest = Math.max(...rungs);
  const cw = Math.min(cell, (width - (widest - 1) * gap) / widest);
  const rh = rungHeight ?? Math.max(10, Math.min(cw, 64));
  const rowW = (n: number) => n * cw + (n - 1) * gap;
  const ladderW = rowW(widest);
  const lockW = frozen > 0 ? rh + 24 : 0;
  const leftW = labels ? labelWidth : 0;
  const bracketW = bracket ? 220 : 0;
  const totalH = rungs.length * rh + (rungs.length - 1) * rowGap;
  const rowY = (r: number) => r * (rh + rowGap);
  const focused = focus !== undefined && frame >= focusAt;
  const tokenH = tokens ? 70 : 0;

  return (
    <div
      style={{
        position: "relative",
        width: leftW + ladderW + lockW + bracketW,
        height: totalH + tokenH,
        ...style,
      }}
    >
      {rungs.map((n, r) => {
        const at = rungAt?.[r] ?? (fillAt === undefined ? undefined : fillAt + r * fillEvery);
        const land = at === undefined ? 1 : interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
        const flash = at === undefined ? 0 : interpolate(frame, [at, at + 4, at + 22], [0, 1, 0], clamp);
        const isFrozen = r < frozen;
        const regenStart = regenAt === undefined || isFrozen ? undefined : regenAt + (r - frozen) * regenEvery;
        const regen = regenStart === undefined ? 0 : interpolate(frame, [regenStart, regenStart + 8], [0, 1], clamp);
        const regenFlash = regenStart === undefined ? 0 : interpolate(frame, [regenStart, regenStart + 3, regenStart + 18], [0, 1, 0], clamp);
        const dim = focused && !focus.includes(r) ? 0.3 : 1;
        const x0 = leftW + (ladderW - rowW(n)) / 2;
        const label = labels?.[r];
        const labelP = interpolate(frame, [labelsAt + r * 4, labelsAt + r * 4 + 12], [0, 1], { ...clamp, easing: EASE });
        const lockP = interpolate(frame, [frozenAt + r * 4, frozenAt + r * 4 + 12], [0, 1], { ...clamp, easing: EASE });

        return (
          <React.Fragment key={r}>
            {label ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: rowY(r),
                  width: labelWidth - 20,
                  height: rh,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  fontFamily: F.mono,
                  fontSize: Math.min(22, rh * 0.8),
                  color: C.gray,
                  opacity: labelP * land * dim,
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            ) : null}
            <div
              style={{
                position: "absolute",
                left: x0,
                top: rowY(r),
                width: rowW(n),
                height: rh,
                display: "flex",
                gap,
                opacity: land * dim,
                scale: `${0.4 + 0.6 * land} 1`,
                transformOrigin: "center center",
              }}
            >
              {new Array(n).fill(0).map((_, c) => {
                const swapped = swap && swap.rung === r && swap.cells.includes(c) ? interpolate(frame, [swap.at, swap.at + 6], [0, 1], clamp) : 0;
                const swapFlash = swap && swap.rung === r && swap.cells.includes(c) ? interpolate(frame, [swap.at, swap.at + 3, swap.at + 26], [0, 1, 0.35], clamp) : 0;
                const generation = (regen >= 0.5 ? 1 : 0) + (swapped >= 0.5 ? 2 : 0);
                const id = Math.floor(random(`${seed}-${r}-${c}-${generation}`) * 4096);
                const shade = 0.25 + 0.75 * random(`${seed}-shade-${r}-${c}-${generation}`);
                const base = mixHex(C.teal, accent, shade);
                const tint = swapped >= 0.5 ? (swap?.color ?? C.danger) : regen >= 0.5 ? mixHex(base, regenColor, 0.75) : base;
                const hot = Math.max(flash, regenFlash, swapFlash);
                return (
                  <div
                    key={c}
                    style={{
                      width: cw,
                      height: rh,
                      borderRadius: Math.min(8, cw * 0.22),
                      background: `${tint}${hot > 0.05 ? "ee" : "aa"}`,
                      border: `1px solid ${tint}`,
                      boxShadow: hot > 0.05 ? glow(tint, 0.6 + hot) : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.mono,
                      fontSize: Math.min(cw * 0.26, rh * 0.42),
                      color: C.bgDeep,
                      overflow: "hidden",
                    }}
                  >
                    {codes && cw >= 54 ? id : null}
                  </div>
                );
              })}
            </div>
            {isFrozen && lockP > 0 ? (
              <div
                style={{
                  position: "absolute",
                  left: leftW + ladderW + 16,
                  top: rowY(r),
                  height: rh,
                  display: "flex",
                  alignItems: "center",
                  opacity: lockP,
                }}
              >
                <Icon name="lock" size={Math.min(rh * 0.9, 34)} color={accent} />
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      {bracket
        ? (() => {
            const p = interpolate(frame, [bracket.at, bracket.at + 14], [0, 1], { ...clamp, easing: EASE });
            const col = bracket.color ?? accent;
            const top = rowY(bracket.from);
            const h = rowY(bracket.to) + rh - top;
            const bx = leftW + ladderW + lockW + 24;
            return (
              <div style={{ position: "absolute", left: bx, top, height: h, opacity: p, display: "flex", alignItems: "center" }}>
                <div
                  style={{
                    width: 14,
                    height: h,
                    borderTop: `3px solid ${col}`,
                    borderBottom: `3px solid ${col}`,
                    borderRight: `3px solid ${col}`,
                    borderRadius: "0 8px 8px 0",
                    boxShadow: glow(col, 0.4),
                    scale: `1 ${p}`,
                  }}
                />
                <div
                  style={{
                    marginLeft: 16,
                    fontFamily: F.bold,
                    fontSize: 30,
                    color: col,
                    whiteSpace: "nowrap",
                    translate: `${(1 - p) * 12}px 0px`,
                  }}
                >
                  {bracket.label}
                </div>
              </div>
            );
          })()
        : null}

      {tokens
        ? (() => {
            const n = rungs[rungs.length - 1];
            const x0 = leftW + (ladderW - rowW(n)) / 2;
            const y = totalH;
            return tokens.slice(0, n).map((t, i) => {
              const p = interpolate(frame, [tokensAt + i * 2, tokensAt + i * 2 + 12], [0, 1], { ...clamp, easing: EASE });
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: x0 + i * (cw + gap),
                    top: y,
                    width: cw,
                    height: tokenH,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    opacity: p,
                  }}
                >
                  <div style={{ width: 2, height: 22, background: `${C.teal}aa` }} />
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: F.bold,
                      fontSize: Math.min(24, cw * 0.3),
                      color: C.white,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t}
                  </div>
                </div>
              );
            });
          })()
        : null}
    </div>
  );
};
