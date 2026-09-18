import type React from "react";
import * as A1 from "./scenes/Act1Contention";
import * as A2 from "./scenes/Act2Queue";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-33/yt-video-33.wav */
export const AUDIO_DURATION = 55.06;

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
 * Scene boundaries follow the sentence timings in
 * base_assets/yt-video-33/timeline.csv; act boundaries follow the chunk
 * boundaries of the recording. Every boundary sits on a sentence start, so
 * cuts land in the gaps between phrases rather than over them.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Every service wants the card ────────────────────────
  { id: "GpuMagnet", start: 0, end: 4.78, Component: A1.GpuMagnet },
  { id: "ThreeModels", start: 4.78, end: 10.86, Component: A1.ThreeModels },
  { id: "TogetherCannot", start: 10.86, end: 15.2, Component: A1.TogetherCannot },
  { id: "OutOfMemory", start: 15.2, end: 19.82, Component: A1.OutOfMemory },
  { id: "BoringFix", start: 19.82, end: 22.54, Component: A1.BoringFix },
  { id: "LongLived", start: 22.54, end: 30.24, Component: A1.LongLived },

  // ── Act 2 · One queue, one GPU ───────────────────────────────────
  { id: "SingleQueue", start: 30.99, end: 34.37, Component: A2.SingleQueue },
  { id: "UnloadFree", start: 34.37, end: 39.19, Component: A2.UnloadFree },
  { id: "JobAlone", start: 39.19, end: 43.77, Component: A2.JobAlone },
  { id: "CancelWorks", start: 43.77, end: 45.75, Component: A2.CancelWorks },
  { id: "HealthCheck", start: 45.75, end: 52.39, Component: A2.HealthCheck },
  { id: "SimpleRules", start: 52.39, end: AUDIO_DURATION, Component: A2.SimpleRules },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
