import React from "react";
import { ShiftBars, type ShiftRow } from "../../shared/ShiftBars";
import { C } from "../../shared/theme";
import { GeminiMark, InitialMark, MicrosoftMark, MistralMark } from "./marks";

export type FleursKey = "small" | "microsoft" | "mini" | "gemini" | "scribe" | "gpt" | "whisper";

/** FLEURS, macro-average WER over the 45 languages all seven support.
 * value = language given, to = language auto-detected. Mistral's chart. */
const ROWS: Record<FleursKey, Omit<ShiftRow, "at" | "shiftAt" | "focusAt" | "revealAt">> = {
  small: { label: "Voxtral Small", sub: "Transcribe 3 · Mistral", mark: <MistralMark />, value: 4.0, to: 4.1, accent: C.neon },
  microsoft: {
    label: "AI Transcribe 2",
    sub: "Microsoft",
    mark: <MicrosoftMark />,
    value: 4.0,
    to: 4.1,
    accent: C.qwen,
    redacted: true,
  },
  mini: { label: "Voxtral Mini", sub: "Transcribe 3 · Mistral", mark: <MistralMark />, value: 4.5, to: 4.6, accent: C.teal, dim: true },
  gemini: { label: "Gemini 3.5 Transcribe", sub: "Google", mark: <GeminiMark />, value: 4.5, to: 6.1, accent: C.gray },
  scribe: { label: "Scribe v2", sub: "ElevenLabs", mark: <InitialMark letter="E" />, value: 4.9, to: 4.9, accent: C.gray },
  gpt: { label: "GPT Transcribe", sub: "OpenAI", mark: <InitialMark letter="G" />, value: 5.6, to: 6.3, accent: C.gray, dim: true },
  whisper: { label: "Whisper large-v3", sub: "OpenAI", mark: <InitialMark letter="W" />, value: 14.9, to: 16.0, accent: C.gray },
};

const ORDER: FleursKey[] = ["small", "microsoft", "mini", "gemini", "scribe", "gpt", "whisper"];

/**
 * Mistral's main FLEURS chart, as this film keeps returning to it: act 1
 * teases two rows of it, act 2 reads it, act 4 comes back to row two. One
 * definition, so the bar the viewer learned in act 2 is the bar that gets its
 * name in act 4.
 */
export const FleursBoard: React.FC<{
  keys?: FleursKey[];
  at?: Partial<Record<FleursKey, number>>;
  shiftAt?: number;
  shift?: Partial<Record<FleursKey, number>>;
  focus?: Partial<Record<FleursKey, number>>;
  delta?: Partial<Record<FleursKey, { label: string; color?: string }>>;
  accent?: Partial<Record<FleursKey, string>>;
  /** Override a row's default dimming — Mini is a side row until act 5 makes it the subject. */
  dim?: Partial<Record<FleursKey, boolean>>;
  revealAt?: number;
  max?: number;
  ticks?: number[];
  title?: string;
  sub?: string;
  width?: number;
  rowHeight?: number;
  rowGap?: number;
  delay?: number;
}> = ({
  keys = ORDER,
  at = {},
  shiftAt,
  shift = {},
  focus = {},
  delta = {},
  accent = {},
  dim = {},
  revealAt,
  max = 16,
  ticks = [0, 5, 10, 15],
  title = "FLEURS",
  sub = "word error rate · 45 languages · lower is better",
  width = 1700,
  rowHeight = 56,
  rowGap = 22,
  delay = 0,
}) => {
  const rows: ShiftRow[] = keys.map((k, i) => ({
    ...ROWS[k],
    accent: accent[k] ?? ROWS[k].accent,
    dim: dim[k] ?? ROWS[k].dim,
    at: at[k] ?? delay + i * 6,
    shiftAt: shift[k],
    focusAt: focus[k],
    revealAt: k === "microsoft" ? revealAt : undefined,
    delta: delta[k]?.label,
    deltaColor: delta[k]?.color,
  }));

  return (
    <ShiftBars
      rows={rows}
      max={max}
      ticks={ticks}
      unit="%"
      title={title}
      sub={sub}
      states={["language given", "language guessed"]}
      shiftAt={shiftAt}
      width={width}
      rowHeight={rowHeight}
      rowGap={rowGap}
      labelWidth={500}
      delay={delay}
    />
  );
};
