import type React from "react";
import * as A1 from "./scenes/Act1TheWall";
import * as A2 from "./scenes/Act2TheBlock";
import * as A3 from "./scenes/Act3Training";
import * as A4 from "./scenes/Act4Sparsity";
import * as A5 from "./scenes/Act5TheModel";
import * as A6 from "./scenes/Act6Silicon";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/the-end-of-gpus-why-1-58-bit-ai-is-the-f-voice.wav */
export const AUDIO_DURATION = 636.5;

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
 * Every scene boundary inside an act sits on the start of a sentence, so cuts
 * land in the gaps between phrases rather than over them.
 *
 * The first act is the retention gate (CLAUDE.md rule 4): the parameter
 * staircase, the bill it runs up, and the memory wall are all on screen before
 * the format is even named.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The wall ──────────────────────────────────────────
  { id: "Growth", start: 0, end: 19.18, Component: A1.Growth },
  { id: "TheBill", start: 19.18, end: 29.28, Component: A1.TheBill },
  { id: "Precision", start: 29.28, end: 41.72, Component: A1.Precision },
  { id: "TheMemoryWall", start: 41.72, end: 59.84, Component: A1.TheMemoryWall },
  { id: "BitNetArrives", start: 59.84, end: 82.44, Component: A1.BitNetArrives },
  { id: "WhyOnePointFiveEight", start: 82.44, end: 107.87, Component: A1.WhyOnePointFiveEight },

  // ── Act 2 · Rebuilding the block ──────────────────────────────
  { id: "BitLinearSwap", start: 107.87, end: 134.39, Component: A2.BitLinearSwap },
  { id: "NoBias", start: 134.39, end: 153.43, Component: A2.NoBias },
  { id: "W158A8", start: 153.43, end: 164.33, Component: A2.W158A8 },
  { id: "ZeroIsAFilter", start: 164.33, end: 187.77, Component: A2.ZeroIsAFilter },
  { id: "AddOrSubtract", start: 187.77, end: 213.9, Component: A2.AddOrSubtract },

  // ── Act 3 · Training the impossible ───────────────────────────
  { id: "TheStep", start: 213.9, end: 229.54, Component: A3.TheStep },
  { id: "TrainingHalts", start: 229.54, end: 237.0, Component: A3.TrainingHalts },
  { id: "StraightThrough", start: 237.0, end: 250.02, Component: A3.StraightThrough },
  { id: "TheSubstitution", start: 250.02, end: 271.48, Component: A3.TheSubstitution },
  { id: "HackToProof", start: 271.48, end: 294.36, Component: A3.HackToProof },
  { id: "VarianceHeld", start: 294.36, end: 309.36, Component: A3.VarianceHeld },

  // ── Act 4 · Sparsity ──────────────────────────────────────────
  { id: "DenseByDefault", start: 309.36, end: 330.66, Component: A4.DenseByDefault },
  { id: "SquaredRelu", start: 330.66, end: 347.52, Component: A4.SquaredRelu },
  { id: "TopKSparse", start: 347.52, end: 362.86, Component: A4.TopKSparse },
  { id: "TheThreshold", start: 362.86, end: 380.4, Component: A4.TheThreshold },
  { id: "EightyPercentSkipped", start: 380.4, end: 395.56, Component: A4.EightyPercentSkipped },
  { id: "HybridA48", start: 395.56, end: 413.43, Component: A4.HybridA48 },

  // ── Act 5 · The model that shipped ────────────────────────────
  { id: "TwoBFourT", start: 413.43, end: 431.61, Component: A5.TwoBFourT },
  { id: "FourTrillionTokens", start: 431.61, end: 440.85, Component: A5.FourTrillionTokens },
  { id: "Benchmarks", start: 440.85, end: 463.97, Component: A5.Benchmarks },
  { id: "Gsm8k", start: 463.97, end: 476.59, Component: A5.Gsm8k },
  { id: "NoDegradation", start: 476.59, end: 486.79, Component: A5.NoDegradation },
  { id: "DeploymentCost", start: 486.79, end: 512.26, Component: A5.DeploymentCost },

  // ── Act 6 · The silicon ───────────────────────────────────────
  { id: "MacBlocks", start: 512.26, end: 535.34, Component: A6.MacBlocks },
  { id: "CpuRebirth", start: 535.34, end: 566.4, Component: A6.CpuRebirth },
  { id: "EdgeAi", start: 566.4, end: 579.04, Component: A6.EdgeAi },
  { id: "AsicPim", start: 579.04, end: 606.06, Component: A6.AsicPim },
  { id: "EnergyCrisis", start: 606.06, end: 613.28, Component: A6.EnergyCrisis },
  { id: "Close", start: 613.28, end: AUDIO_DURATION, Component: A6.Close },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
