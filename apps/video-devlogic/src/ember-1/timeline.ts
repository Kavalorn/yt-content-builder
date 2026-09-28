import type React from "react";
import * as A1 from "./scenes/Act1ThinkingTax";
import * as A2 from "./scenes/Act2EffortDial";
import * as A3 from "./scenes/Act3WorthKeeping";
import * as A4 from "./scenes/Act4Receipts";
import * as A5 from "./scenes/Act5Traffic";
import * as A6 from "./scenes/Act6Dogfood";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-34/ember-1-voice.wav */
export const AUDIO_DURATION = 487.9;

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
 * Scene boundaries sit on the first sentence of a narration phrase, taken from
 * the sentence timings of `base_assets/yt-video-34/ember-1-voice.wav`; the act
 * boundaries are the chunk starts of the recording (0 · 81.15 · 163.66 ·
 * 240.88 · 334.27 · 416.78). Every cut therefore lands in a gap between
 * phrases rather than over one, and each act opens on its own thesis line.
 *
 * Act 1 carries the retention gate (CLAUDE.md rule 4): a number, then the
 * bill it implies, then the answer — before the model is even named.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The thinking tax ──────────────────────────────────
  { id: "ThinkingTax", start: 0, end: 21.86, Component: A1.ThinkingTax },
  { id: "SquareOfTurns", start: 21.86, end: 34.36, Component: A1.SquareOfTurns },
  { id: "BilledEveryStep", start: 34.36, end: 46.56, Component: A1.BilledEveryStep },
  { id: "UncomfortableQuestion", start: 46.56, end: 54.62, Component: A1.UncomfortableQuestion },
  { id: "EmberAnswer", start: 54.62, end: 71.2, Component: A1.EmberAnswer },
  { id: "SwappedIn", start: 71.2, end: 81.15, Component: A1.SwappedIn },

  // ── Act 2 · The effort dial that did not work ─────────────────
  { id: "EffortDial", start: 81.15, end: 92.47, Component: A2.EffortDial },
  { id: "NoMiddle", start: 92.47, end: 100.45, Component: A2.NoMiddle },
  { id: "WhatUsersWanted", start: 100.45, end: 117.47, Component: A2.WhatUsersWanted },
  { id: "TrainingCampaign", start: 117.47, end: 135.89, Component: A2.TrainingCampaign },
  { id: "Serverless", start: 135.89, end: 149.79, Component: A2.Serverless },
  { id: "OwnData", start: 149.79, end: 163.66, Component: A2.OwnData },

  // ── Act 3 · What is worth keeping ─────────────────────────────
  { id: "MoreThanDiet", start: 163.66, end: 171.2, Component: A3.MoreThanDiet },
  { id: "WorthKeeping", start: 171.2, end: 185.26, Component: A3.WorthKeeping },
  { id: "NotWorthKeeping", start: 185.26, end: 200.14, Component: A3.NotWorthKeeping },
  { id: "TaskShape", start: 200.14, end: 216.22, Component: A3.TaskShape },
  { id: "OnPolicy", start: 216.22, end: 221.1, Component: A3.OnPolicy },
  { id: "ThirtyFiveFifty", start: 221.1, end: 233.44, Component: A3.ThirtyFiveFifty },
  { id: "Subscribe", start: 233.44, end: 240.88, Component: A3.Subscribe },

  // ── Act 4 · The receipts ──────────────────────────────────────
  { id: "PriceList", start: 240.88, end: 257.66, Component: A4.PriceList },
  { id: "ThinkingIsOutput", start: 257.66, end: 266.9, Component: A4.ThinkingIsOutput },
  { id: "Pareto", start: 266.9, end: 284.94, Component: A4.Pareto },
  { id: "TerminalBench", start: 284.94, end: 296.12, Component: A4.TerminalBench },
  { id: "BenchmarksSheet", start: 296.12, end: 316.58, Component: A4.BenchmarksSheet },
  { id: "MostCostOptimized", start: 316.58, end: 334.27, Component: A4.MostCostOptimized },

  // ── Act 5 · Live traffic ──────────────────────────────────────
  { id: "ProxyToTraffic", start: 334.27, end: 343.97, Component: A5.ProxyToTraffic },
  { id: "BothCustomers", start: 343.97, end: 356.81, Component: A5.BothCustomers },
  { id: "TieTest", start: 356.81, end: 371.19, Component: A5.TieTest },
  { id: "FewerSteps", start: 371.19, end: 389.43, Component: A5.FewerSteps },
  { id: "Bedside", start: 389.43, end: 416.78, Component: A5.Bedside },

  // ── Act 6 · Nobody noticed ────────────────────────────────────
  { id: "Dogfood", start: 416.78, end: 436.48, Component: A6.Dogfood },
  { id: "Invisible", start: 436.48, end: 446.02, Component: A6.Invisible },
  { id: "Release", start: 446.02, end: 458.84, Component: A6.Release },
  { id: "BuildYourOwn", start: 458.84, end: 466.42, Component: A6.BuildYourOwn },
  { id: "RealStory", start: 466.42, end: 478.76, Component: A6.RealStory },
  { id: "HalfTheThinking", start: 478.76, end: 487.9, Component: A6.HalfTheThinking },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];