import type React from "react";
import * as A1 from "./scenes/Act1ThreeCrowns";
import * as A2 from "./scenes/Act2ZeroShot";
import * as A3 from "./scenes/Act3Family";
import * as A4 from "./scenes/Act4Recipe";
import * as A5 from "./scenes/Act5FinePrint";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/mistral-s-209m-model-just-beat-every-tim-voice.wav */
export const AUDIO_DURATION = 362.81;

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
 * Scene boundaries sit on sentence starts; act boundaries are the chunk
 * boundaries of the recording (the short silences between acts belong to the
 * act that ends there). Act 1 (0–71s) is the retention gate — rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · A language lab that forecasts numbers ─────────────
  { id: "WordsToNumbers", start: 0, end: 11.82, Component: A1.WordsToNumbers },
  { id: "WhatItDecides", start: 11.82, end: 19.16, Component: A1.WhatItDecides },
  { id: "TinyOnCpu", start: 19.16, end: 30.36, Component: A1.TinyOnCpu },
  { id: "ThreeBoards", start: 30.36, end: 43.64, Component: A1.ThreeBoards },
  { id: "WhosBehind", start: 43.64, end: 60.06, Component: A1.WhosBehind },
  { id: "TwoThirds", start: 60.06, end: 71.23, Component: A1.TwoThirds },

  // ── Act 2 · What a zero-shot forecaster is ────────────────────
  { id: "OneSeriesOneModel", start: 71.23, end: 84.49, Component: A2.OneSeriesOneModel },
  { id: "FromScratch", start: 84.49, end: 95.13, Component: A2.FromScratch },
  { id: "PretrainOnce", start: 95.13, end: 109.77, Component: A2.PretrainOnce },
  { id: "TheFields", start: 109.77, end: 127.19, Component: A2.TheFields },
  { id: "PointClear", start: 127.19, end: 137.97, Component: A2.PointClear },
  { id: "NoPhotoFinish", start: 137.97, end: 145.1, Component: A2.NoPhotoFinish },

  // ── Act 3 · A family of four, on a CPU ────────────────────────
  { id: "FamilyOfFour", start: 145.1, end: 166.28, Component: A3.FamilyOfFour },
  { id: "ParetoFront", start: 166.28, end: 185.56, Component: A3.ParetoFront },
  { id: "CpuRace", start: 185.56, end: 197.4, Component: A3.CpuRace },
  { id: "SweetSpot", start: 197.4, end: 208.76, Component: A3.SweetSpot },
  { id: "LikeSubscribe", start: 208.76, end: 216.24, Component: A3.LikeSubscribe },

  // ── Act 4 · Three ideas worth stealing ────────────────────────
  { id: "ThreeIdeas", start: 216.24, end: 222.08, Component: A4.ThreeIdeas },
  { id: "SyntheticWorld", start: 222.08, end: 234.56, Component: A4.SyntheticWorld },
  { id: "LongContext", start: 234.56, end: 247.72, Component: A4.LongContext },
  { id: "InputRoles", start: 247.72, end: 271.76, Component: A4.InputRoles },
  { id: "KeepTheHistory", start: 271.76, end: 290.25, Component: A4.KeepTheHistory },

  // ── Act 5 · A band of futures, and the fine print ─────────────
  { id: "TwentyOneQuantiles", start: 290.25, end: 298.01, Component: A5.TwentyOneQuantiles },
  { id: "PumpSensors", start: 298.01, end: 312.97, Component: A5.PumpSensors },
  { id: "DiagnosisNotAlarm", start: 312.97, end: 330.21, Component: A5.DiagnosisNotAlarm },
  { id: "HonestPart", start: 330.21, end: 346.89, Component: A5.HonestPart },
  { id: "RunItYourself", start: 346.89, end: 357.33, Component: A5.RunItYourself },
  { id: "TopOfAllThree", start: 357.33, end: AUDIO_DURATION, Component: A5.TopOfAllThree },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
