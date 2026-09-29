import type React from "react";
import * as A1 from "./scenes/Act1Problem";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-13/yt-video-13.wav */
export const AUDIO_DURATION = 66.48;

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
export const rel = (start: number) => (t: number) =>
  Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * Scene boundaries follow the sentence timings in
 * `base_assets/yt-video-13/yt-video-13.toon`. Every boundary sits on a
 * sentence start, so cuts land in the gaps between phrases rather than over
 * them. This is a single-act explainer with a retention gate in the first 12s.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The problem ───────────────────────────────────────
  {
    id: "Symptom",
    start: 0,
    end: 12.3,
    Component: A1.Symptom,
  },
  {
    id: "WhyItHappens",
    start: 12.3,
    end: 31.42,
    Component: A1.WhyItHappens,
  },
  {
    id: "TrainingLimitations",
    start: 31.42,
    end: 53.26,
    Component: A1.TrainingLimitations,
  },
  {
    id: "TheFix",
    start: 53.26,
    end: AUDIO_DURATION,
    Component: A1.TheFix,
  },

  // ── End card ──────────────────────────────────────────────────
  {
    id: "Outro",
    start: AUDIO_DURATION,
    end: TOTAL_DURATION,
    Component: OutroScene.Outro,
  },
];
