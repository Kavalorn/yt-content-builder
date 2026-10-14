import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Shipped";
import * as A3 from "./scenes/Act3MemoryFocus";
import * as A4 from "./scenes/Act4Smell";
import * as A5 from "./scenes/Act5Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-52 voice-over. */
export const AUDIO_DURATION = 366.55;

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
 * Every boundary sits on a sentence start of the narration, and act
 * boundaries follow the chunk boundaries of the recorded audio, so cuts land
 * in the gaps between phrases rather than over them.
 *
 * Act 1 (0–71s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Fourteen months, one claim ────────────────────────
  { id: "Teardown", start: 0, end: 7.34, Component: A1.Teardown },
  { id: "WonderFull", start: 7.34, end: 24.24, Component: A1.WonderFull },
  { id: "FrontierTier", start: 24.24, end: 33.42, Component: A1.FrontierTier },
  { id: "Marathon", start: 33.42, end: 53.78, Component: A1.Marathon },
  { id: "OutOfBreath", start: 53.78, end: 62.94, Component: A1.OutOfBreath },
  { id: "TakeItApart", start: 62.94, end: 71.39, Component: A1.TakeItApart },

  // ── Act 2 · What actually shipped ─────────────────────────────
  { id: "WhatShipped", start: 71.39, end: 87.61, Component: A2.WhatShipped },
  { id: "ScalingLadder", start: 87.61, end: 101.11, Component: A2.ScalingLadder },
  { id: "SotaClaim", start: 101.11, end: 114.21, Component: A2.SotaClaim },
  { id: "FourPillars", start: 114.21, end: 132.27, Component: A2.FourPillars },
  { id: "NotCode", start: 132.27, end: 148.12, Component: A2.NotCode },

  // ── Act 3 · Active Memory and Active Focus ────────────────────
  { id: "ActiveMemory", start: 148.12, end: 162.2, Component: A3.ActiveMemory },
  { id: "ActiveFocus", start: 162.2, end: 179.6, Component: A3.ActiveFocus },
  { id: "WriteAccess", start: 179.6, end: 187.84, Component: A3.WriteAccess },
  { id: "TheLoop", start: 187.84, end: 211.02, Component: A3.TheLoop },
  { id: "Subscribe", start: 211.02, end: 219.65, Component: A3.Subscribe },

  // ── Act 4 · Measuring the smell ───────────────────────────────
  { id: "Gamed", start: 219.65, end: 231.19, Component: A4.Gamed },
  { id: "ModelSmell", start: 231.19, end: 238.61, Component: A4.ModelSmell },
  { id: "TheChart", start: 238.61, end: 266.13, Component: A4.TheChart },
  { id: "BaseModel", start: 266.13, end: 277.35, Component: A4.BaseModel },
  { id: "YourCodebase", start: 277.35, end: 285.61, Component: A4.YourCodebase },
  { id: "WhoseChart", start: 285.61, end: 291.92, Component: A4.WhoseChart },

  // ── Act 5 · What frontier means for you ───────────────────────
  { id: "SameTable", start: 291.92, end: 313.54, Component: A5.SameTable },
  { id: "Safeguards", start: 313.54, end: 335.52, Component: A5.Safeguards },
  { id: "ComingSoon", start: 335.52, end: 342.4, Component: A5.ComingSoon },
  { id: "DontSwitch", start: 342.4, end: 352.68, Component: A5.DontSwitch },
  { id: "YourRepo", start: 352.68, end: 360.5, Component: A5.YourRepo },
  { id: "Close", start: 360.5, end: AUDIO_DURATION, Component: A5.Close },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
