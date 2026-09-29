import type React from "react";
import * as A1 from "./scenes/Act1MemoryWall";
import * as A2 from "./scenes/Act2LoRA";
import * as A3 from "./scenes/Act3DoRA";
import * as A4 from "./scenes/Act4DoRAResults";
import * as A5 from "./scenes/Act5Warmup";
import * as A6 from "./scenes/Act6PiSSA";
import * as A7 from "./scenes/Act7CloudEconomics";
import * as A8 from "./scenes/Act8Ceiling";
import * as A9 from "./scenes/Act9GaLore";
import * as A10 from "./scenes/Act10SubspaceSwitching";
import * as A11 from "./scenes/Act11VeRA";
import * as A12 from "./scenes/Act12Choose";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-22/yt-video-22.wav */
export const AUDIO_DURATION = 771.94;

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
 * Scene boundaries follow the sentence timings given in the prompt; act
 * boundaries follow the audio chunk boundaries and are fixed. Every boundary
 * sits on a sentence start, so cuts land in the gaps between phrases rather
 * than over them.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The memory wall ──────────────────────────────────────
  { id: "ColdOpen", start: 0, end: 4.3, Component: A1.ColdOpen },
  { id: "TheGap", start: 4.3, end: 15.1, Component: A1.TheGap },
  { id: "FullFineTuning", start: 15.1, end: 32.24, Component: A1.FullFineTuning },
  { id: "GradientsAndStates", start: 32.24, end: 48.24, Component: A1.GradientsAndStates },
  { id: "AdamWCulprit", start: 48.24, end: 69.5, Component: A1.AdamWCulprit },
  { id: "PeftIntro", start: 69.5, end: 78.59, Component: A1.PeftIntro },

  // ── Act 2 · LoRA ──────────────────────────────────────────────────
  { id: "LoRAIntro", start: 78.59, end: 86.25, Component: A2.LoRAIntro },
  { id: "LowRankHypothesis", start: 86.25, end: 92.35, Component: A2.LowRankHypothesis },
  { id: "InjectMatrices", start: 92.35, end: 105.87, Component: A2.InjectMatrices },
  { id: "RankSixteen", start: 105.87, end: 120.67, Component: A2.RankSixteen },
  { id: "AccuracyDrop", start: 120.67, end: 139.53, Component: A2.AccuracyDrop },
  { id: "CoupledUpdate", start: 139.53, end: 155.39, Component: A2.CoupledUpdate },

  // ── Act 3 · DoRA ──────────────────────────────────────────────────
  { id: "DoRAIntro", start: 156.14, end: 164.82, Component: A3.DoRAIntro },
  { id: "MagnitudeDirection", start: 164.82, end: 176.66, Component: A3.MagnitudeDirection },
  { id: "FullFreedom", start: 176.66, end: 189.8, Component: A3.FullFreedom },
  { id: "SameMatrixProduct", start: 189.8, end: 197.24, Component: A3.SameMatrixProduct },
  { id: "DoRADecomposition", start: 197.24, end: 204.16, Component: A3.DoRADecomposition },
  { id: "Unlinked", start: 204.16, end: 222.76, Component: A3.Unlinked },

  // ── Act 4 · DoRA results ──────────────────────────────────────────
  { id: "ResultsMassive", start: 223.51, end: 228.19, Component: A4.ResultsMassive },
  { id: "GapCutInHalf", start: 228.19, end: 236.81, Component: A4.GapCutInHalf },
  { id: "ReasoningBenchmarks", start: 236.81, end: 252.03, Component: A4.ReasoningBenchmarks },
  { id: "VectorNormOverhead", start: 252.03, end: 264.13, Component: A4.VectorNormOverhead },
  { id: "TenPercentVram", start: 264.13, end: 269.69, Component: A4.TenPercentVram },
  { id: "DoRAVerdict", start: 269.69, end: 285.99, Component: A4.DoRAVerdict },

  // ── Act 5 · The warmup problem ──────────────────────────────────────
  { id: "WarmupInit", start: 286.74, end: 305.82, Component: A5.WarmupInit },
  { id: "ZeroOutput", start: 305.82, end: 312.58, Component: A5.ZeroOutput },
  { id: "StartingBlind", start: 312.58, end: 325.76, Component: A5.StartingBlind },
  { id: "LrSchedules", start: 325.76, end: 334.54, Component: A5.LrSchedules },
  { id: "WastedCycles", start: 334.54, end: 341.3, Component: A5.WastedCycles },

  // ── Act 6 · PiSSA ─────────────────────────────────────────────────
  { id: "PiSSAIntro", start: 342.05, end: 350.85, Component: A6.PiSSAIntro },
  { id: "OverhaulsInit", start: 350.85, end: 358.27, Component: A6.OverhaulsInit },
  { id: "SVDExtraction", start: 358.27, end: 373.73, Component: A6.SVDExtraction },
  { id: "InitAdapters", start: 373.73, end: 382.81, Component: A6.InitAdapters },
  { id: "OptimalPath", start: 382.81, end: 391.53, Component: A6.OptimalPath },
  { id: "PiSSAVerdict", start: 391.53, end: 406.05, Component: A6.PiSSAVerdict },

  // ── Act 7 · Cloud economics ───────────────────────────────────────
  { id: "CloudValue", start: 406.8, end: 413.08, Component: A7.CloudValue },
  { id: "HourlyBilling", start: 413.08, end: 418.88, Component: A7.HourlyBilling },
  { id: "SlashingBills", start: 418.88, end: 434.42, Component: A7.SlashingBills },
  { id: "QLoRASynergy", start: 434.42, end: 445.06, Component: A7.QLoRASynergy },
  { id: "QuantizationError", start: 445.06, end: 456.68, Component: A7.QuantizationError },
  { id: "ResidualPrecision", start: 456.68, end: 469.2, Component: A7.ResidualPrecision },

  // ── Act 8 · The adapter ceiling ───────────────────────────────────
  { id: "BothAdapterBased", start: 469.95, end: 479.53, Component: A8.BothAdapterBased },
  { id: "FormatAndTone", start: 479.53, end: 489.77, Component: A8.FormatAndTone },
  { id: "NewDomainQuestions", start: 489.77, end: 503.27, Component: A8.NewDomainQuestions },
  { id: "IntrinsicRankHigh", start: 503.27, end: 511.31, Component: A8.IntrinsicRankHigh },
  { id: "CapacityCollapse", start: 511.31, end: 522.97, Component: A8.CapacityCollapse },
  { id: "NeedFullUpdate", start: 522.97, end: 528.67, Component: A8.NeedFullUpdate },

  // ── Act 9 · GaLore ────────────────────────────────────────────────
  { id: "GaLoreIntro", start: 529.42, end: 540.18, Component: A9.GaLoreIntro },
  { id: "UpdatesAllParams", start: 540.18, end: 547.68, Component: A9.UpdatesAllParams },
  { id: "InterceptGradient", start: 547.68, end: 555.02, Component: A9.InterceptGradient },
  { id: "ProjectToSubspace", start: 555.02, end: 562.52, Component: A9.ProjectToSubspace },
  { id: "OptimizeInSubspace", start: 562.52, end: 568.98, Component: A9.OptimizeInSubspace },
  { id: "ProjectBack", start: 568.98, end: 582.94, Component: A9.ProjectBack },

  // ── Act 10 · Subspace switching ───────────────────────────────────
  { id: "SubspaceSwitchIntro", start: 583.69, end: 592.37, Component: A10.SubspaceSwitchIntro },
  { id: "RecalcSVD", start: 592.37, end: 599.83, Component: A10.RecalcSVD },
  { id: "FullRankTrajectory", start: 599.83, end: 611.37, Component: A10.FullRankTrajectory },
  { id: "IndependentDevs", start: 611.37, end: 623.39, Component: A10.IndependentDevs },
  { id: "SpeedTradeoff", start: 623.39, end: 630.91, Component: A10.SpeedTradeoff },
  { id: "MoreSteps", start: 630.91, end: 645.05, Component: A10.MoreSteps },

  // ── Act 11 · VeRA ─────────────────────────────────────────────────
  { id: "ExtremeConstraints", start: 645.8, end: 655.04, Component: A11.ExtremeConstraints },
  { id: "SeventyBModel", start: 655.04, end: 668.42, Component: A11.SeventyBModel },
  { id: "SharedFrozenPair", start: 668.42, end: 683.08, Component: A11.SharedFrozenPair },
  { id: "ScalingVectors", start: 683.08, end: 689.2, Component: A11.ScalingVectors },
  { id: "TwoMillionParams", start: 689.2, end: 697.5, Component: A11.TwoMillionParams },
  { id: "VeRATradeoff", start: 697.5, end: 710.03, Component: A11.VeRATradeoff },

  // ── Act 12 · Choosing a method ────────────────────────────────────
  { id: "HowToChoose", start: 710.78, end: 714.64, Component: A12.HowToChoose },
  { id: "DoRAForPrecision", start: 714.64, end: 727.36, Component: A12.DoRAForPrecision },
  { id: "DoRARecap", start: 727.36, end: 732.02, Component: A12.DoRARecap },
  { id: "PiSSAForBudget", start: 732.02, end: 740.26, Component: A12.PiSSAForBudget },
  { id: "GaLoreForDomainShift", start: 740.26, end: 750.74, Component: A12.GaLoreForDomainShift },
  { id: "Close", start: 750.74, end: AUDIO_DURATION, Component: A12.Close },

  // ── End card ──────────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
