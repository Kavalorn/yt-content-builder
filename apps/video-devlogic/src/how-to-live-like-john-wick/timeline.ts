import type React from "react";
import * as A1 from "./scenes/Act1TheCode";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-15/yt-video-15.wav */
export const AUDIO_DURATION = 66.61;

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
 * `base_assets/yt-video-15/yt-video-15.toon`. Every boundary sits on a
 * sentence start, so cuts land in the gaps between phrases rather than over
 * them. `timeline.csv` has a single block (0 → 66.611) — this whole 67s
 * narration is one act, played as one continuous retention-first short.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The code ─────────────────────────────────────────
  { id: "NeverRaisesVoice", start: 0, end: 12.84, Component: A1.NeverRaisesVoice },
  { id: "DisciplineIsBoring", start: 12.84, end: 19.4, Component: A1.DisciplineIsBoring },
  { id: "EatSleepLoyalty", start: 19.4, end: 30.98, Component: A1.EatSleepLoyalty },
  { id: "SubscribeCTA", start: 30.98, end: 37.16, Component: A1.SubscribeCTA },
  { id: "CalmNotAngry", start: 37.16, end: 47.54, Component: A1.CalmNotAngry },
  { id: "TheCode", start: 47.54, end: 60.68, Component: A1.TheCode },
  { id: "Verdict", start: 60.68, end: AUDIO_DURATION, Component: A1.Verdict },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
