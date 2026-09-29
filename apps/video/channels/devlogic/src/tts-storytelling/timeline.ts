import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Criteria";
import * as A3 from "./scenes/Act3Hardware";
import * as A4 from "./scenes/Act4Kokoro";
import * as A5 from "./scenes/Act5Qwen";
import * as A6 from "./scenes/Act6Chatterbox";
import * as A7 from "./scenes/Act7IndexTts";
import * as A8 from "./scenes/Act8EditX";
import * as A9 from "./scenes/Act9VibeVoice";
import * as A10 from "./scenes/Act10Licenses";
import * as A11 from "./scenes/Act11Craft";
import * as A12 from "./scenes/Act12Configs";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-3/yt-video-3.wav */
export const AUDIO_DURATION = 948.51;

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
 * Scene boundaries follow the sentence timings in
 * `base_assets/yt-video-3/yt-video-3.toon`, and act boundaries follow the
 * block alignment in `timeline.csv`. Every boundary sits on a sentence start,
 * so cuts land in the gaps between phrases rather than over them.
 *
 * Act 1 (0–70s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open ─────────────────────────────────────────
  { id: "TenSeconds", start: 0, end: 8.04, Component: A1.TenSeconds },
  { id: "ItFallsApart", start: 8.04, end: 20.36, Component: A1.ItFallsApart },
  { id: "PersonGone", start: 20.36, end: 24.94, Component: A1.PersonGone },
  { id: "WrongThing", start: 24.94, end: 32.4, Component: A1.WrongThing },
  { id: "MicrosoftTease", start: 32.4, end: 43.88, Component: A1.MicrosoftTease },
  { id: "NotAList", start: 43.88, end: 62.26, Component: A1.NotAList },
  { id: "YourMachine", start: 62.26, end: 70.91, Component: A1.YourMachine },

  // ── Act 2 · What storytelling actually needs ──────────────────
  { id: "WrongBenchmarks", start: 70.91, end: 88.31, Component: A2.WrongBenchmarks },
  { id: "NeitherLands", start: 88.31, end: 96.21, Component: A2.NeitherLands },
  { id: "Range", start: 96.21, end: 107.31, Component: A2.Range },
  { id: "Consistency", start: 107.31, end: 126.55, Component: A2.Consistency },
  { id: "Duration", start: 126.55, end: 148.7, Component: A2.Duration },

  // ── Act 3 · Hardware ──────────────────────────────────────────
  { id: "GuidesLazy", start: 148.7, end: 157.06, Component: A3.GuidesLazy },
  { id: "NotAnLLM", start: 157.06, end: 170.82, Component: A3.NotAnLLM },
  { id: "CloningCost", start: 170.82, end: 193.36, Component: A3.CloningCost },
  { id: "NobodyPublishes", start: 193.36, end: 210.62, Component: A3.NobodyPublishes },
  { id: "RealTimeFactor", start: 210.62, end: 223.8, Component: A3.RealTimeFactor },

  // ── Act 4 · Kokoro and the bottom tier ────────────────────────
  { id: "Bottom", start: 223.8, end: 230.7, Component: A4.Bottom },
  { id: "KokoroSpecs", start: 230.7, end: 249.02, Component: A4.KokoroSpecs },
  { id: "Flat", start: 249.02, end: 261.36, Component: A4.Flat },
  { id: "RightTool", start: 261.36, end: 289.17, Component: A4.RightTool },

  // ── Act 5 · Qwen 3 TTS ────────────────────────────────────────
  { id: "SkippedModel", start: 289.17, end: 299.95, Component: A5.SkippedModel },
  { id: "QwenSpecs", start: 299.95, end: 319.41, Component: A5.QwenSpecs },
  { id: "VoiceDesign", start: 319.41, end: 345.89, Component: A5.VoiceDesign },
  { id: "NamingTrap", start: 345.89, end: 363.27, Component: A5.NamingTrap },
  { id: "FourGigWinner", start: 363.27, end: 369.38, Component: A5.FourGigWinner },

  // ── Act 6 · Chatterbox ────────────────────────────────────────
  { id: "Family", start: 369.38, end: 384.76, Component: A6.Family },
  { id: "Exaggeration", start: 384.76, end: 400.68, Component: A6.Exaggeration },
  { id: "Defaults", start: 400.68, end: 419.48, Component: A6.Defaults },
  { id: "Seams", start: 419.48, end: 426.02, Component: A6.Seams },
  { id: "ChunkByScene", start: 426.02, end: 441.35, Component: A6.ChunkByScene },

  // ── Act 7 · IndexTTS 2 ────────────────────────────────────────
  { id: "Entangled", start: 441.35, end: 453.87, Component: A7.Entangled },
  { id: "Separated", start: 453.87, end: 462.39, Component: A7.Separated },
  { id: "EightNumbers", start: 462.39, end: 482.23, Component: A7.EightNumbers },
  { id: "NotShipped", start: 482.23, end: 506.95, Component: A7.NotShipped },
  { id: "BilibiliLicense", start: 506.95, end: 517.03, Component: A7.BilibiliLicense },

  // ── Act 8 · Step-Audio-EditX ──────────────────────────────────
  { id: "EditorSetup", start: 517.03, end: 538.01, Component: A8.EditorSetup },
  { id: "ItIsEditing", start: 538.01, end: 552.49, Component: A8.ItIsEditing },
  { id: "Paralinguistics", start: 552.49, end: 565.27, Component: A8.Paralinguistics },
  { id: "FixThreeLines", start: 565.27, end: 590.69, Component: A8.FixThreeLines },
  { id: "MemoryCost", start: 590.69, end: 600.14, Component: A8.MemoryCost },

  // ── Act 9 · VibeVoice, and its deletion ───────────────────────
  { id: "Promised", start: 600.14, end: 608.26, Component: A9.Promised },
  { id: "NinetyMinutes", start: 608.26, end: 622.52, Component: A9.NinetyMinutes },
  { id: "WhatItDeletes", start: 622.52, end: 637.12, Component: A9.WhatItDeletes },
  { id: "TheyRemovedIt", start: 637.12, end: 650.72, Component: A9.TheyRemovedIt },
  { id: "Impersonation", start: 650.72, end: 679.28, Component: A9.Impersonation },
  { id: "ProvedCeiling", start: 679.28, end: 688.35, Component: A9.ProvedCeiling },

  // ── Act 10 · Licenses ─────────────────────────────────────────
  { id: "Minefield", start: 688.35, end: 699.57, Component: A10.Minefield },
  { id: "F5Trap", start: 699.57, end: 715.45, Component: A10.F5Trap },
  { id: "LicenseMoves", start: 715.45, end: 743.37, Component: A10.LicenseMoves },
  { id: "NoLicenseAtAll", start: 743.37, end: 767.17, Component: A10.NoLicenseAtAll },
  { id: "ThreeModels", start: 767.17, end: 787.68, Component: A10.ThreeModels },

  // ── Act 11 · Craft ────────────────────────────────────────────
  { id: "BetterThanGPU", start: 787.68, end: 797.0, Component: A11.BetterThanGPU },
  { id: "Reference", start: 797.0, end: 817.74, Component: A11.Reference },
  { id: "TextPrep", start: 817.74, end: 839.98, Component: A11.TextPrep },
  { id: "Punctuation", start: 839.98, end: 860.27, Component: A11.Punctuation },

  // ── Act 12 · Configurations and close ─────────────────────────
  { id: "FourGB", start: 860.27, end: 875.51, Component: A12.FourGB },
  { id: "EightGB", start: 875.51, end: 890.31, Component: A12.EightGB },
  { id: "TwelveGB", start: 890.31, end: 917.03, Component: A12.TwelveGB },
  { id: "AboveSixteen", start: 917.03, end: 924.53, Component: A12.AboveSixteen },
  { id: "OneHabit", start: 924.53, end: 939.19, Component: A12.OneHabit },
  { id: "Close", start: 939.19, end: AUDIO_DURATION, Component: A12.Close },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
