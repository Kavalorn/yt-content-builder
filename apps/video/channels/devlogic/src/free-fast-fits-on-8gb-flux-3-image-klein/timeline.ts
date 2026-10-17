import type React from "react";
import * as A1 from "./scenes/Act1Pitch";
import * as A2 from "./scenes/Act2Size";
import * as A3 from "./scenes/Act3Free";
import * as A4 from "./scenes/Act4Fits";
import * as A5 from "./scenes/Act5Fast";
import * as A6 from "./scenes/Act6Conditions";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-59 voice-over. */
export const AUDIO_DURATION = 509.48;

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
 * Act boundaries are the audio chunk boundaries and cannot move. Every scene
 * boundary sits on a sentence start, so cuts land between phrases.
 *
 * Act 1 (0–83 s) is the retention gate — CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The pitch on a sticker ────────────────────────────
  { id: "FivePointSix", start: 0, end: 8.54, Component: A1.FivePointSix },
  { id: "OutranksBigger", start: 8.54, end: 20.5, Component: A1.OutranksBigger },
  { id: "ThePitch", start: 20.5, end: 28.82, Component: A1.ThePitch },
  { id: "ThreeClaims", start: 28.82, end: 59.78, Component: A1.ThreeClaims },
  { id: "ThreeQuestions", start: 59.78, end: 74.58, Component: A1.ThreeQuestions },
  { id: "YourCall", start: 74.58, end: 83.25, Component: A1.YourCall },

  // ── Act 2 · Size first ────────────────────────────────────────
  { id: "SmallestOnBoard", start: 83.25, end: 98.65, Component: A2.SmallestOnBoard },
  { id: "FewerButBetter", start: 98.65, end: 116.87, Component: A2.FewerButBetter },
  { id: "InternalCaveat", start: 116.87, end: 125.59, Component: A2.InternalCaveat },
  { id: "NoFeaturesLost", start: 125.59, end: 145.31, Component: A2.NoFeaturesLost },
  { id: "GroundedTraining", start: 145.31, end: 159.51, Component: A2.GroundedTraining },
  { id: "SmallIsStrategy", start: 159.51, end: 169.13, Component: A2.SmallIsStrategy },

  // ── Act 3 · Claim one: free ───────────────────────────────────
  { id: "ClaimOneFree", start: 169.13, end: 186.0, Component: A3.ClaimOneFree },
  { id: "RevenueLine", start: 186.0, end: 203.46, Component: A3.RevenueLine },
  { id: "CostsNothing", start: 203.46, end: 211.36, Component: A3.CostsNothing },
  { id: "TwoCheckpoints", start: 211.36, end: 221.78, Component: A3.TwoCheckpoints },
  { id: "LoraDayOne", start: 221.78, end: 239.42, Component: A3.LoraDayOne },
  { id: "Subscribe", start: 239.42, end: 250.19, Component: A3.Subscribe },

  // ── Act 4 · Claim two: fits on 8 GB ───────────────────────────
  { id: "BytesPerWeight", start: 250.19, end: 263.59, Component: A4.BytesPerWeight },
  { id: "DoesNotFit", start: 263.59, end: 272.61, Component: A4.DoesNotFit },
  { id: "HalfTheSize", start: 272.61, end: 294.67, Component: A4.HalfTheSize },
  { id: "TheFloor", start: 294.67, end: 312.65, Component: A4.TheFloor },
  { id: "OwnMachine", start: 312.65, end: 334.63, Component: A4.OwnMachine },
  { id: "HalfOfUsable", start: 334.63, end: 339.11, Component: A4.HalfOfUsable },

  // ── Act 5 · Claim three: fast ─────────────────────────────────
  { id: "FewerSteps", start: 339.11, end: 352.32, Component: A5.FewerSteps },
  { id: "ConsumerRace", start: 352.32, end: 366.2, Component: A5.ConsumerRace },
  { id: "DataCenter", start: 366.2, end: 377.08, Component: A5.DataCenter },
  { id: "SpeedFrontier", start: 377.08, end: 396.14, Component: A5.SpeedFrontier },
  { id: "WhereTheClockStarts", start: 396.14, end: 411.08, Component: A5.WhereTheClockStarts },
  { id: "NotLevel", start: 411.08, end: 424.42, Component: A5.NotLevel },

  // ── Act 6 · Three conditions, and who it is for ───────────────
  { id: "ThreeConditions", start: 424.42, end: 445.39, Component: A6.ThreeConditions },
  { id: "PickYourPath", start: 445.39, end: 463.03, Component: A6.PickYourPath },
  { id: "HostedApi", start: 463.03, end: 478.59, Component: A6.HostedApi },
  { id: "DayOneTooling", start: 478.59, end: 489.31, Component: A6.DayOneTooling },
  { id: "FamilyLine", start: 489.31, end: 501.61, Component: A6.FamilyLine },
  { id: "UnderYourDesk", start: 501.61, end: AUDIO_DURATION, Component: A6.UnderYourDesk },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
