import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * Text getting into a field, and whether any keys were pressed to put it there.
 *
 * `mode="keys"`: one cap per character, each going down and back up on its
 * own frame while the field fills one letter at a time — the keydown/keyup
 * pairs a page sees from a person. `mode="paste"`: the field goes from empty
 * to full on a single frame and the caps never move, so the `keydown ×0`
 * counter under them is the tell.
 *
 * Why not `Terminal` / `ChatUI` drafts: those type text to show *what* is
 * written. Here the keyboard is the subject — the caps and the count are what
 * the viewer compares, the word itself is incidental.
 */
export const Keystrokes: React.FC<{
  text: string;
  mode?: "keys" | "paste";
  /** Frame of the first key (or of the paste). */
  typeAt?: number;
  /** Frames between keys when `times` is not given. */
  every?: number;
  /** Explicit frame per character; overrides `typeAt` / `every`. */
  times?: number[];
  label?: string;
  placeholder?: string;
  /** Shows `<counter> ×n` under the caps; `null` hides it. */
  counter?: string | null;
  caps?: boolean;
  cap?: number;
  width?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  mode = "keys",
  typeAt = 20,
  every = 8,
  times,
  label,
  placeholder = "",
  counter = "keydown",
  caps = true,
  cap = 96,
  width = 900,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const chars = text.split("");
  const at = chars.map((_, i) => times?.[i] ?? typeAt + i * every);
  const paste = mode === "paste";
  const typed = paste ? (frame >= typeAt ? chars.length : 0) : at.filter((f) => frame >= f).length;
  const keysDown = paste ? 0 : typed;
  const hold = Math.max(3, Math.min(8, Math.round(every * 0.6)));
  const pasteFlash = paste
    ? interpolate(frame, [typeAt, typeAt + 18], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }) * (frame >= typeAt ? 1 : 0)
    : 0;
  const caretOn = Math.floor(frame / 15) % 2 === 0;
  const fieldH = 116;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 34,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      <div style={{ width, display: "flex", flexDirection: "column", gap: 12 }}>
        {label ? (
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 1 }}>{label}</div>
        ) : null}
        <div
          style={{
            height: fieldH,
            borderRadius: 18,
            background: C.bgDeep,
            border: `2px solid ${typed > 0 ? accent : C.panel}`,
            boxShadow: pasteFlash > 0 ? glow(accent, pasteFlash * 1.4) : "none",
            display: "flex",
            alignItems: "center",
            padding: "0 34px",
            fontFamily: F.mono,
            fontSize: 58,
            color: C.white,
          }}
        >
          {typed > 0 ? (
            <span>{chars.slice(0, typed).join("")}</span>
          ) : (
            <span style={{ color: `${C.gray}77` }}>{placeholder}</span>
          )}
          <span
            style={{
              width: 4,
              height: 62,
              marginLeft: 6,
              background: accent,
              opacity: caretOn ? 1 : 0,
            }}
          />
        </div>
      </div>

      {caps ? (
        <div style={{ display: "flex", gap: 16 }}>
          {chars.map((ch, i) => {
            const down = paste
              ? 0
              : interpolate(frame, [at[i], at[i] + 2, at[i] + hold, at[i] + hold + 3], [0, 1, 1, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
            const done = !paste && frame >= at[i];
            return (
              <div
                key={i}
                style={{
                  width: cap,
                  height: cap,
                  borderRadius: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: cap * 0.42,
                  color: down > 0.5 ? C.bgDeep : done ? C.white : C.gray,
                  background: down > 0.5 ? accent : C.panel,
                  border: `2px solid ${done ? `${accent}AA` : `${C.gray}33`}`,
                  boxShadow: down > 0.5 ? glow(accent, 1) : `0 ${8 - down * 6}px 0 ${C.bgDeep}`,
                  translate: `0px ${down * 7}px`,
                  opacity: paste ? 0.35 : 1,
                }}
              >
                {ch === " " ? "␣" : ch.toUpperCase()}
              </div>
            );
          })}
        </div>
      ) : null}

      {counter !== null ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 32,
            color: keysDown > 0 ? accent : paste && typed > 0 ? C.danger : C.gray,
          }}
        >
          {counter} ×{keysDown}
        </div>
      ) : null}
    </div>
  );
};
