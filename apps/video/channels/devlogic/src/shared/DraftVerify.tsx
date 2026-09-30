import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Speculative decoding as it happens: a small drafter proposes `k` tokens in
 * one go, the main model checks them in one pass, the accepted run drops into
 * the output and the first rejected one is replaced by the main model's own
 * token. Each entry in `rounds` is one such cycle.
 *
 * `TokenStream` shows a sequence growing one token per step, which is exactly
 * the cost this trick removes; `FlowChain` shows a pipeline, not a wager that
 * is sometimes lost. Here the draft row, the verdict under each draft, and the
 * committed output are three separate rows, so "several tokens per step, and
 * nothing wrong gets through" is visible rather than said.
 */
export const DraftVerify: React.FC<{
  rounds: { accept: number }[];
  k?: number;
  /** The committed text, token by token. */
  words: string[];
  /** Shown on drafts that get rejected. */
  misses?: string[];
  draftLabel?: string;
  verifyLabel?: string;
  outputLabel?: string;
  at?: number;
  every?: number;
  width?: number;
  chip?: number;
  accent?: string;
  draftColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  rounds,
  k = 4,
  words,
  misses = ["it", "the", "so", "a"],
  draftLabel = "drafter",
  verifyLabel = "main model",
  outputLabel = "output",
  at = 20,
  every = 60,
  width = 1560,
  chip = 128,
  accent = C.neon,
  draftColor = C.minimax,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const labelW = 280;
  const gap = 14;
  const rowH = 70;
  const head = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const r = Math.max(0, Math.min(rounds.length - 1, Math.floor((frame - at) / every)));
  const local = frame - at - r * every;
  const started = frame >= at;

  // Tokens committed before round i: accepted ones plus the main model's fix.
  const gained = rounds.map((x) => x.accept + (x.accept < k ? 1 : 0));
  const before = gained.slice(0, r).reduce((s, v) => s + v, 0);
  const { accept } = rounds[r];
  // The last round never hands over, so its `local` keeps growing and every
  // ramp below simply stays at its end value: drafts gone, output complete.
  const commitP = interpolate(local, [every * 0.66, every * 0.82], [0, 1], { ...clamp, easing: EASE });
  const committed = started ? before + (commitP > 0 ? gained[r] : 0) : 0;

  const draftIn = (i: number) => interpolate(local, [i * 3, i * 3 + 8], [0, 1], { ...clamp, easing: EASE });
  const checkIn = (i: number) => interpolate(local, [every * 0.3 + i * 5, every * 0.3 + i * 5 + 6], [0, 1], clamp);
  const draftFade = started ? 1 - commitP : 0;
  const fixes = new Set(
    rounds.flatMap((x, ri) => (x.accept < k ? [gained.slice(0, ri).reduce((s, v) => s + v, 0) + x.accept] : [])),
  );

  const row = (y: number, label: string, color: string, children: React.ReactNode) => (
    <div style={{ position: "absolute", left: 0, top: y, width, height: rowH, display: "flex", alignItems: "center" }}>
      <div
        style={{
          width: labelW,
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 2,
          textTransform: "uppercase",
          color,
        }}
      >
        {label}
      </div>
      <div style={{ position: "relative", flex: 1, height: rowH }}>{children}</div>
    </div>
  );

  const tokenBox = (text: string, color: string, kind: "draft" | "solid" | "fix", extra: React.CSSProperties = {}) => (
    <div
      style={{
        width: chip,
        height: rowH - 8,
        borderRadius: 12,
        boxSizing: "border-box",
        border: kind === "draft" ? `2px dashed ${color}` : `2px solid ${color}`,
        background: kind === "solid" ? `${color}33` : kind === "fix" ? `${C.white}14` : `${color}14`,
        boxShadow: kind === "draft" ? "none" : glow(color, 0.4),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.mono,
        fontSize: 28,
        color: C.white,
        ...extra,
      }}
    >
      {text}
    </div>
  );

  const visibleOut = Math.floor((width - labelW) / (chip + gap));
  const outStart = Math.max(0, committed - visibleOut);

  return (
    <div style={{ position: "relative", width, height: rowH * 3 + 90, opacity: head, ...style }}>
      {row(
        0,
        draftLabel,
        draftColor,
        Array.from({ length: k }, (_, i) => {
          const ok = i < accept;
          const text = ok ? words[before + i] ?? "" : misses[(before + i) % misses.length];
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * (chip + gap),
                top: 4,
                opacity: started ? draftIn(i) * draftFade : 0,
                translate: `0px ${(1 - draftIn(i)) * -16}px`,
              }}
            >
              {tokenBox(text, draftColor, "draft")}
            </div>
          );
        }),
      )}
      {row(
        rowH + 45,
        verifyLabel,
        C.white,
        Array.from({ length: k }, (_, i) => {
          const ok = i < accept;
          const skipped = i > accept;
          const c = checkIn(i);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * (chip + gap),
                top: 4,
                width: chip,
                height: rowH - 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 40,
                color: ok ? accent : skipped ? C.gray : C.danger,
                opacity: started ? c * draftFade : 0,
              }}
            >
              {ok ? "✓" : skipped ? "–" : "✗"}
            </div>
          );
        }),
      )}
      {row(
        rowH * 2 + 90,
        outputLabel,
        accent,
        Array.from({ length: committed - outStart }, (_, j) => {
          const idx = outStart + j;
          const isFix = fixes.has(idx);
          const e = idx >= before ? commitP : 1;
          return (
            <div
              key={idx}
              style={{
                position: "absolute",
                left: j * (chip + gap),
                top: 4,
                opacity: e,
                translate: `0px ${(1 - e) * -24}px`,
              }}
            >
              {tokenBox(words[idx] ?? "", isFix ? C.white : accent, isFix ? "fix" : "solid")}
            </div>
          );
        }),
      )}
    </div>
  );
};
