import type React from "react";
import * as A1 from "./scenes/Act1Updater";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-53/yt-video-53.wav */
export const AUDIO_DURATION = 59.36;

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
 * The whole film is one audio chunk, so it is one act. Every scene boundary
 * sits on a sentence start, so cuts land in the gaps between phrases rather
 * than over them. The first two scenes are the retention gate — see
 * CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The updater nobody asked for ──────────────────────
  { id: "WindowsClosed", start: 0, end: 5.54, Component: A1.WindowsClosed },
  { id: "SilentDaemon", start: 5.54, end: 16.36, Component: A1.SilentDaemon },
  { id: "UpdateLoop", start: 16.36, end: 26.18, Component: A1.UpdateLoop },
  { id: "KilledTurn", start: 26.18, end: 32.3, Component: A1.KilledTurn },
  { id: "Subscribe", start: 32.3, end: 35.4, Component: A1.Subscribe },
  { id: "OwnCopy", start: 35.4, end: 45.44, Component: A1.OwnCopy },
  { id: "OfficialRecord", start: 45.44, end: 51.88, Component: A1.OfficialRecord },
  { id: "OneFlag", start: 51.88, end: AUDIO_DURATION, Component: A1.OneFlag },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
