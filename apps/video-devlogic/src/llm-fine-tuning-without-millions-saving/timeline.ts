import type React from "react";
import * as A1 from "./scenes/Act1Misconception";
import * as A2 from "./scenes/Act2VramMath";
import * as A3 from "./scenes/Act3Peft";
import * as A4 from "./scenes/Act4Qlora";
import * as A5 from "./scenes/Act5Variants";
import * as A6 from "./scenes/Act6Grpo";
import * as A7 from "./scenes/Act7Unsloth";
import * as A8 from "./scenes/Act8DataEngineering";
import * as A9 from "./scenes/Act9CloudCosts";
import * as A10 from "./scenes/Act10MultiAdapter";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-21's narration track. */
export const AUDIO_DURATION = 840.84;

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
 * Scene boundaries sit on the sentence starts given in the brief, and act
 * boundaries follow the chunk timings the narration was recorded from.
 * Act 1 (0.58–89.71s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · RAG vs. fine-tuning ──────────────────────────────
  { id: "Hook", start: 0.58, end: 12.96, Component: A1.Hook },
  { id: "NextTokenPredictor", start: 12.96, end: 24.06, Component: A1.NextTokenPredictor },
  { id: "StrugglesAndNeed", start: 24.06, end: 38.74, Component: A1.StrugglesAndNeed },
  { id: "MisconceptionRag", start: 38.74, end: 60.28, Component: A1.MisconceptionRag },
  { id: "PromptVsFinetune", start: 60.28, end: 68.96, Component: A1.PromptVsFinetune },
  { id: "ForgettingAndLock", start: 68.96, end: 89.71, Component: A1.ForgettingAndLock },

  // ── Act 2 · The VRAM math ─────────────────────────────────────
  { id: "TitleFootprint", start: 89.71, end: 108.03, Component: A2.TitleFootprint },
  { id: "Fp16Storage", start: 108.03, end: 129.83, Component: A2.Fp16Storage },
  { id: "QuantizationBars", start: 129.83, end: 148.27, Component: A2.QuantizationBars },
  { id: "OptimizerBottleneck", start: 148.27, end: 161.37, Component: A2.OptimizerBottleneck },
  { id: "Fp32Overhead", start: 161.37, end: 172.15, Component: A2.Fp32Overhead },
  { id: "Collapse", start: 172.15, end: 180.06, Component: A2.Collapse },

  // ── Act 3 · PEFT and LoRA ─────────────────────────────────────
  { id: "MemoryWallToPeft", start: 180.06, end: 196.38, Component: A3.MemoryWallToPeft },
  { id: "LoraCornerstone", start: 196.38, end: 209.74, Component: A3.LoraCornerstone },
  { id: "LoraMechanism", start: 209.74, end: 232.7, Component: A3.LoraMechanism },
  { id: "TrainableFootprint", start: 232.7, end: 244.56, Component: A3.TrainableFootprint },
  { id: "MergeZeroLatency", start: 244.56, end: 254.96, Component: A3.MergeZeroLatency },

  // ── Act 4 · QLoRA ─────────────────────────────────────────────
  { id: "TitleBrokeBarrier", start: 254.96, end: 269.56, Component: A4.TitleBrokeBarrier },
  { id: "ThreeInnovationsNf4", start: 269.56, end: 281.56, Component: A4.ThreeInnovationsNf4 },
  { id: "DoubleQuant", start: 281.56, end: 290.38, Component: A4.DoubleQuant },
  { id: "PagedOptimizers", start: 290.38, end: 302.48, Component: A4.PagedOptimizers },
  { id: "RealWorldImpact", start: 302.48, end: 314.42, Component: A4.RealWorldImpact },
  { id: "ConsumerCards", start: 314.42, end: 336.34, Component: A4.ConsumerCards },

  // ── Act 5 · LoRA variants ─────────────────────────────────────
  { id: "IntroLimitation", start: 336.34, end: 358.32, Component: A5.IntroLimitation },
  { id: "Dora", start: 358.32, end: 379.78, Component: A5.Dora },
  { id: "Pissa", start: 379.78, end: 403.04, Component: A5.Pissa },
  { id: "Galore", start: 403.04, end: 416.32, Component: A5.Galore },
  { id: "Vera", start: 416.32, end: 428.96, Component: A5.Vera },

  // ── Act 6 · GRPO and reasoning distillation ──────────────────
  { id: "TitleAndSftRl", start: 428.96, end: 451.44, Component: A6.TitleAndSftRl },
  { id: "PpoToGrpo", start: 451.44, end: 466.98, Component: A6.PpoToGrpo },
  { id: "GroupSampling", start: 466.98, end: 477.84, Component: A6.GroupSampling },
  { id: "RewardRules", start: 477.84, end: 492.06, Component: A6.RewardRules },
  { id: "MemorySavings", start: 492.06, end: 512.03, Component: A6.MemorySavings },

  // ── Act 7 · Unsloth ───────────────────────────────────────────
  { id: "TitleStack", start: 512.03, end: 527.71, Component: A7.TitleStack },
  { id: "TritonKernels", start: 527.71, end: 547.97, Component: A7.TritonKernels },
  { id: "SpeedGains", start: 547.97, end: 560.53, Component: A7.SpeedGains },
  { id: "VramDrop", start: 560.53, end: 573.27, Component: A7.VramDrop },
  { id: "ExactPrecision", start: 573.27, end: 585.5, Component: A7.ExactPrecision },

  // ── Act 8 · Data engineering ──────────────────────────────────
  { id: "TitleQualityOverVolume", start: 585.5, end: 599.18, Component: A8.TitleQualityOverVolume },
  { id: "Lima", start: 599.18, end: 612.08, Component: A8.Lima },
  { id: "Alpagasus", start: 612.08, end: 629.68, Component: A8.Alpagasus },
  { id: "FormatsAlpacaShareGpt", start: 629.68, end: 645.66, Component: A8.FormatsAlpacaShareGpt },
  { id: "ChatMlFormat", start: 645.66, end: 654.54, Component: A8.ChatMlFormat },
  { id: "ReasoningFormat", start: 654.54, end: 662.49, Component: A8.ReasoningFormat },

  // ── Act 9 · Cloud economics ───────────────────────────────────
  { id: "TitleCheapClouds", start: 662.49, end: 676.65, Component: A9.TitleCheapClouds },
  { id: "GpuPriceList", start: 676.65, end: 700.35, Component: A9.GpuPriceList },
  { id: "AccessibleCost8B", start: 700.35, end: 715.99, Component: A9.AccessibleCost8B },
  { id: "Cost70B", start: 715.99, end: 725.99, Component: A9.Cost70B },
  { id: "IterationBudget", start: 725.99, end: 737.95, Component: A9.IterationBudget },
  { id: "RealBudget", start: 737.95, end: 748.2, Component: A9.RealBudget },

  // ── Act 10 · Multi-adapter serving and close ─────────────────
  { id: "TitleB2bScenario", start: 748.2, end: 765.86, Component: A10.TitleB2bScenario },
  { id: "NaiveCost", start: 765.86, end: 781.36, Component: A10.NaiveCost },
  { id: "SolutionBaseAdapters", start: 781.36, end: 796.02, Component: A10.SolutionBaseAdapters },
  { id: "SwapAndHost", start: 796.02, end: 814.32, Component: A10.SwapAndHost },
  { id: "IsolationAndPrecision", start: 814.32, end: 829.44, Component: A10.IsolationAndPrecision },
  { id: "Recap", start: 829.44, end: AUDIO_DURATION, Component: A10.Recap },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
