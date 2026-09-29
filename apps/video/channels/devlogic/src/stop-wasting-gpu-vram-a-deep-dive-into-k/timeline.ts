import type React from "react";
import * as A1 from "./scenes/Act1WhyItSlows";
import * as A2 from "./scenes/Act2Attention";
import * as A3 from "./scenes/Act3TheCache";
import * as A4 from "./scenes/Act4MemoryBill";
import * as A5 from "./scenes/Act5Architectures";
import * as A6 from "./scenes/Act6PagedAttention";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/stop-wasting-gpu-vram-a-deep-dive-into-k-voice.wav */
export const AUDIO_DURATION = 448.2;

/** End card, after the narration stops. The music fade lands on it. */
export const OUTRO_DURATION = 7;
export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;

export const sec = (s: number) => Math.round(s * FPS);

/** Scene components receive their absolute start time so every inner beat can
 * be keyed straight off the voice-over timestamps. */
export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/** Seconds measured from the scene's own start → frames. */
export const off = (t: number) => Math.round(t * FPS);

/** Absolute VO timestamp → frame, relative to a scene start. */
export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * Act boundaries are the chunk boundaries of the recording and cannot move.
 * Every scene boundary inside an act sits on the start of a sentence, so a cut
 * lands in the gap between phrases rather than across one.
 *
 * Act 1 is the retention gate (CLAUDE.md rule 4): it opens on the failure the
 * viewer has felt — a long document making the model crawl — before any term
 * from the title is defined.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Why generation slows down ─────────────────────────
  { id: "Hook", start: 0, end: 9.66, Component: A1.Hook },
  { id: "OneTokenAtATime", start: 9.66, end: 20.46, Component: A1.OneTokenAtATime },
  { id: "HiddenMath", start: 20.46, end: 39.94, Component: A1.HiddenMath },
  { id: "ThousandWords", start: 39.94, end: 55.4, Component: A1.ThousandWords },
  { id: "EnterTheCache", start: 55.4, end: 67.56, Component: A1.EnterTheCache },
  { id: "Roadmap", start: 67.56, end: 77.47, Component: A1.Roadmap },

  // ── Act 2 · Self attention, refreshed ─────────────────────────
  { id: "Refresher", start: 77.47, end: 86.73, Component: A2.Refresher },
  { id: "ThreeVectors", start: 86.73, end: 97.75, Component: A2.ThreeVectors },
  { id: "FilingCabinet", start: 97.75, end: 108.67, Component: A2.FilingCabinet },
  { id: "AttentionScores", start: 108.67, end: 130.69, Component: A2.AttentionScores },
  { id: "FromScratch", start: 130.69, end: 144.79, Component: A2.FromScratch },
  { id: "NeverChange", start: 144.79, end: 158.86, Component: A2.NeverChange },

  // ── Act 3 · The KV cache itself ───────────────────────────────
  { id: "WhyNotSaveThem", start: 158.86, end: 171.9, Component: A3.WhyNotSaveThem },
  { id: "PrefillPhase", start: 171.9, end: 185.94, Component: A3.PrefillPhase },
  { id: "IntoVram", start: 185.94, end: 194.42, Component: A3.IntoVram },
  { id: "DecodeStep", start: 194.42, end: 212.76, Component: A3.DecodeStep },
  { id: "QuadraticToLinear", start: 212.76, end: 227.98, Component: A3.QuadraticToLinear },

  // ── Act 4 · The memory bill ───────────────────────────────────
  { id: "NoFreeLunch", start: 227.98, end: 237.76, Component: A4.NoFreeLunch },
  { id: "CostPerToken", start: 237.76, end: 254.8, Component: A4.CostPerToken },
  { id: "MultiplyItOut", start: 254.8, end: 265.68, Component: A4.MultiplyItOut },
  { id: "BiggerThanWeights", start: 265.68, end: 280.14, Component: A4.BiggerThanWeights },
  { id: "Subscribe", start: 280.14, end: 290.7, Component: A4.Subscribe },
  { id: "MemoryIsTheProblem", start: 290.7, end: 298.65, Component: A4.MemoryIsTheProblem },

  // ── Act 5 · MHA → MQA → GQA ───────────────────────────────────
  { id: "RethinkAttention", start: 298.65, end: 305.19, Component: A5.RethinkAttention },
  { id: "MultiHead", start: 305.19, end: 319.75, Component: A5.MultiHead },
  { id: "MultiQuery", start: 319.75, end: 337.35, Component: A5.MultiQuery },
  { id: "MqaCost", start: 337.35, end: 345.91, Component: A5.MqaCost },
  { id: "GroupedQuery", start: 345.91, end: 361.39, Component: A5.GroupedQuery },
  { id: "GqaPayoff", start: 361.39, end: 372.12, Component: A5.GqaPayoff },

  // ── Act 6 · Paged attention and the close ─────────────────────
  { id: "OnTheHardware", start: 372.12, end: 380.92, Component: A6.OnTheHardware },
  { id: "Contiguous", start: 380.92, end: 391.1, Component: A6.Contiguous },
  { id: "Fragmented", start: 391.1, end: 398.34, Component: A6.Fragmented },
  { id: "PagedAttention", start: 398.34, end: 413.02, Component: A6.PagedAttention },
  { id: "PagesOnDemand", start: 413.02, end: 429.16, Component: A6.PagesOnDemand },
  { id: "WrapUp", start: 429.16, end: AUDIO_DURATION, Component: A6.WrapUp },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
