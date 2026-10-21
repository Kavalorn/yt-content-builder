import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Timeline";
import * as A3 from "./scenes/Act3Cost";
import * as A4 from "./scenes/Act4Defense";
import * as A5 from "./scenes/Act5Pacing";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-65 voice-over. */
export const AUDIO_DURATION = 363.57;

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
 * boundaries follow the chunk boundaries of the recording, so cuts land in the
 * gaps between phrases rather than over them.
 *
 * Act 1 (0–70s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open: the model that didn't ship ─────────────
  { id: "Ahead", start: 0, end: 8.2, Component: A1.Ahead },
  { id: "Held", start: 8.2, end: 15.52, Component: A1.Held },
  { id: "FourMonths", start: 15.52, end: 23.72, Component: A1.FourMonths },
  { id: "OnRecord", start: 23.72, end: 43.78, Component: A1.OnRecord },
  { id: "HeadStart", start: 43.78, end: 52.36, Component: A1.HeadStart },
  { id: "Cyber", start: 52.36, end: 63.58, Component: A1.Cyber },
  { id: "RealQuestion", start: 63.58, end: 70.67, Component: A1.RealQuestion },

  // ── Act 2 · The timeline: disclosure for a whole model ────────
  { id: "Rollout", start: 70.67, end: 100.09, Component: A2.Rollout },
  { id: "Disclosure", start: 100.09, end: 118.03, Component: A2.Disclosure },
  { id: "Trade", start: 118.03, end: 124.11, Component: A2.Trade },
  { id: "Deluge", start: 124.11, end: 144.28, Component: A2.DelugeScene },

  // ── Act 3 · The cost: a lead melts ────────────────────────────
  { id: "Melt", start: 144.28, end: 158.46, Component: A3.Melt },
  { id: "ClockRuns", start: 158.46, end: 173.18, Component: A3.ClockRuns },
  { id: "Closer", start: 173.18, end: 182.54, Component: A3.Closer },
  { id: "Phrasing", start: 182.54, end: 191.14, Component: A3.Phrasing },
  { id: "Leverage", start: 191.14, end: 214.2, Component: A3.Leverage },

  // ── Act 4 · The defense: nine decisions ───────────────────────
  { id: "Defense", start: 214.2, end: 229.5, Component: A4.Defense },
  { id: "NineDecisions", start: 229.5, end: 251.5, Component: A4.NineDecisions },
  { id: "Subscribe", start: 251.5, end: 258.56, Component: A4.Subscribe },
  { id: "Skeptic", start: 258.56, end: 272.56, Component: A4.Skeptic },
  { id: "NotClean", start: 272.56, end: 278.46, Component: A4.NotClean },
  { id: "Restraint", start: 278.46, end: 289.97, Component: A4.Restraint },

  // ── Act 5 · Pacing: launch date ≠ the day it exists ───────────
  { id: "Pacing", start: 289.97, end: 306.83, Component: A5.Pacing },
  { id: "Template", start: 306.83, end: 316.17, Component: A5.Template },
  { id: "Veto", start: 316.17, end: 329.85, Component: A5.Veto },
  { id: "TwoClocks", start: 329.85, end: 341.01, Component: A5.TwoClocks },
  { id: "Habit", start: 341.01, end: 347.21, Component: A5.Habit },
  { id: "Record", start: 347.21, end: AUDIO_DURATION, Component: A5.Record },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
