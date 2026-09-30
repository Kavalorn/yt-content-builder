import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Benchmark";
import * as A3 from "./scenes/Act3Price";
import * as A4 from "./scenes/Act4Everywhere";
import * as A5 from "./scenes/Act5Caveats";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of the voice-over, public/audio/gpt-6-1-sol-beats-gpt-6-sol-by-6-4-point-voice.wav */
export const AUDIO_DURATION = 368.57;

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
 * Scene boundaries sit on sentence starts from the narration, and act
 * boundaries on the chunk boundaries of the recording, so cuts land in the
 * gaps between phrases rather than over them.
 *
 * Act 1 (0–70s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Six point four ────────────────────────────────────
  { id: "SixPointFour", start: 0, end: 9.12, Component: A1.SixPointFour },
  { id: "TheDial", start: 9.12, end: 29.1, Component: A1.TheDial },
  { id: "RealCodebases", start: 29.1, end: 37.26, Component: A1.RealCodebases },
  { id: "SecondNumber", start: 37.26, end: 47.12, Component: A1.SecondNumber },
  { id: "NotEvenOver", start: 47.12, end: 58.64, Component: A1.NotEvenOver },
  { id: "HowOften", start: 58.64, end: 69.95, Component: A1.HowOften },

  // ── Act 2 · The benchmark and the wording ─────────────────────
  { id: "TheTest", start: 69.95, end: 86.87, Component: A2.TheTest },
  { id: "ExactWording", start: 86.87, end: 100.79, Component: A2.ExactWording },
  { id: "PointsNotPercent", start: 100.79, end: 113.17, Component: A2.PointsNotPercent },
  { id: "EffortDial", start: 113.17, end: 124.21, Component: A2.EffortDial },
  { id: "ClearsCeiling", start: 124.21, end: 133.23, Component: A2.ClearsCeiling },
  { id: "TheModelItself", start: 133.23, end: 140.22, Component: A2.TheModelItself },

  // ── Act 3 · One fifth of the price ────────────────────────────
  { id: "SecondClaim", start: 140.22, end: 150.52, Component: A3.SecondClaim },
  { id: "CarefulHeadline", start: 150.52, end: 162.54, Component: A3.CarefulHeadline },
  { id: "PriceSheet", start: 162.54, end: 174.54, Component: A3.PriceSheet },
  { id: "CachedInput", start: 174.54, end: 189.42, Component: A3.CachedInput },
  { id: "AgentResends", start: 189.42, end: 203.16, Component: A3.AgentResends },
  { id: "Subscribe", start: 203.16, end: 213.28, Component: A3.Subscribe },

  // ── Act 4 · Everywhere else OpenAI tested ─────────────────────
  { id: "EverywhereElse", start: 213.28, end: 217.96, Component: A4.EverywhereElse },
  { id: "OSWorld", start: 217.96, end: 236.84, Component: A4.OSWorld },
  { id: "AutomationBench", start: 236.84, end: 252.68, Component: A4.AutomationBench },
  { id: "ScienceCost", start: 252.68, end: 271.66, Component: A4.ScienceCost },
  { id: "HonestPart", start: 271.66, end: 282.38, Component: A4.HonestPart },
  { id: "Factuality", start: 282.38, end: 294.01, Component: A4.Factuality },

  // ── Act 5 · Caveats and the takeaway ──────────────────────────
  { id: "SelfReported", start: 294.01, end: 310.45, Component: A5.SelfReported },
  { id: "NotSideBySide", start: 310.45, end: 319.89, Component: A5.NotSideBySide },
  { id: "WarningLabel", start: 319.89, end: 330.85, Component: A5.WarningLabel },
  { id: "WhereToUse", start: 330.85, end: 351.39, Component: A5.WhereToUse },
  { id: "Takeaway", start: 351.39, end: 363.31, Component: A5.Takeaway },
  { id: "TwoGaps", start: 363.31, end: AUDIO_DURATION, Component: A5.TwoGaps },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
