import type React from "react";
import * as A1 from "./scenes/Act1Symptom";
import * as A2 from "./scenes/Act2Mechanisms";
import * as A3 from "./scenes/Act3Fix";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-4/yt-video-4.wav */
export const AUDIO_DURATION = 191.87;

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
 * `base_assets/yt-video-4/yt-video-4.toon`, and the two act boundaries
 * (60.81, 130.44) follow the block alignment in `timeline.csv` — both sit in
 * silence with a phrase either side. Every other boundary sits on a sentence
 * start, so cuts land in the gaps between phrases rather than over them.
 *
 * Act 1 (0–60.81s) is the retention gate — see CLAUDE.md rule 4. It opens on
 * black with no branding; `Overlay` is the first thing the viewer sees that
 * was not earned by the argument.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The symptom ───────────────────────────────────────
  { id: "TenSecondDemo", start: 0, end: 8.96, Component: A1.TenSecondDemo },
  {
    id: "NarratorChanges",
    start: 8.96,
    end: 20.64,
    Component: A1.NarratorChanges,
  },
  {
    id: "PitchRoomPace",
    start: 20.64,
    end: 25.58,
    Component: A1.PitchRoomPace,
  },
  { id: "ACousin", start: 25.58, end: 34.92, Component: A1.ACousin },
  { id: "SoloReview", start: 34.92, end: 46.52, Component: A1.SoloReview },
  {
    id: "StitchedTogether",
    start: 46.52,
    end: 60.81,
    Component: A1.StitchedTogether,
  },

  // ── Act 2 · The two mechanisms ────────────────────────────────
  { id: "TrainingData", start: 60.81, end: 76.19, Component: A2.TrainingData },
  {
    id: "OneBreathAtATime",
    start: 76.19,
    end: 86.51,
    Component: A2.OneBreathAtATime,
  },
  {
    id: "ContextWindow",
    start: 86.51,
    end: 94.69,
    Component: A2.ContextWindow,
  },
  {
    id: "QuietlySplits",
    start: 94.69,
    end: 105.11,
    Component: A2.QuietlySplits,
  },
  { id: "ErrorWalks", start: 105.11, end: 121.05, Component: A2.ErrorWalks },
  {
    id: "SubscribeAndTease",
    start: 121.05,
    end: 130.44,
    Component: A2.SubscribeAndTease,
  },

  // ── Act 3 · What shipped, what was pulled, what to do ─────────
  {
    id: "VibeVoiceProof",
    start: 130.44,
    end: 146.48,
    Component: A3.VibeVoiceProof,
  },
  {
    id: "RemovalNotice",
    start: 146.48,
    end: 157.76,
    Component: A3.RemovalNotice,
  },
  {
    id: "CheckTheStatus",
    start: 157.76,
    end: 164.0,
    Component: A3.CheckTheStatus,
  },
  { id: "TheBoringFix", start: 164.0, end: 179.72, Component: A3.TheBoringFix },
  { id: "EndToEnd", start: 179.72, end: 185.26, Component: A3.EndToEnd },
  {
    id: "NotSolvedYet",
    start: 185.26,
    end: AUDIO_DURATION,
    Component: A3.NotSolvedYet,
  },

  // ── End card ──────────────────────────────────────────────────
  {
    id: "Outro",
    start: AUDIO_DURATION,
    end: TOTAL_DURATION,
    Component: OutroScene.Outro,
  },
];
