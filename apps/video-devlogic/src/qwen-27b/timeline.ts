import type React from "react";
import * as A1 from "./scenes/Act1Hook";
import * as A2 from "./scenes/Act2Specs";
import * as A3 from "./scenes/Act3Vram";
import * as A4 from "./scenes/Act4KvCache";
import * as A5 from "./scenes/Act5Playbook";
import * as A6 from "./scenes/Act6Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/qwen-27b-voice.mp3, from ffprobe. */
export const AUDIO_DURATION = 644.14;

/** End card, after the narration stops. The music fade lands on it. */
export const OUTRO_DURATION = 7;
export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;

export const sec = (s: number) => Math.round(s * FPS);

/** Scene components receive their absolute start time so every inner beat can
 * be keyed straight off the voice-over timestamps. */
export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/**
 * Seconds measured from the scene's own start → frames. **Every delay in every
 * scene of this film is written this way**, because `Main.tsx` wraps each scene
 * in a `<Sequence from={sec(scene.start)}>` and its local clock therefore
 * already starts at zero.
 *
 * The `rel(start)` helper the other four films carry — absolute VO timestamp →
 * frame — is deliberately absent here. Having both in scope invites writing a
 * scene-relative second into a function expecting an absolute timestamp, which
 * silently produces a large negative frame and only surfaces as an
 * `inputRange must be strictly monotonically increasing` crash at render time,
 * from whichever `interpolate` happened to receive it. One helper, no ambiguity.
 */
export const off = (t: number) => Math.round(t * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * 58 scenes across the six blocks of `base_assets/yt-video-qwen-3.8/timeline.csv`,
 * plus an end card. Every boundary below is the start of a sentence in
 * `yt-video-qwen-3.8.toon`, so cuts land in the gaps between phrases rather
 * than across them.
 *
 * The act openers do not get their own `ChapterCard` scene. The first sentence
 * of each block runs 6–10 s, and a chapter card held that long is 8 s of a
 * static frame; instead those scenes open with a chapter beat and cut to their
 * content on the next sentence, which keeps the marker and drops the dead air.
 *
 * Act 1 carries the retention gate (CLAUDE.md rule 4): the cold open runs the
 * flagship's 2.4T hype at full brightness for 31 s precisely so that dimming it
 * at 31.32 — the frame where 27B ignites out of its shadow — is the first real
 * cut of the film.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The model everyone missed (0 → 87.56) ──────────────
  { id: "HypeMachine", start: 0, end: 13.72, Component: A1.HypeMachine },
  { id: "NobodyHosts", start: 13.72, end: 22.88, Component: A1.NobodyHosts },
  { id: "NotYouNotMe", start: 22.88, end: 31.32, Component: A1.NotYouNotMe },
  { id: "TheRealModel", start: 31.32, end: 39.18, Component: A1.TheRealModel },
  {
    id: "WeightsDropped",
    start: 39.18,
    end: 48.86,
    Component: A1.WeightsDropped,
  },
  {
    id: "ThreeSurprises",
    start: 48.86,
    end: 60.28,
    Component: A1.ThreeSurprises,
  },
  { id: "WhatWeCover", start: 60.28, end: 71.2, Component: A1.WhatWeCover },
  { id: "Subscribe", start: 71.2, end: 87.56, Component: A1.Subscribe },

  // ── Act 2 · What is actually confirmed (87.56 → 174.38) ────────
  { id: "SpecsOpen", start: 87.56, end: 95.36, Component: A2.SpecsOpen },
  { id: "SpecSheet", start: 95.36, end: 107.14, Component: A2.SpecSheet },
  { id: "DenseVsMoE", start: 107.14, end: 115.72, Component: A2.DenseVsMoE },
  { id: "Predecessor", start: 115.72, end: 126.44, Component: A2.Predecessor },
  {
    id: "VisionEncoder",
    start: 126.44,
    end: 142.44,
    Component: A2.VisionEncoder,
  },
  { id: "SweBench", start: 142.44, end: 154.52, Component: A2.SweBench },
  { id: "NearFrontier", start: 154.52, end: 160.88, Component: A2.NearFrontier },
  { id: "ApacheTwo", start: 160.88, end: 174.38, Component: A2.ApacheTwo },

  // ── Act 3 · The VRAM math (174.38 → 331.9) ─────────────────────
  {
    id: "HardwareOpen",
    start: 174.38,
    end: 182.42,
    Component: A3.HardwareOpen,
  },
  { id: "AllResident", start: 182.42, end: 196.02, Component: A3.AllResident },
  { id: "Bf16Math", start: 196.02, end: 208.58, Component: A3.Bf16Math },
  {
    id: "EightyGigClass",
    start: 208.58,
    end: 221.04,
    Component: A3.EightyGigClass,
  },
  { id: "Fp8Math", start: 221.04, end: 230.64, Component: A3.Fp8Math },
  {
    id: "FortyEightClass",
    start: 230.64,
    end: 245.16,
    Component: A3.FortyEightClass,
  },
  { id: "Fp8Sweet", start: 245.16, end: 256.59, Component: A3.Fp8Sweet },
  { id: "HomeLab", start: 256.59, end: 268.07, Component: A3.HomeLab },
  { id: "FourBitMath", start: 268.07, end: 278.15, Component: A3.FourBitMath },
  {
    id: "TwentyFourClass",
    start: 278.15,
    end: 285.73,
    Component: A3.TwentyFourClass,
  },
  { id: "ProxmoxRig", start: 285.73, end: 296.95, Component: A3.ProxmoxRig },
  { id: "RealityCheck", start: 296.95, end: 319.55, Component: A3.RealityCheck },
  { id: "MinimumBar", start: 319.55, end: 331.9, Component: A3.MinimumBar },

  // ── Act 4 · The KV cache trap (331.9 → 406.86) ─────────────────
  {
    id: "HalfTheBattle",
    start: 331.9,
    end: 348.32,
    Component: A4.HalfTheBattle,
  },
  { id: "TwoDials", start: 348.32, end: 354.62, Component: A4.TwoDials },
  {
    id: "ContextWindow",
    start: 354.62,
    end: 365.04,
    Component: A4.ContextWindow,
  },
  {
    id: "ContextExplodes",
    start: 365.04,
    end: 376.38,
    Component: A4.ContextExplodes,
  },
  {
    id: "DoubleFootprint",
    start: 376.38,
    end: 385,
    Component: A4.DoubleFootprint,
  },
  { id: "LoadsVsServes", start: 385, end: 393.48, Component: A4.LoadsVsServes },
  {
    id: "BudgetOverhead",
    start: 393.48,
    end: 406.86,
    Component: A4.BudgetOverhead,
  },

  // ── Act 5 · The day-one playbook (406.86 → 535.06) ─────────────
  { id: "DayOneOpen", start: 406.86, end: 418.24, Component: A5.DayOneOpen },
  {
    id: "ServingEngines",
    start: 418.24,
    end: 432.14,
    Component: A5.ServingEngines,
  },
  { id: "DockerDeploy", start: 432.14, end: 438.16, Component: A5.DockerDeploy },
  {
    id: "OpenAiCompatible",
    start: 438.16,
    end: 444.68,
    Component: A5.OpenAiCompatible,
  },
  { id: "SwapBaseUrl", start: 444.68, end: 459.68, Component: A5.SwapBaseUrl },
  {
    id: "VllmFeatures",
    start: 459.68,
    end: 471.93,
    Component: A5.VllmFeatures,
  },
  { id: "LocalTrack", start: 471.93, end: 483.47, Component: A5.LocalTrack },
  { id: "GgufReady", start: 483.47, end: 488.93, Component: A5.GgufReady },
  {
    id: "OllamaLmStudio",
    start: 488.93,
    end: 496.71,
    Component: A5.OllamaLmStudio,
  },
  { id: "OneCommand", start: 496.71, end: 504.15, Component: A5.OneCommand },
  {
    id: "UnslothControl",
    start: 504.15,
    end: 517.25,
    Component: A5.UnslothControl,
  },
  {
    id: "NotProduction",
    start: 517.25,
    end: 535.06,
    Component: A5.NotProduction,
  },

  // ── Act 6 · 27B vs Max, and the verdict (535.06 → 644.14) ──────
  { id: "TheElephant", start: 535.06, end: 545.3, Component: A6.TheElephant },
  {
    id: "TwoPhilosophies",
    start: 545.3,
    end: 549.32,
    Component: A6.TwoPhilosophies,
  },
  { id: "MaxLockedApi", start: 549.32, end: 557.6, Component: A6.MaxLockedApi },
  { id: "MaxTradeoff", start: 557.6, end: 568.66, Component: A6.MaxTradeoff },
  {
    id: "YouHoldWeights",
    start: 568.66,
    end: 579.24,
    Component: A6.YouHoldWeights,
  },
  { id: "HybridSplit", start: 579.24, end: 598.61, Component: A6.HybridSplit },
  {
    id: "MostImportant",
    start: 598.61,
    end: 605.79,
    Component: A6.MostImportant,
  },
  {
    id: "WhatItDelivers",
    start: 605.79,
    end: 620.45,
    Component: A6.WhatItDelivers,
  },
  {
    id: "BridgesTheGap",
    start: 620.45,
    end: 627.31,
    Component: A6.BridgesTheGap,
  },
  { id: "FinalCta", start: 627.31, end: AUDIO_DURATION, Component: A6.FinalCta },

  // ── End card ──────────────────────────────────────────────────
  {
    id: "Outro",
    start: AUDIO_DURATION,
    end: TOTAL_DURATION,
    Component: OutroScene.Outro,
  },
];
