import type React from "react";
import * as A1 from "./scenes/Act1Teleport";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-5/yt-video-5.wav */
export const AUDIO_DURATION = 60.55;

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
 * `timeline.csv` holds a single block (0 → 60.553), so the whole narration is
 * one act and every boundary below is a sentence start from
 * `base_assets/yt-video-5/yt-video-5.toon`. Cuts land in the gaps between
 * phrases rather than over them.
 *
 * 16 sentences in 60 s is the maximum available resolution, and the plan uses
 * all of it: one scene per sentence. The movement comments group them the way
 * `slide-plan.md` does — three pieces of advice between a cold open and a
 * close — but they are prose structure, not act boundaries.
 *
 * The whole film is the retention gate (CLAUDE.md rule 4); the first three
 * scenes carry it. The teleport itself is a 1-frame extinguish-at-A /
 * ignite-at-B, never a token sliding across the gap — a travelling dot is
 * exactly the physics the narration denies.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · How to teleport to the Moon ───────────────────────
  // · Movement A — cold open (0 → 15.08)
  { id: "ReachedSpace", start: 0, end: 4.46, Component: A1.ReachedSpace },
  {
    id: "MiciusReceipt",
    start: 4.46,
    end: 12.9,
    Component: A1.MiciusReceipt,
  },
  {
    id: "PracticalAdvice",
    start: 12.9,
    end: 15.08,
    Component: A1.PracticalAdvice,
  },

  // · Movement B — first advice: you do not travel (15.08 → 24.68)
  {
    id: "YouDoNotTravel",
    start: 15.08,
    end: 16.52,
    Component: A1.YouDoNotTravel,
  },
  {
    id: "MatterStaysInfoMoves",
    start: 16.52,
    end: 19.56,
    Component: A1.MatterStaysInfoMoves,
  },
  {
    id: "RebuiltFromLocalAtoms",
    start: 19.56,
    end: 24.68,
    Component: A1.RebuiltFromLocalAtoms,
  },

  // · Movement C — second advice: the radio bill (24.68 → 35.38)
  {
    id: "OrdinaryRadio",
    start: 24.68,
    end: 28.62,
    Component: A1.OrdinaryRadio,
  },
  {
    id: "EveryTeleportDoes",
    start: 28.62,
    end: 30.04,
    Component: A1.EveryTeleportDoes,
  },
  {
    id: "LightSpeedBill",
    start: 30.04,
    end: 35.38,
    Component: A1.LightSpeedBill,
  },

  // · Movement D — third advice: the original does not survive (35.38 → 44.7)
  //   The only C.danger in the film lives in the first two scenes here.
  {
    id: "OriginalDoesNotSurvive",
    start: 35.38,
    end: 37.84,
    Component: A1.OriginalDoesNotSurvive,
  },
  { id: "NoCloning", start: 37.84, end: 41.96, Component: A1.NoCloning },
  { id: "OnlyYouLeft", start: 41.96, end: 44.7, Component: A1.OnlyYouLeft },

  // · Movement E — subscribe and the honest close (44.7 → 60.55)
  { id: "Subscribe", start: 44.7, end: 49.52, Component: A1.Subscribe },
  { id: "TheReceipts", start: 49.52, end: 51.32, Component: A1.TheReceipts },
  {
    id: "NotATransportProblem",
    start: 51.32,
    end: 54.08,
    Component: A1.NotATransportProblem,
  },
  {
    id: "QuietQuestion",
    start: 54.08,
    end: AUDIO_DURATION,
    Component: A1.QuietQuestion,
  },

  // ── End card ──────────────────────────────────────────────────
  {
    id: "Outro",
    start: AUDIO_DURATION,
    end: TOTAL_DURATION,
    Component: OutroScene.Outro,
  },
];
