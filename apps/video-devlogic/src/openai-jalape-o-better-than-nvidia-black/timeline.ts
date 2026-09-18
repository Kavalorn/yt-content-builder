import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2WhatIsJalapeno";
import * as A3 from "./scenes/Act3Benchmarks";
import * as A4 from "./scenes/Act4PowerEfficiency";
import * as A5 from "./scenes/Act5Latency";
import * as A6 from "./scenes/Act6Architecture";
import * as A7 from "./scenes/Act7AiDesigned";
import * as A8 from "./scenes/Act8Broadcom";
import * as A9 from "./scenes/Act9FinePrint";
import * as A10 from "./scenes/Act10StillNvidia";
import * as A11 from "./scenes/Act11Roadmap";
import * as A12 from "./scenes/Act12Close";

export const FPS = 30;
/** Full length of base_assets/yt-video-24 narration. */
export const AUDIO_DURATION = 1085.51;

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
 * Scene boundaries sit on sentence starts from the recorded narration, so
 * cuts land in the gaps between phrases rather than over them. Act
 * boundaries are fixed by the chunk boundaries of the actual audio.
 *
 * Act 1 (0–91.59s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The story of one company ────────────────────────────
  { id: "NvidiaKingdom", start: 0, end: 20.84, Component: A1.NvidiaKingdom },
  { id: "TheQuestion", start: 20.84, end: 30.3, Component: A1.TheQuestion },
  { id: "EnterJalapeno", start: 30.3, end: 46.1, Component: A1.EnterJalapeno },
  { id: "SemiAnalysisReport", start: 46.1, end: 64.88, Component: A1.SemiAnalysisReport },
  { id: "WhatWeWillExplore", start: 64.88, end: 80.74, Component: A1.WhatWeWillExplore },
  { id: "BillionDollarQuestion", start: 80.74, end: 91.59, Component: A1.BillionDollarQuestion },

  // ── Act 2 · What Jalapeño actually is ───────────────────────────
  { id: "TwoPhases", start: 92.34, end: 106.56, Component: A2.TwoPhases },
  { id: "TrainingHeavyLifting", start: 106.56, end: 122.26, Component: A2.TrainingHeavyLifting },
  { id: "InferenceAccelerator", start: 122.26, end: 141.34, Component: A2.InferenceAccelerator },
  { id: "BottleneckCost", start: 141.34, end: 158.5, Component: A2.BottleneckCost },
  { id: "AsicDefinition", start: 158.5, end: 168.94, Component: A2.AsicDefinition },
  { id: "SpecializedWorkhorse", start: 168.94, end: 188.09, Component: A2.SpecializedWorkhorse },

  // ── Act 3 · The benchmarks ───────────────────────────────────────
  { id: "BenchmarkSetup", start: 188.84, end: 203.29, Component: A3.BenchmarkSetup },
  { id: "ThreeModels", start: 203.29, end: 219.97, Component: A3.ThreeModels },
  { id: "StaggeringResults", start: 219.97, end: 231.53, Component: A3.StaggeringResults },
  { id: "WorkPerWatt", start: 231.53, end: 250.03, Component: A3.WorkPerWatt },
  { id: "DeepSeekNumbers", start: 250.03, end: 259.43, Component: A3.DeepSeekNumbers },
  { id: "GenerationalLeap", start: 259.43, end: 286.99, Component: A3.GenerationalLeap },

  // ── Act 4 · Power efficiency ─────────────────────────────────────
  { id: "PowerIsEverything", start: 287.74, end: 308.7, Component: A4.PowerIsEverything },
  { id: "TdpCompare", start: 308.7, end: 323.18, Component: A4.TdpCompare },
  { id: "RealWorldMeasured", start: 323.18, end: 339.04, Component: A4.RealWorldMeasured },
  { id: "WhyMatters", start: 339.04, end: 355.54, Component: A4.WhyMatters },
  { id: "ServeMoreUsers", start: 355.54, end: 381.23, Component: A4.ServeMoreUsers },

  // ── Act 5 · Latency ───────────────────────────────────────────────
  { id: "UXWaiting", start: 381.98, end: 399.26, Component: A5.UXWaiting },
  { id: "LatencyTradeoff", start: 399.26, end: 416.32, Component: A5.LatencyTradeoff },
  { id: "BreaksTheRule", start: 416.32, end: 424.36, Component: A5.BreaksTheRule },
  { id: "LatencyNumbers", start: 424.36, end: 438.26, Component: A5.LatencyNumbers },
  { id: "KimiTest", start: 438.26, end: 446.7, Component: A5.KimiTest },
  { id: "MarathonSprinter", start: 446.7, end: 469.98, Component: A5.MarathonSprinter },

  // ── Act 6 · How they did it: memory architecture ─────────────────
  { id: "SecretSauce", start: 470.73, end: 483.59, Component: A6.SecretSauce },
  { id: "PrefillDecode", start: 483.59, end: 499.97, Component: A6.PrefillDecode },
  { id: "DecodeMemoryBound", start: 499.97, end: 513.39, Component: A6.DecodeMemoryBound },
  { id: "KvCacheLocal", start: 513.39, end: 522.99, Component: A6.KvCacheLocal },
  { id: "Hbm4Specs", start: 522.99, end: 536.27, Component: A6.Hbm4Specs },
  { id: "UnifiedSystem", start: 536.27, end: 565.69, Component: A6.UnifiedSystem },

  // ── Act 7 · Designed by AI, in nine months ────────────────────────
  { id: "NotBenchmarks", start: 566.44, end: 587.54, Component: A7.NotBenchmarks },
  { id: "NineMonths", start: 587.54, end: 595.94, Component: A7.NineMonths },
  { id: "RichardHo", start: 595.94, end: 613.1, Component: A7.RichardHo },
  { id: "AiAttentionBlocks", start: 613.1, end: 627.38, Component: A7.AiAttentionBlocks },
  { id: "ThreeModelsPorted", start: 627.38, end: 636.48, Component: A7.ThreeModelsPorted },
  { id: "ParadigmShift", start: 636.48, end: 656.6, Component: A7.ParadigmShift },

  // ── Act 8 · Broadcom, the partner that built it ───────────────────
  { id: "NotBackyard", start: 657.35, end: 669.37, Component: A8.NotBackyard },
  { id: "BroadcomPartner", start: 669.37, end: 682.05, Component: A8.BroadcomPartner },
  { id: "DivisionOfLabor", start: 682.05, end: 697.47, Component: A8.DivisionOfLabor },
  { id: "WhatBroadcomProvided", start: 697.47, end: 712.77, Component: A8.WhatBroadcomProvided },
  { id: "StrategicLeverage", start: 712.77, end: 734.55, Component: A8.StrategicLeverage },

  // ── Act 9 · The fine print ─────────────────────────────────────────
  { id: "FinePrint", start: 735.3, end: 747.0, Component: A9.FinePrint },
  { id: "NotVeraRubin", start: 747.0, end: 766.5, Component: A9.NotVeraRubin },
  { id: "UtilityPowerCaveat", start: 766.5, end: 786.12, Component: A9.UtilityPowerCaveat },
  { id: "NarrowedGap", start: 786.12, end: 802.02, Component: A9.NarrowedGap },
  { id: "MtpShrink", start: 802.02, end: 816.36, Component: A9.MtpShrink },
  { id: "SnapshotInTime", start: 816.36, end: 829.14, Component: A9.SnapshotInTime },

  // ── Act 10 · Not a GPU funeral ───────────────────────────────────
  { id: "CancelOrders", start: 829.89, end: 840.89, Component: A10.CancelOrders },
  { id: "InferenceOnly", start: 840.89, end: 856.17, Component: A10.InferenceOnly },
  { id: "GigawattDeal", start: 856.17, end: 869.15, Component: A10.GigawattDeal },
  { id: "LowerOpex", start: 869.15, end: 883.49, Component: A10.LowerOpex },
  { id: "NegotiatingLeverage", start: 883.49, end: 899.93, Component: A10.NegotiatingLeverage },
  { id: "WarningShot", start: 899.93, end: 911.81, Component: A10.WarningShot },

  // ── Act 11 · The roadmap ────────────────────────────────────────
  { id: "NotOneOff", start: 912.56, end: 922.36, Component: A11.NotOneOff },
  { id: "Gen1Deployment", start: 922.36, end: 940.72, Component: A11.Gen1Deployment },
  { id: "Gen2Gen3", start: 940.72, end: 953.72, Component: A11.Gen2Gen3 },
  { id: "FastIteration", start: 953.72, end: 975.24, Component: A11.FastIteration },
  { id: "AppleAnalogy", start: 975.24, end: 991.56, Component: A11.AppleAnalogy },

  // ── Act 12 · A fracturing hardware market ─────────────────────────
  { id: "FundamentalShift", start: 992.31, end: 1010.35, Component: A12.FundamentalShift },
  { id: "RecapArrived", start: 1010.35, end: 1031.49, Component: A12.RecapArrived },
  { id: "StillChallenger", start: 1031.49, end: 1048.03, Component: A12.StillChallenger },
  { id: "GoodNewsUsers", start: 1048.03, end: 1059.59, Component: A12.GoodNewsUsers },
  { id: "HardwareOwnership", start: 1059.59, end: 1068.35, Component: A12.HardwareOwnership },
  { id: "CtaClose", start: 1068.35, end: AUDIO_DURATION, Component: A12.CtaClose },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: A12.Outro },
];
