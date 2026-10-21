import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";
import { DIFF } from "./palette";

const JUNK = ["the", "a", "of", "and", "is", "it", "to", "at", "zero", "water", "degrees", "."];

/**
 * Diffusion decoding as slots: every slot starts masked and every pass
 * redraws all of them at once — a row-wide sweep per pass, with a counter.
 * Slots settle on `revealAt`; `corrupt` swaps settled words for junk, the
 * look of a diffusion model given too few passes.
 */
export const DiffusionRow: React.FC<{
  tokens: string[];
  revealAt: number[];
  passAt?: number;
  passEvery?: number;
  passes?: number;
  counter?: boolean;
  corrupt?: { at: number; tokens: (string | null)[] };
  size?: number;
  slot?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  tokens,
  revealAt,
  passAt = 0,
  passEvery = 8,
  passes = 128,
  counter = true,
  corrupt,
  size = 46,
  slot = 150,
  accent = DIFF,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const pass = Math.max(0, Math.min(passes, Math.floor((frame - passAt) / passEvery) + 1));
  const inPass = frame >= passAt ? (frame - passAt) % passEvery : passEvery;
  // A steady row-wide glow while passes run, with a small kick on each one —
  // every slot lights together, which is the whole point, without strobing.
  const sweep = frame >= passAt && pass < passes ? 0.45 + 0.2 * interpolate(inPass, [0, 1, passEvery], [0, 1, 0], clamp) : 0;
  const corruptP = corrupt ? interpolate(frame, [corrupt.at, corrupt.at + 10], [0, 1], clamp) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18, ...style }}>
      <div style={{ display: "flex", gap: 16 }}>
        {tokens.map((t, i) => {
          const settled = frame >= revealAt[i];
          const junk = corrupt && corruptP > 0.5 ? corrupt.tokens[i] : null;
          const shown = junk ?? (settled ? t.trim() : frame >= passAt ? JUNK[Math.floor(random(`dr-${i}-${pass}`) * JUNK.length)] : "");
          const settle = interpolate(frame, [revealAt[i], revealAt[i] + 10], [0, 1], { ...clamp, easing: EASE });
          const masked = !settled && !junk;
          return (
            <div
              key={i}
              style={{
                minWidth: slot,
                height: size * 2,
                padding: "0 22px",
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: size,
                whiteSpace: "pre",
                color: junk ? C.danger : masked ? `${C.gray}aa` : C.white,
                background: junk ? `${C.danger}1c` : masked ? `${accent}10` : C.panel,
                border: `2px ${masked ? "dashed" : "solid"} ${junk ? C.danger : `${accent}${masked ? "66" : "aa"}`}`,
                boxShadow: sweep > 0.05 ? glow(accent, 0.9 * sweep) : "none",
                filter: masked ? "blur(1.5px)" : undefined,
                opacity: masked ? 0.85 : 0.6 + 0.4 * settle,
              }}
            >
              {shown}
            </div>
          );
        })}
      </div>
      {counter ? (
        <div style={{ fontFamily: F.mono, fontSize: 28, color: accent, opacity: frame >= passAt ? 1 : 0, letterSpacing: 1 }}>
          pass {pass} / {passes} · every slot, every pass
        </div>
      ) : null}
    </div>
  );
};
