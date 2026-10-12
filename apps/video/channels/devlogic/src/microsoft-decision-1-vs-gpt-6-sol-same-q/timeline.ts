import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2DecisionModel";
import * as A3 from "./scenes/Act3Speed";
import * as A4 from "./scenes/Act4Trust";
import * as A5 from "./scenes/Act5Products";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-50 voice-over. */
export const AUDIO_DURATION = 381.07;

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
 * Scene boundaries sit on sentence starts of the narration, act boundaries on
 * the chunk boundaries of the recording. An act's last scene runs to the next
 * act's first sentence, so the picture never goes empty in the pause between.
 *
 * Act 1 (0–70s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Ten thousand reviews ──────────────────────────────
  { id: "FeedbackFlood", start: 0, end: 14.76, Component: A1.FeedbackFlood },
  { id: "ObviousMove", start: 14.76, end: 25.42, Component: A1.ObviousMove },
  { id: "SomethingElse", start: 25.42, end: 31.52, Component: A1.SomethingElse },
  { id: "TheResult", start: 31.52, end: 38.02, Component: A1.TheResult },
  { id: "TwoHundred", start: 38.02, end: 50.0, Component: A1.TwoHundred },
  { id: "DoingLess", start: 50.0, end: 59.96, Component: A1.DoingLess },
  { id: "PicksOne", start: 59.96, end: 70.75, Component: A1.PicksOne },

  // ── Act 2 · What a decision model is ──────────────────────────
  { id: "WhatIsIt", start: 70.75, end: 88.01, Component: A2.WhatIsIt },
  { id: "BaseModel", start: 88.01, end: 97.05, Component: A2.BaseModel },
  { id: "Formats", start: 97.05, end: 109.19, Component: A2.Formats },
  { id: "NoParagraph", start: 109.19, end: 119.25, Component: A2.NoParagraph },
  { id: "UseCases", start: 119.25, end: 125.81, Component: A2.UseCases },
  { id: "PriceTag", start: 125.81, end: 134.67, Component: A2.PriceTag },
  { id: "XboxFit", start: 134.67, end: 152.7, Component: A2.XboxFit },

  // ── Act 3 · Speed is a product requirement ────────────────────
  { id: "UsableOrBroken", start: 152.7, end: 159.72, Component: A3.UsableOrBroken },
  { id: "TwentyDecisions", start: 159.72, end: 171.54, Component: A3.TwentyDecisions },
  { id: "LatencyRace", start: 171.54, end: 192.12, Component: A3.LatencyRace },
  { id: "InternalTeams", start: 192.12, end: 220.58, Component: A3.InternalTeams },
  { id: "Subscribe", start: 220.58, end: 224.94, Component: A3.Subscribe },
  { id: "TrustTurn", start: 224.94, end: 228.4, Component: A3.TrustTurn },

  // ── Act 4 · Can you trust the answer ──────────────────────────
  { id: "SameWords", start: 228.4, end: 237.46, Component: A4.SameWords },
  { id: "EightWays", start: 237.46, end: 250.44, Component: A4.EightWays },
  { id: "FlipRate", start: 250.44, end: 260.5, Component: A4.FlipRate },
  { id: "Calibration", start: 260.5, end: 276.84, Component: A4.Calibration },
  { id: "Safety", start: 276.84, end: 287.94, Component: A4.Safety },
  { id: "Caveat", start: 287.94, end: 300.75, Component: A4.Caveat },

  // ── Act 5 · What it means for your product ────────────────────
  { id: "InsideApp", start: 300.75, end: 326.91, Component: A5.InsideApp },
  { id: "AllToBig", start: 326.91, end: 334.67, Component: A5.AllToBig },
  { id: "SplitJob", start: 334.67, end: 347.05, Component: A5.SplitJob },
  { id: "UsesList", start: 347.05, end: 358.21, Component: A5.UsesList },
  { id: "RightJob", start: 358.21, end: 366.71, Component: A5.RightJob },
  { id: "Available", start: 366.71, end: 376.45, Component: A5.Available },
  { id: "CheapestToken", start: 376.45, end: AUDIO_DURATION, Component: A5.CheapestToken },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
