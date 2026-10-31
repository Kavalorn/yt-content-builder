import type React from "react";
import * as A1 from "./scenes/Act1Prophecies";
import * as A2 from "./scenes/Act2Tiers";
import * as A3 from "./scenes/Act3Evidence";
import * as A4 from "./scenes/Act4NeverSkilling";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-72 voice-over. */
export const AUDIO_DURATION = 283.55;

/** End card, after the narration stops. */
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
 * phrases rather than over them. Act boundaries follow the audio chunks.
 *
 * Act 1 (0–73s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Two prophecies, one paradox ───────────────────────
  { id: "TwoProphecies", start: 0, end: 19.7, Component: A1.TwoProphecies },
  { id: "WhichTuesday", start: 19.7, end: 28.26, Component: A1.WhichTuesday },
  { id: "NinetyFive", start: 28.26, end: 34.96, Component: A1.NinetyFive },
  { id: "QuietlyDeskilling", start: 34.96, end: 39.7, Component: A1.QuietlyDeskilling },
  { id: "Ironies1983", start: 39.7, end: 49.64, Component: A1.Ironies1983 },
  { id: "OperatorParadox", start: 49.64, end: 73.42, Component: A1.OperatorParadox },

  // ── Act 2 · The three-tier trap ───────────────────────────────
  { id: "SameParadox", start: 73.42, end: 79.12, Component: A2.SameParadox },
  { id: "AlreadyAutomated", start: 79.12, end: 100.48, Component: A2.AlreadyAutomated },
  { id: "ThreeTiers", start: 100.48, end: 118.18, Component: A2.ThreeTiers },
  { id: "ThreeAM", start: 118.18, end: 123.6, Component: A2.ThreeAM },
  { id: "TheTrap", start: 123.6, end: 132.84, Component: A2.TheTrap },
  { id: "Reps", start: 132.84, end: 143.35, Component: A2.Reps },

  // ── Act 3 · The evidence ──────────────────────────────────────
  { id: "CaseFiles", start: 143.35, end: 151.71, Component: A3.CaseFiles },
  { id: "Endoscopy", start: 151.71, end: 168.59, Component: A3.Endoscopy },
  { id: "Autopilot", start: 168.59, end: 186.91, Component: A3.Autopilot },
  { id: "AllGreen", start: 186.91, end: 204.27, Component: A3.AllGreen },
  { id: "Wednesday", start: 204.27, end: 213.81, Component: A3.Wednesday },

  // ── Act 4 · Never-skilling, and two fixes ─────────────────────
  { id: "NeverSkilling", start: 213.81, end: 224.55, Component: A4.NeverSkilling },
  { id: "BrokenPipeline", start: 224.55, end: 235.69, Component: A4.BrokenPipeline },
  { id: "ViciousCycle", start: 235.69, end: 242.83, Component: A4.ViciousCycle },
  { id: "DeliberateInefficiency", start: 242.83, end: 262.13, Component: A4.DeliberateInefficiency },
  { id: "InTheLoop", start: 262.13, end: 278.01, Component: A4.InTheLoop },
  { id: "SharpEngineer", start: 278.01, end: AUDIO_DURATION, Component: A4.SharpEngineer },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
