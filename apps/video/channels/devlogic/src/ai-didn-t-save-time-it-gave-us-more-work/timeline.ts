import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2SampleOfOne";
import * as A3 from "./scenes/Act3Berkeley";
import * as A4 from "./scenes/Act4OutOfHours";
import * as A5 from "./scenes/Act5Jellyfish";
import * as A6 from "./scenes/Act6BrainFry";
import * as A7 from "./scenes/Act7Metr";
import * as A8 from "./scenes/Act8Governor";
import * as A9 from "./scenes/Act9Limits";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/ai-didn-t-save-time-it-gave-us-more-work-voice.wav */
export const AUDIO_DURATION = 758.78;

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
 * Every boundary sits on a sentence start of the narration, so cuts land in
 * the gaps between phrases. Act boundaries are the audio's chunk boundaries;
 * the short silence between two acts belongs to the scene before it.
 *
 * Act 1 (0–74s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Where the saved time went ─────────────────────────
  { id: "TimeDrain", start: 0, end: 9.82, Component: A1.TimeDrain },
  { id: "NotInYourHead", start: 9.82, end: 16.26, Component: A1.NotInYourHead },
  { id: "ThreeSignals", start: 16.26, end: 33.02, Component: A1.ThreeSignals },
  { id: "SixSources", start: 33.02, end: 62.06, Component: A1.SixSources },
  { id: "BrokenExperiment", start: 62.06, end: 73.95, Component: A1.BrokenExperiment },

  // ── Act 2 · The sample of one ─────────────────────────────────
  { id: "SampleOfOne", start: 73.95, end: 87.69, Component: A2.SampleOfOne },
  { id: "ContribHistory", start: 87.69, end: 113.17, Component: A2.ContribHistory },
  { id: "TwentyTwentySix", start: 113.17, end: 127.85, Component: A2.TwentyTwentySix },
  { id: "HeavyDays", start: 127.85, end: 137.07, Component: A2.HeavyDays },
  { id: "MoreOfIt", start: 137.07, end: 156.37, Component: A2.MoreOfIt },
  { id: "CheapCode", start: 156.37, end: 169.34, Component: A2.CheapCode },

  // ── Act 3 · Berkeley: three ways work intensifies ─────────────
  { id: "OneEngineer", start: 169.34, end: 187.52, Component: A3.OneEngineer },
  { id: "NoMandate", start: 187.52, end: 199.14, Component: A3.NoMandate },
  { id: "WiderJob", start: 199.14, end: 208.86, Component: A3.WiderJob },
  { id: "PausesGone", start: 208.86, end: 220.1, Component: A3.PausesGone },
  { id: "ParallelThreads", start: 220.1, end: 229.52, Component: A3.ParallelThreads },
  { id: "Momentum", start: 229.52, end: 245.5, Component: A3.Momentum },
  { id: "TheLoop", start: 245.5, end: 255.75, Component: A3.TheLoop },

  // ── Act 4 · Work leaking out of hours ─────────────────────────
  { id: "Timestamps", start: 255.75, end: 263.61, Component: A4.Timestamps },
  { id: "MultitudesData", start: 263.61, end: 285.49, Component: A4.MultitudesData },
  { id: "PeateQuote", start: 285.49, end: 309.39, Component: A4.PeateQuote },
  { id: "EmptyDays", start: 309.39, end: 335.15, Component: A4.EmptyDays },
  { id: "GapsFilled", start: 335.15, end: 341.54, Component: A4.GapsFilled },

  // ── Act 5 · Harvard × Jellyfish: code vs done ─────────────────
  { id: "JellyfishData", start: 341.54, end: 364.32, Component: A5.JellyfishData },
  { id: "CodeVsDone", start: 364.32, end: 388.6, Component: A5.CodeVsDone },
  { id: "AroundTheCode", start: 388.6, end: 401.28, Component: A5.AroundTheCode },
  { id: "ReviewQueue", start: 401.28, end: 417.5, Component: A5.ReviewQueue },
  { id: "BottleneckMoved", start: 417.5, end: 424.91, Component: A5.BottleneckMoved },

  // ── Act 6 · BCG: AI brain fry ─────────────────────────────────
  { id: "OversightCost", start: 424.91, end: 450.81, Component: A6.OversightCost },
  { id: "Fog", start: 450.81, end: 465.33, Component: A6.Fog },
  { id: "ToolCliff", start: 465.33, end: 471.27, Component: A6.ToolCliff },
  { id: "BedardQuote", start: 471.27, end: 482.99, Component: A6.BedardQuote },
  { id: "QuitIntent", start: 482.99, end: 501.52, Component: A6.QuitIntent },

  // ── Act 7 · METR: the experiment that broke ───────────────────
  { id: "BackToTheLab", start: 501.52, end: 522.1, Component: A7.BackToTheLab },
  { id: "NineteenPercent", start: 522.1, end: 529.58, Component: A7.NineteenPercent },
  { id: "FellApart", start: 529.58, end: 555.56, Component: A7.FellApart },
  { id: "TwoHours", start: 555.56, end: 564.68, Component: A7.TwoHours },
  { id: "NoStopwatch", start: 564.68, end: 583.4, Component: A7.NoStopwatch },
  { id: "WrongQuestion", start: 583.4, end: 596.91, Component: A7.WrongQuestion },

  // ── Act 8 · Khare: the governor came off ──────────────────────
  { id: "FasterButTired", start: 596.91, end: 619.23, Component: A8.FasterButTired },
  { id: "SixProblems", start: 619.23, end: 642.25, Component: A8.SixProblems },
  { id: "SecondBill", start: 642.25, end: 658.77, Component: A8.SecondBill },
  { id: "Governor", start: 658.77, end: 676.35, Component: A8.Governor },
  { id: "RubberStamps", start: 676.35, end: 681.9, Component: A8.RubberStamps },

  // ── Act 9 · Rebuild the limits ────────────────────────────────
  { id: "RebuildLimits", start: 681.9, end: 705.54, Component: A9.RebuildLimits },
  { id: "OneAssistant", start: 705.54, end: 716.24, Component: A9.OneAssistant },
  { id: "AiPractice", start: 716.24, end: 728.08, Component: A9.AiPractice },
  { id: "ManagersMatter", start: 728.08, end: 738.9, Component: A9.ManagersMatter },
  { id: "SixTogether", start: 738.9, end: 751.92, Component: A9.SixTogether },
  { id: "KnowWhenToStop", start: 751.92, end: AUDIO_DURATION, Component: A9.KnowWhenToStop },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
