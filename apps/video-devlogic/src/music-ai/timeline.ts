import type React from "react";
import * as A1 from "./scenes/Act1Architectures";
import * as A2 from "./scenes/Act2Suno";
import * as A3 from "./scenes/Act3Udio";
import * as A4 from "./scenes/Act4MiniMax";
import * as A5 from "./scenes/Act5Electronic";
import * as A6 from "./scenes/Act6Orchestral";
import * as A7 from "./scenes/Act7Stems";
import * as A8 from "./scenes/Act8Api";
import * as A9 from "./scenes/Act9Pricing";
import * as A10 from "./scenes/Act10Licensing";
import * as A11 from "./scenes/Act11Workflow";
import * as A12 from "./scenes/Act12Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-music-ai-breakdown.mp3 */
export const AUDIO_DURATION = 1070.96;

/** End card, after the narration stops. The music fade lands on it. */
export const OUTRO_DURATION = 7;
export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;

export const sec = (s: number) => Math.round(s * FPS);

/** Scene components receive their absolute start time so every inner beat can
 * be keyed straight off the voice-over timestamps. */
export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/**
 * Seconds measured from the scene's own start → frames.
 *
 * This is the only timing helper in this module, on purpose. The qwen film
 * learned the hard way that keeping an absolute-timecode helper (`rel`) in the
 * same scope means an offset eventually reaches the function expecting a
 * timecode, and the failure does not show up until the render dies on
 * `inputRange must be strictly monotonically increasing`.
 */
export const off = (t: number) => Math.round(t * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * 101 scenes across the 12 blocks of `timeline.csv`. Every boundary below is
 * the start of a sentence in `yt-video-music-ai-breakdown.toon`, so cuts land
 * in the breath between phrases rather than over a word.
 *
 * The narration is already recorded and cannot be rewritten, which sets the
 * whole editorial constraint of this film: the picture may only ever restate
 * or sharpen what the voice is already claiming. Nothing on screen carries a
 * number the narration does not say out loud — see
 * `public/resources/yt-video-music-ai-breakdown/FACT-CHECK.md`.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Architectures (0 → 96.83) ────────────────────────────
  { id: "ColdOpen", start: 0, end: 11.2, Component: A1.ColdOpen },
  { id: "NotMidi", start: 11.2, end: 14.12, Component: A1.NotMidi },
  { id: "TrainedOn", start: 14.12, end: 21.32, Component: A1.TrainedOn },
  { id: "SunoIsLanguage", start: 21.32, end: 33.38, Component: A1.SunoIsLanguage },
  { id: "StructureNative", start: 33.38, end: 41.88, Component: A1.StructureNative },
  { id: "UdioIsDiffusion", start: 41.88, end: 52.1, Component: A1.UdioIsDiffusion },
  { id: "DiffusionTradeoff", start: 52.1, end: 64.86, Component: A1.DiffusionTradeoff },
  { id: "MiniMaxHybrid", start: 64.86, end: 86.44, Component: A1.MiniMaxHybrid },
  { id: "ThreeRoles", start: 86.44, end: 96.83, Component: A1.ThreeRoles },

  // ── Act 2 · Suno, the songwriter (96.83 → 187.17) ────────────────
  { id: "SunoChapter", start: 96.83, end: 102.53, Component: A2.SunoChapter },
  { id: "Metatags", start: 102.53, end: 115.43, Component: A2.Metatags },
  { id: "Pacing", start: 115.43, end: 128.99, Component: A2.Pacing },
  { id: "VocalEngine", start: 128.99, end: 140.03, Component: A2.VocalEngine },
  { id: "MasterCompressor", start: 140.03, end: 153.59, Component: A2.MasterCompressor },
  { id: "SquashedDynamics", start: 153.59, end: 167.25, Component: A2.SquashedDynamics },
  { id: "MetallicHighs", start: 167.25, end: 173.33, Component: A2.MetallicHighs },
  { id: "SunoStillWins", start: 173.33, end: 187.17, Component: A2.SunoStillWins },

  // ── Act 3 · Udio, the workstation (187.17 → 279.88) ──────────────
  { id: "UdioChapter", start: 187.17, end: 194.57, Component: A3.UdioChapter },
  { id: "Inpainting", start: 194.57, end: 204.77, Component: A3.Inpainting },
  { id: "RepairTwoSeconds", start: 204.77, end: 220.49, Component: A3.RepairTwoSeconds },
  { id: "PatiencePays", start: 220.49, end: 224.19, Component: A3.PatiencePays },
  { id: "TagVocabulary", start: 224.19, end: 241.05, Component: A3.TagVocabulary },
  { id: "StereoSeparation", start: 241.05, end: 253.83, Component: A3.StereoSeparation },
  { id: "LowEnd", start: 253.83, end: 264.99, Component: A3.LowEnd },
  { id: "ContextBreakdown", start: 264.99, end: 279.88, Component: A3.ContextBreakdown },

  // ── Act 4 · MiniMax, the processor (279.88 → 382.47) ─────────────
  { id: "MiniMaxChapter", start: 279.88, end: 290.08, Component: A4.MiniMaxChapter },
  { id: "BypassTheBottleneck", start: 290.08, end: 301.02, Component: A4.BypassTheBottleneck },
  { id: "PhoneToOrchestra", start: 301.02, end: 317.16, Component: A4.PhoneToOrchestra },
  { id: "LockBpmKey", start: 317.16, end: 323.16, Component: A4.LockBpmKey },
  { id: "Multilingual", start: 323.16, end: 341.24, Component: A4.Multilingual },
  { id: "OrganicRealism", start: 341.24, end: 355.02, Component: A4.OrganicRealism },
  { id: "PhysicalInstruments", start: 355.02, end: 360.56, Component: A4.PhysicalInstruments },
  { id: "SafeVocals", start: 360.56, end: 373.52, Component: A4.SafeVocals },
  { id: "AccurateNotRaw", start: 373.52, end: 382.47, Component: A4.AccurateNotRaw },

  // ── Act 5 · EDM and hip hop (382.47 → 469.08) ────────────────────
  { id: "GenreDemands", start: 382.47, end: 397.23, Component: A5.GenreDemands },
  { id: "UndisputedWinner", start: 397.23, end: 400.33, Component: A5.UndisputedWinner },
  { id: "BuildAndDrop", start: 400.33, end: 407.83, Component: A5.BuildAndDrop },
  { id: "Sidechain", start: 407.83, end: 416.91, Component: A5.Sidechain },
  { id: "EightOhEight", start: 416.91, end: 426.25, Component: A5.EightOhEight },
  { id: "MuddyLowEnd", start: 426.25, end: 441.07, Component: A5.MuddyLowEnd },
  { id: "AcousticHats", start: 441.07, end: 457.67, Component: A5.AcousticHats },
  { id: "NoGroove", start: 457.67, end: 469.08, Component: A5.NoGroove },

  // ── Act 6 · Acoustic, orchestral, cinematic (469.08 → 555.46) ────
  { id: "DynamicsShift", start: 469.08, end: 480.82, Component: A6.DynamicsShift },
  { id: "AbsoluteDominance", start: 480.82, end: 484.28, Component: A6.AbsoluteDominance },
  { id: "CinematicSections", start: 484.28, end: 492.86, Component: A6.CinematicSections },
  { id: "PhysicalResonance", start: 492.86, end: 498.94, Component: A6.PhysicalResonance },
  { id: "RangeIntact", start: 498.94, end: 507.24, Component: A6.RangeIntact },
  { id: "UdioSecondPlace", start: 507.24, end: 517.7, Component: A6.UdioSecondPlace },
  { id: "SyntheticArtifacts", start: 517.7, end: 524.28, Component: A6.SyntheticArtifacts },
  { id: "SunoFlattens", start: 524.28, end: 531.86, Component: A6.SunoFlattens },
  { id: "WallOfSound", start: 531.86, end: 547.36, Component: A6.WallOfSound },
  { id: "ScoringChoice", start: 547.36, end: 555.46, Component: A6.ScoringChoice },

  // ── Act 7 · Stems and post-production (555.46 → 646.52) ──────────
  { id: "NotJustAnMp3", start: 555.46, end: 566.38, Component: A7.NotJustAnMp3 },
  { id: "SunoStemFeature", start: 566.38, end: 577.8, Component: A7.SunoStemFeature },
  { id: "SpectralBleed", start: 577.8, end: 589.96, Component: A7.SpectralBleed },
  { id: "UdioNativeStems", start: 589.96, end: 602.04, Component: A7.UdioNativeStems },
  { id: "NoCompounding", start: 602.04, end: 608.74, Component: A7.NoCompounding },
  { id: "LayersFromTheApi", start: 608.74, end: 620.82, Component: A7.LayersFromTheApi },
  { id: "TheShelf", start: 620.82, end: 639.16, Component: A7.TheShelf },
  { id: "PostProdVerdict", start: 639.16, end: 646.52, Component: A7.PostProdVerdict },

  // ── Act 8 · API access (646.52 → 734.67) ─────────────────────────
  { id: "HiddenUtility", start: 646.52, end: 653.62, Component: A8.HiddenUtility },
  { id: "BuildYourOwn", start: 653.62, end: 665.04, Component: A8.BuildYourOwn },
  { id: "WalledGarden", start: 665.04, end: 676.08, Component: A8.WalledGarden },
  { id: "UdioRestrictive", start: 676.08, end: 684.98, Component: A8.UdioRestrictive },
  { id: "InfrastructureProvider", start: 684.98, end: 693.04, Component: A8.InfrastructureProvider },
  { id: "ApiPayload", start: 693.04, end: 705.18, Component: A8.ApiPayload },
  { id: "LowLatency", start: 705.18, end: 711.76, Component: A8.LowLatency },
  { id: "BatchGeneration", start: 711.76, end: 719.88, Component: A8.BatchGeneration },
  { id: "WhoNeedsBackend", start: 719.88, end: 734.67, Component: A8.WhoNeedsBackend },

  // ── Act 9 · What it costs (734.67 → 824.2) ───────────────────────
  { id: "CostScales", start: 734.67, end: 742.75, Component: A9.CostScales },
  { id: "SunoSubscription", start: 742.75, end: 753.49, Component: A9.SunoSubscription },
  { id: "SunoTiers", start: 753.49, end: 761.63, Component: A9.SunoTiers },
  { id: "UdioSameOnPaper", start: 761.63, end: 769.65, Component: A9.UdioSameOnPaper },
  { id: "BurnRate", start: 769.65, end: 781.07, Component: A9.BurnRate },
  { id: "EffectiveCost", start: 781.07, end: 790.29, Component: A9.EffectiveCost },
  { id: "PayAsYouGo", start: 790.29, end: 797.23, Component: A9.PayAsYouGo },
  { id: "PerCall", start: 797.23, end: 810.15, Component: A9.PerCall },
  { id: "UnusedCredits", start: 810.15, end: 824.2, Component: A9.UnusedCredits },

  // ── Act 10 · Licensing (824.2 → 902.89) ──────────────────────────
  { id: "TreacherousGround", start: 824.2, end: 833.5, Component: A10.TreacherousGround },
  { id: "FreeTierNoOwnership", start: 833.5, end: 843.28, Component: A10.FreeTierNoOwnership },
  { id: "CannotUpload", start: 843.28, end: 848.88, Component: A10.CannotUpload },
  { id: "PaidChangesTerms", start: 848.88, end: 858.72, Component: A10.PaidChangesTerms },
  { id: "CommercialRights", start: 858.72, end: 867.56, Component: A10.CommercialRights },
  { id: "ProbabilityCollision", start: 867.56, end: 876.54, Component: A10.ProbabilityCollision },
  { id: "AlwaysModify", start: 876.54, end: 891.4, Component: A10.AlwaysModify },
  { id: "NeverRegisterRaw", start: 891.4, end: 902.89, Component: A10.NeverRegisterRaw },

  // ── Act 11 · The hybrid workflow (902.89 → 991.15) ───────────────
  { id: "DontPickOne", start: 902.89, end: 914.23, Component: A11.DontPickOne },
  { id: "HybridApproach", start: 914.23, end: 922.83, Component: A11.HybridApproach },
  { id: "StepHook", start: 922.83, end: 932.11, Component: A11.StepHook },
  { id: "StepExtract", start: 932.11, end: 939.93, Component: A11.StepExtract },
  { id: "StepBed", start: 939.93, end: 955.67, Component: A11.StepBed },
  { id: "StepMix", start: 955.67, end: 964.29, Component: A11.StepMix },
  { id: "StepRepair", start: 964.29, end: 975.03, Component: A11.StepRepair },
  { id: "WholeChain", start: 975.03, end: 991.15, Component: A11.WholeChain },

  // ── Act 12 · Verdict (991.15 → 1070.96) ──────────────────────────
  { id: "ToSummarize", start: 991.15, end: 993.77, Component: A12.ToSummarize },
  { id: "ChooseSuno", start: 993.77, end: 1008.83, Component: A12.ChooseSuno },
  { id: "ChooseUdio", start: 1008.83, end: 1027.35, Component: A12.ChooseUdio },
  { id: "ChooseMiniMax", start: 1027.35, end: 1044.25, Component: A12.ChooseMiniMax },
  { id: "LandscapeChanged", start: 1044.25, end: 1051.11, Component: A12.LandscapeChanged },
  { id: "Subscribe", start: 1051.11, end: 1064.27, Component: A12.Subscribe },
  { id: "TellUsWhich", start: 1064.27, end: AUDIO_DURATION, Component: A12.TellUsWhich },

  // ── End card ─────────────────────────────────────────────────────
  {
    id: "Outro",
    start: AUDIO_DURATION,
    end: TOTAL_DURATION,
    Component: OutroScene.Outro,
  },
];
