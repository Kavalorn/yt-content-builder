import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2OutOfMemory";
import * as A3 from "./scenes/Act3Leftovers";
import * as A4 from "./scenes/Act4Stall";
import * as A5 from "./scenes/Act5Leak";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/php-8-5-12-patches-two-critical-rce-bugs-voice.wav */
export const AUDIO_DURATION = 381.38;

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
 * phrases. Act boundaries are the chunk boundaries of the recording.
 *
 * Act 1 (0–70s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · One request ───────────────────────────────────────
  { id: "OneRequest", start: 0, end: 13.7, Component: A1.OneRequest },
  { id: "TwoCritical", start: 13.7, end: 17.18, Component: A1.TwoCritical },
  { id: "OldRootCause", start: 17.18, end: 29.9, Component: A1.OldRootCause },
  { id: "EverythingLeaked", start: 29.9, end: 45.94, Component: A1.EverythingLeaked },
  { id: "UpdateFirst", start: 45.94, end: 61.82, Component: A1.UpdateFirst },
  { id: "ComeBack", start: 61.82, end: 70.75, Component: A1.ComeBack },

  // ── Act 2 · Bug one: out of memory ────────────────────────────
  { id: "BugOne", start: 70.75, end: 74.71, Component: A2.BugOne },
  { id: "Ceiling", start: 74.71, end: 86.67, Component: A2.Ceiling },
  { id: "HalfBuilt", start: 86.67, end: 111.63, Component: A2.HalfBuilt },
  { id: "BeforeYourCode", start: 111.63, end: 128.67, Component: A2.BeforeYourCode },
  { id: "TwoDoors", start: 128.67, end: 138.46, Component: A2.TwoDoors },

  // ── Act 3 · Bug two: leftovers ────────────────────────────────
  { id: "Worker", start: 138.46, end: 162.4, Component: A3.Worker },
  { id: "Escalation", start: 162.4, end: 175.44, Component: A3.Escalation },
  { id: "SharedTrunk", start: 175.44, end: 191.42, Component: A3.SharedTrunk },
  { id: "CostOfTouching", start: 191.42, end: 200.02, Component: A3.CostOfTouching },
  { id: "Subscribe", start: 200.02, end: 206.52, Component: A3.Subscribe },
  { id: "TookTooLong", start: 206.52, end: 210.64, Component: A3.TookTooLong },

  // ── Act 4 · The stall ─────────────────────────────────────────
  { id: "StructuralFailure", start: 210.64, end: 216.08, Component: A4.StructuralFailure },
  { id: "TheAudit", start: 216.08, end: 238.6, Component: A4.TheAudit },
  { id: "ThreeFixes", start: 238.6, end: 258.64, Component: A4.ThreeFixes },
  { id: "SameDay", start: 258.64, end: 280.88, Component: A4.SameDay },
  { id: "AiTriage", start: 280.88, end: 301.95, Component: A4.AiTriage },

  // ── Act 5 · The leak ──────────────────────────────────────────
  { id: "Leak", start: 301.95, end: 321.39, Component: A5.Leak },
  { id: "PulledForward", start: 321.39, end: 334.23, Component: A5.PulledForward },
  { id: "ExploitVideo", start: 334.23, end: 344.95, Component: A5.ExploitVideo },
  { id: "EarlyImages", start: 344.95, end: 363.83, Component: A5.EarlyImages },
  { id: "Lesson", start: 363.83, end: 379.73, Component: A5.Lesson },
  { id: "UpdateNow", start: 379.73, end: AUDIO_DURATION, Component: A5.UpdateNow },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
