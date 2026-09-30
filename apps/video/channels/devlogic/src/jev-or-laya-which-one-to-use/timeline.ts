import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Scoreboard";
import * as A3 from "./scenes/Act3WhenJevWins";
import * as A4 from "./scenes/Act4WhenLayaWins";
import * as A5 from "./scenes/Act5HowToChoose";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-35 voice-over. */
export const AUDIO_DURATION = 376.96;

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
 * phrases rather than over them. Act boundaries are the audio chunk
 * boundaries; the short silence between two chunks belongs to the scene that
 * precedes it.
 *
 * Act 1 (0–73s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Two models, one test ──────────────────────────────
  { id: "ColdScore", start: 0, end: 10.18, Component: A1.ColdScore },
  { id: "ItIsnt", start: 10.18, end: 20.0, Component: A1.ItIsnt },
  { id: "MeetThem", start: 20.0, end: 31.4, Component: A1.MeetThem },
  { id: "Narrower", start: 31.4, end: 44.78, Component: A1.Narrower },
  { id: "TypedCalls", start: 44.78, end: 59.84, Component: A1.TypedCalls },
  { id: "YourLine", start: 59.84, end: 73.7, Component: A1.YourLine },

  // ── Act 2 · The scoreboard ────────────────────────────────────
  { id: "Scoreboard", start: 73.7, end: 92.38, Component: A2.Scoreboard },
  { id: "Standings", start: 92.38, end: 107.02, Component: A2.Standings },
  { id: "Calibration", start: 107.02, end: 123.8, Component: A2.Calibration },
  { id: "FinePrint", start: 123.8, end: 141.08, Component: A2.FinePrint },

  // ── Act 3 · When Jev wins ─────────────────────────────────────
  { id: "ZeroShot", start: 141.08, end: 159.94, Component: A3.ZeroShot },
  { id: "LongInputs", start: 159.94, end: 172.38, Component: A3.LongInputs },
  { id: "WholeFile", start: 172.38, end: 195.46, Component: A3.WholeFile },
  { id: "NoGpuTeam", start: 195.46, end: 205.28, Component: A3.NoGpuTeam },
  { id: "Subscribe", start: 205.28, end: 213.52, Component: A3.Subscribe },
  { id: "NotAllowed", start: 213.52, end: 220.07, Component: A3.NotAllowed },

  // ── Act 4 · When Laya wins ────────────────────────────────────
  { id: "StaysInside", start: 220.07, end: 230.95, Component: A4.StaysInside },
  { id: "NotTheCeiling", start: 230.95, end: 238.87, Component: A4.NotTheCeiling },
  { id: "Languages", start: 238.87, end: 259.91, Component: A4.Languages },
  { id: "TwoRaces", start: 259.91, end: 282.55, Component: A4.TwoRaces },
  { id: "TrueCost", start: 282.55, end: 297.46, Component: A4.TrueCost },

  // ── Act 5 · How to choose ─────────────────────────────────────
  { id: "YourTraffic", start: 297.46, end: 303.44, Component: A5.YourTraffic },
  { id: "EvalSetup", start: 303.44, end: 323.26, Component: A5.EvalSetup },
  { id: "CoverageTrap", start: 323.26, end: 342.68, Component: A5.CoverageTrap },
  { id: "MeasureTails", start: 342.68, end: 355.38, Component: A5.MeasureTails },
  { id: "ShadowMode", start: 355.38, end: 361.52, Component: A5.ShadowMode },
  { id: "ShortVersion", start: 361.52, end: AUDIO_DURATION, Component: A5.ShortVersion },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
