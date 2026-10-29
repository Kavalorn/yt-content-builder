import type React from "react";
import * as A1 from "./scenes/Act1Weekend";
import * as A2 from "./scenes/Act2Graveyard";
import * as A3 from "./scenes/Act3WaitingTrap";
import * as A4 from "./scenes/Act4HalfLife";
import * as A5 from "./scenes/Act5Architecture";
import * as A6 from "./scenes/Act6Foundation";
import * as A7 from "./scenes/Act7JustInTime";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of the voice-over, base_assets/yt-video-71. */
export const AUDIO_DURATION = 489.45;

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
 * Every boundary sits on a sentence start, and act boundaries are the chunk
 * boundaries of the recording, so cuts land between phrases rather than over
 * them. Act 1 (0–66.6 s) is the retention gate — CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The weekend you lost ──────────────────────────────
  { id: "WeekendBuild", start: 0, end: 19.04, Component: A1.WeekendBuild },
  { id: "Tuesday", start: 19.04, end: 30.84, Component: A1.Tuesday },
  { id: "MooresLaw", start: 30.84, end: 40.78, Component: A1.MooresLaw },
  { id: "RedQueen", start: 40.78, end: 49.56, Component: A1.RedQueen },
  { id: "Diverge", start: 49.56, end: 57.82, Component: A1.Diverge },
  { id: "NinetyPercent", start: 57.82, end: 66.59, Component: A1.NinetyPercent },

  // ── Act 2 · The graveyard of future-proof skills ──────────────
  { id: "Graveyard", start: 66.59, end: 75.55, Component: A2.Graveyard },
  { id: "MagicPhrases", start: 75.55, end: 95.63, Component: A2.MagicPhrases },
  { id: "NodeGraphs", start: 95.63, end: 117.45, Component: A2.NodeGraphs },
  { id: "Compression", start: 117.45, end: 130.17, Component: A2.Compression },
  { id: "Consumables", start: 130.17, end: 144.06, Component: A2.Consumables },

  // ── Act 3 · The waiting trap ──────────────────────────────────
  { id: "JustWait", start: 144.06, end: 163.42, Component: A3.JustWait },
  { id: "PastShifts", start: 163.42, end: 186.62, Component: A3.PastShifts },
  { id: "TwoPaths", start: 186.62, end: 198.0, Component: A3.TwoPaths },
  { id: "ButtonsMoved", start: 198.0, end: 208.68, Component: A3.ButtonsMoved },
  { id: "Principles", start: 208.68, end: 224.08, Component: A3.Principles },

  // ── Act 4 · Knowledge half-life and bucket one ────────────────
  { id: "Balance", start: 224.08, end: 232.06, Component: A4.Balance },
  { id: "Lindy", start: 232.06, end: 246.6, Component: A4.Lindy },
  { id: "ThreeBuckets", start: 246.6, end: 256.14, Component: A4.ThreeBuckets },
  { id: "SafeToIgnore", start: 256.14, end: 271.76, Component: A4.SafeToIgnore },
  { id: "FastFood", start: 271.76, end: 288.51, Component: A4.FastFood },

  // ── Act 5 · Bucket two: architecture ──────────────────────────
  { id: "BucketTwo", start: 288.51, end: 298.17, Component: A5.BucketTwo },
  { id: "UnderTheHood", start: 298.17, end: 311.05, Component: A5.UnderTheHood },
  { id: "TwoPlusTwo", start: 311.05, end: 319.83, Component: A5.TwoPlusTwo },
  { id: "QualityGate", start: 319.83, end: 335.41, Component: A5.QualityGate },
  { id: "ComputePhysics", start: 335.41, end: 352.77, Component: A5.ComputePhysics },
  { id: "ToolsSwap", start: 352.77, end: 358.46, Component: A5.ToolsSwap },

  // ── Act 6 · Bucket three: the foundation ──────────────────────
  { id: "BucketThree", start: 358.46, end: 363.82, Component: A6.BucketThree },
  { id: "Paradox", start: 363.82, end: 372.06, Component: A6.Paradox },
  { id: "Bottleneck", start: 372.06, end: 384.46, Component: A6.Bottleneck },
  { id: "OneSecond", start: 384.46, end: 391.06, Component: A6.OneSecond },
  { id: "ExpertSees", start: 391.06, end: 405.02, Component: A6.ExpertSees },
  { id: "Multiplier", start: 405.02, end: 429.13, Component: A6.Multiplier },

  // ── Act 7 · Just-in-Time ──────────────────────────────────────
  { id: "OffTheTreadmill", start: 429.13, end: 435.09, Component: A7.OffTheTreadmill },
  { id: "JustInCase", start: 435.09, end: 444.11, Component: A7.JustInCase },
  { id: "JustInTime", start: 444.11, end: 462.03, Component: A7.JustInTime },
  { id: "Marathon", start: 462.03, end: 476.53, Component: A7.Marathon },
  { id: "YourHeadstone", start: 476.53, end: AUDIO_DURATION, Component: A7.YourHeadstone },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
