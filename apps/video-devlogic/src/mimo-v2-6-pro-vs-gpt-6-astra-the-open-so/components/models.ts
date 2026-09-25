import type { DuelEntry } from "../../shared/ScoreDuel";
import type { ScorecardColumn, ScorecardRow } from "../../shared/Scorecard";
import { C } from "../../shared/theme";

/** One hue per model for the whole film, so no chart needs a legend twice.
 * MiMo owns the channel neon (it is the subject), GPT 6 Astra the amber
 * "other corner", Claude Opus 5 — the third party that only appears as a
 * reference line — the cool violet. */
export type Model = { label: string; short: string; accent: string; tag: string };

export const MIMO: Model = { label: "MiMo-V2.6-Pro", short: "MiMo", accent: C.neon, tag: "open weights" };
export const FLASH: Model = { label: "MiMo Flash", short: "Flash", accent: C.teal, tag: "open weights" };
export const ASTRA: Model = { label: "GPT 6 Astra", short: "Astra", accent: C.qwen, tag: "closed" };
export const OPUS: Model = { label: "Claude Opus 5", short: "Opus 5", accent: C.minimax, tag: "closed" };

/** Duel row for a model. `null` — no published result. */
export const entry = (
  m: Model,
  value: number | null,
  at: number,
  display?: string,
): DuelEntry => ({ label: m.label, value, display, accent: m.accent, tag: m.tag, at });

export const COLUMNS: [ScorecardColumn, ScorecardColumn] = [
  { label: MIMO.short, accent: MIMO.accent },
  { label: ASTRA.short, accent: ASTRA.accent },
];

/** Every head-to-head in the published scorecard where MiMo has a figure,
 * grouped by round. CyberGym is kept as a win because the narration calls it
 * one; the dash in Astra's column is the honest caveat. */
export const HEAD_TO_HEAD: Omit<ScorecardRow, "at" | "verdictAt">[] = [
  { label: "DeepSWE", sub: "v1.1", a: "71.9", b: "74.0", verdict: "loss" },
  { label: "MiMo Code Bench", a: "63.2", b: "61.4", verdict: "win" },
  { label: "GDPVal", sub: "2.1 · Elo", a: "1,673", b: "1,542", verdict: "win" },
  { label: "Automation Bench", sub: "v1.0.6", a: "53.1", b: "52.0", verdict: "win" },
  { label: "Agent's Last Exam", a: "31.6", b: "34.2", verdict: "loss" },
  { label: "Terminal Bench", sub: "4.0", a: "34.9", b: "59.6", verdict: "loss" },
  { label: "Terminal Bench", sub: "2.1", a: "89.9", b: "89.9", verdict: "tie" },
  { label: "MiMo Visual Coding", a: "72.3", b: "82.2", verdict: "loss" },
  { label: "CyberGym", a: "94.0", b: null, verdict: "win" },
  { label: "ExploitGym", a: "17.8", b: "42.4", verdict: "loss" },
];
