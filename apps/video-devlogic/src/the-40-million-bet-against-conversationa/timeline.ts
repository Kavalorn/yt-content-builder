import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2TwoSystems";
import * as A3 from "./scenes/Act3ParallelSampler";
import * as A4 from "./scenes/Act4SpeedAndPrice";
import * as A5 from "./scenes/Act5Calibration";
import * as A6 from "./scenes/Act6StateEngineering";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/the-40-million-bet-against-conversationa-voice.wav */
export const AUDIO_DURATION = 467.08;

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
 * Act boundaries are the chunk boundaries of the recording and cannot move.
 * Every scene boundary inside an act sits on the start of a spoken sentence,
 * so a cut always lands in the gap between phrases rather than over one.
 *
 * Act 1 (0–28s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The bet ───────────────────────────────────────────
  { id: "FortyMillion", start: 0, end: 8.96, Component: A1.FortyMillion },
  { id: "Bottleneck", start: 8.96, end: 15.6, Component: A1.Bottleneck },
  { id: "RefusesToWrite", start: 15.6, end: 20.7, Component: A1.RefusesToWrite },
  { id: "NoExplanation", start: 20.7, end: 28.43, Component: A1.NoExplanation },

  // ── Act 2 · Two systems, one architecture ─────────────────────
  { id: "TwoSystems", start: 28.43, end: 41.99, Component: A2.TwoSystems },
  { id: "SystemOne", start: 41.99, end: 55.45, Component: A2.SystemOne },
  { id: "SystemTwo", start: 55.45, end: 67.59, Component: A2.SystemTwo },
  { id: "OneArchitecture", start: 67.59, end: 84.63, Component: A2.OneArchitecture },
  { id: "RestaurantTip", start: 84.63, end: 103.77, Component: A2.RestaurantTip },
  { id: "Founders", start: 103.77, end: 119.81, Component: A2.Founders },

  // ── Act 3 · Jev and the parallel sampler ──────────────────────
  { id: "MeetJev", start: 119.81, end: 130.25, Component: A3.MeetJev },
  { id: "OneWordAtATime", start: 130.25, end: 143.67, Component: A3.OneWordAtATime },
  { id: "FiftySteps", start: 143.67, end: 157.67, Component: A3.FiftySteps },
  { id: "ParallelSampler", start: 157.67, end: 177.27, Component: A3.ParallelSampler },
  { id: "StrictTypes", start: 177.27, end: 192.45, Component: A3.StrictTypes },
  { id: "SpeedNeedsTrust", start: 192.45, end: 199.51, Component: A3.SpeedNeedsTrust },

  // ── Act 4 · What milliseconds buy ─────────────────────────────
  { id: "Subscribe", start: 199.51, end: 206.91, Component: A4.Subscribe },
  { id: "LatencyScale", start: 206.91, end: 220.09, Component: A4.LatencyScale },
  { id: "DoomLoop", start: 220.09, end: 244.59, Component: A4.DoomLoop },
  { id: "Economics", start: 244.59, end: 271.89, Component: A4.Economics },
  { id: "WikipediaPaths", start: 271.89, end: 283.37, Component: A4.WikipediaPaths },
  { id: "HalfTheBattle", start: 283.37, end: 291.54, Component: A4.HalfTheBattle },

  // ── Act 5 · The zero-hallucination claim ──────────────────────
  { id: "TheClaim", start: 291.54, end: 301.06, Component: A5.TheClaim },
  { id: "TrainedToSoundSure", start: 301.06, end: 320.9, Component: A5.TrainedToSoundSure },
  { id: "BrierScore", start: 320.9, end: 340.0, Component: A5.BrierScore },
  { id: "NineOutOfTen", start: 340.0, end: 346.96, Component: A5.NineOutOfTen },
  { id: "ClosedDomain", start: 346.96, end: 362.42, Component: A5.ClosedDomain },
  { id: "ConfidenceRouting", start: 362.42, end: 384.44, Component: A5.ConfidenceRouting },

  // ── Act 6 · State engineering ─────────────────────────────────
  { id: "PromptEra", start: 384.44, end: 399.2, Component: A6.PromptEra },
  { id: "StateEngineering", start: 399.2, end: 412.12, Component: A6.StateEngineering },
  { id: "LogicGate", start: 412.12, end: 418.0, Component: A6.LogicGate },
  { id: "TwoDirections", start: 418.0, end: 430.18, Component: A6.TwoDirections },
  { id: "ProbabilitiesNotText", start: 430.18, end: 445.46, Component: A6.ProbabilitiesNotText },
  { id: "TheQuestion", start: 445.46, end: AUDIO_DURATION, Component: A6.TheQuestion },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
