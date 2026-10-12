import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Cost";
import * as A3 from "./scenes/Act3Treadmill";
import * as A4 from "./scenes/Act4Privacy";
import * as A5 from "./scenes/Act5Uncensored";
import * as A6 from "./scenes/Act6Batch";
import * as A7 from "./scenes/Act7Future";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-43 narration. */
export const AUDIO_DURATION = 571.92;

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
 * Every boundary sits on a sentence start, so cuts land in the gaps between
 * phrases. The audio leaves ~0.75 s of air between acts; the last scene of
 * each act runs into it rather than leaving the frame empty.
 *
 * Act 1 (0–31.7s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open ─────────────────────────────────────────
  { id: "HypeFeed", start: 0, end: 10.74, Component: A1.HypeFeed },
  { id: "TheBill", start: 10.74, end: 14.2, Component: A1.TheBill },
  { id: "AlmostEveryone", start: 14.2, end: 23.08, Component: A1.AlmostEveryone },
  { id: "ThreeExceptions", start: 23.08, end: 31.71, Component: A1.ThreeExceptions },

  // ── Act 2 · What the hardware costs ───────────────────────────
  { id: "TwoCards", start: 31.71, end: 51.25, Component: A2.TwoCards },
  { id: "OneIsNotEnough", start: 51.25, end: 63.87, Component: A2.OneIsNotEnough },
  { id: "TheBudget", start: 63.87, end: 71.15, Component: A2.TheBudget },
  { id: "RentTheFrontier", start: 71.15, end: 87.29, Component: A2.RentTheFrontier },
  { id: "NeverBreaksEven", start: 87.29, end: 101.33, Component: A2.NeverBreaksEven },
  { id: "LosingValue", start: 101.33, end: 115.18, Component: A2.LosingValue },

  // ── Act 3 · The treadmill ─────────────────────────────────────
  { id: "OtherHalf", start: 115.18, end: 124.68, Component: A3.OtherHalf },
  { id: "LockedInStone", start: 124.68, end: 141.46, Component: A3.LockedInStone },
  { id: "EveryFewMonths", start: 141.46, end: 153.96, Component: A3.EveryFewMonths },
  { id: "Treadmill", start: 153.96, end: 177.1, Component: A3.Treadmill },
  { id: "BrokenDependency", start: 177.1, end: 189.26, Component: A3.BrokenDependency },
  { id: "Bargain", start: 189.26, end: 204.91, Component: A3.Bargain },

  // ── Act 4 · Scenario one: privacy ─────────────────────────────
  { id: "Subscribe", start: 204.91, end: 217.63, Component: A4.Subscribe },
  { id: "ChapterPrivacy", start: 217.63, end: 224.57, Component: A4.ChapterPrivacy },
  { id: "TheBoundary", start: 224.57, end: 238.91, Component: A4.TheBoundary },
  { id: "CheapInsurance", start: 238.91, end: 259.39, Component: A4.CheapInsurance },
  { id: "StaysYours", start: 259.39, end: 278.39, Component: A4.StaysYours },
  { id: "APromise", start: 278.39, end: 292.09, Component: A4.APromise },
  { id: "AirGap", start: 292.09, end: 308.5, Component: A4.AirGap },

  // ── Act 5 · Scenario two: unrestricted generation ─────────────
  { id: "ChapterUncensored", start: 308.5, end: 316.78, Component: A5.ChapterUncensored },
  { id: "Guardrails", start: 316.78, end: 331.68, Component: A5.Guardrails },
  { id: "Refused", start: 331.68, end: 351.26, Component: A5.Refused },
  { id: "NoLecture", start: 351.26, end: 363.24, Component: A5.NoLecture },
  { id: "NoOversight", start: 363.24, end: 382.92, Component: A5.NoOversight },
  { id: "PaysForItself", start: 382.92, end: 390.29, Component: A5.PaysForItself },

  // ── Act 6 · Scenario three: batch at volume ───────────────────
  { id: "ChapterBatch", start: 390.29, end: 398.83, Component: A6.ChapterBatch },
  { id: "Metered", start: 398.83, end: 429.81, Component: A6.Metered },
  { id: "MathFlips", start: 429.81, end: 450.77, Component: A6.MathFlips },
  { id: "ThreeMonths", start: 450.77, end: 470.59, Component: A6.ThreeMonths },
  { id: "Reckless", start: 470.59, end: 477.36, Component: A6.Reckless },

  // ── Act 7 · Where this ends up ────────────────────────────────
  { id: "Endgame", start: 477.36, end: 493.92, Component: A7.Endgame },
  { id: "PocketFrontier", start: 493.92, end: 511.36, Component: A7.PocketFrontier },
  { id: "NoTower", start: 511.36, end: 523.92, Component: A7.NoTower },
  { id: "GoalpostMoves", start: 523.92, end: 543.58, Component: A7.GoalpostMoves },
  { id: "BothTiers", start: 543.58, end: 564.48, Component: A7.BothTiers },
  { id: "YourRig", start: 564.48, end: AUDIO_DURATION, Component: A7.YourRig },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
