import type React from "react";
import * as A1 from "./scenes/Act1MemoryWall";
import * as A2 from "./scenes/Act2ModelIsTheComputer";
import * as A3 from "./scenes/Act3Results";
import * as A4 from "./scenes/Act4WhyAmd";
import * as A5 from "./scenes/Act5Drawbacks";
import * as A6 from "./scenes/Act6WhatItMeans";
import * as A7 from "./scenes/Act7TwoPaths";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/17-000-tokens-a-second-the-chip-that-mak-voice.wav */
export const AUDIO_DURATION = 366.58;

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
 * Act boundaries are the chunk boundaries of the recorded narration and cannot
 * move. Scene boundaries inside an act always sit on the start of a sentence,
 * so a cut lands in the gap between phrases rather than across one.
 *
 * Colour is doing work here and is consistent for the whole film:
 * neon `C.neon` is the hardwired path (Taalas, Mask-ROM, the new silicon),
 * amber `C.qwen` is the general-purpose path (any GPU, Nvidia or Instinct —
 * respected, never shamed), and `C.danger` is only ever cost: the memory wall,
 * wasted energy, a locked die, a $40k invoice.
 *
 * Act 1 is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The memory wall ───────────────────────────────────
  { id: "Hook17k", start: 0, end: 12.72, Component: A1.Hook17k },
  { id: "NvidiaThrone", start: 12.72, end: 23.58, Component: A1.NvidiaThrone },
  { id: "TheWall", start: 23.58, end: 27.04, Component: A1.TheWall },
  { id: "EightyPercent", start: 27.04, end: 39.58, Component: A1.EightyPercent },
  { id: "AmdMove", start: 39.58, end: 45.72, Component: A1.AmdMove },
  { id: "TaalasCard", start: 45.72, end: 57.31, Component: A1.TaalasCard },

  // ── Act 2 · The model is the computer ─────────────────────────
  { id: "RethinkHardware", start: 57.31, end: 63.85, Component: A2.RethinkHardware },
  { id: "TwoLayers", start: 63.85, end: 72.49, Component: A2.TwoLayers },
  { id: "EtchTheModel", start: 72.49, end: 81.99, Component: A2.EtchTheModel },
  { id: "ModelIsComputer", start: 81.99, end: 89.59, Component: A2.ModelIsComputer },
  { id: "MaskRom", start: 89.59, end: 102.21, Component: A2.MaskRom },
  { id: "NoFetch", start: 102.21, end: 110.38, Component: A2.NoFetch },

  // ── Act 3 · What hardwiring buys ──────────────────────────────
  { id: "Staggering", start: 110.38, end: 122.52, Component: A3.Staggering },
  { id: "TestChip", start: 122.52, end: 133.86, Component: A3.TestChip },
  { id: "FiftyTimes", start: 133.86, end: 143.64, Component: A3.FiftyTimes },
  { id: "NoPlumbing", start: 143.64, end: 150.9, Component: A3.NoPlumbing },
  { id: "ThousandX", start: 150.9, end: 157.44, Component: A3.ThousandX },
  { id: "UnitEconomics", start: 157.44, end: 167.13, Component: A3.UnitEconomics },

  // ── Act 4 · Why AMD bought it ─────────────────────────────────
  { id: "PullTheTrigger", start: 167.13, end: 172.41, Component: A4.PullTheTrigger },
  { id: "PressRelease", start: 172.41, end: 180.81, Component: A4.PressRelease },
  { id: "Asymmetry", start: 180.81, end: 188.49, Component: A4.Asymmetry },
  { id: "HeliosRack", start: 188.49, end: 198.77, Component: A4.HeliosRack },
  { id: "TrainThenServe", start: 198.77, end: 210.61, Component: A4.TrainThenServe },
  { id: "FortyThousand", start: 210.61, end: 223.96, Component: A4.FortyThousand },

  // ── Act 5 · The compromise ────────────────────────────────────
  { id: "HonestNow", start: 223.96, end: 229.88, Component: A5.HonestNow },
  { id: "Compromise", start: 229.88, end: 235.5, Component: A5.Compromise },
  { id: "Locked", start: 235.5, end: 247.32, Component: A5.Locked },
  { id: "NewBatch", start: 247.32, end: 252.9, Component: A5.NewBatch },
  { id: "SramEscape", start: 252.9, end: 266.92, Component: A5.SramEscape },
  { id: "Commoditize", start: 266.92, end: 274.79, Component: A5.Commoditize },

  // ── Act 6 · What it means for you ─────────────────────────────
  { id: "WhereYouStand", start: 274.79, end: 284.01, Component: A6.WhereYouStand },
  { id: "AbsolutelyNot", start: 284.01, end: 290.53, Component: A6.AbsolutelyNot },
  { id: "YouNeedIt", start: 290.53, end: 305.17, Component: A6.YouNeedIt },
  { id: "EnterprisePlay", start: 305.17, end: 316.37, Component: A6.EnterprisePlay },
  { id: "StillTheKing", start: 316.37, end: 321.7, Component: A6.StillTheKing },

  // ── Act 7 · Two paths ─────────────────────────────────────────
  { id: "TwoPaths", start: 321.7, end: 330.08, Component: A7.TwoPaths },
  { id: "ModelFoundry", start: 330.08, end: 344.08, Component: A7.ModelFoundry },
  { id: "ClearSignal", start: 344.08, end: 352.18, Component: A7.ClearSignal },
  { id: "BakedIn", start: 352.18, end: 357.12, Component: A7.BakedIn },
  { id: "Subscribe", start: 357.12, end: AUDIO_DURATION, Component: A7.Subscribe },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
