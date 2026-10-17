import type React from "react";
import * as A1 from "./scenes/Act1Vertical";
import * as A2 from "./scenes/Act2EveryClone";
import * as A3 from "./scenes/Act3TwoIdeas";
import * as A4 from "./scenes/Act4Cache";
import * as A5 from "./scenes/Act5SevenPeople";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-54 voice-over. */
export const AUDIO_DURATION = 384.35;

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
 * Every boundary sits on a sentence start of the narration, so cuts land in
 * the gaps between phrases rather than over them. Act boundaries are the
 * chunk boundaries of the recording and cannot move.
 *
 * Act 1 (0–68s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The line goes vertical ────────────────────────────
  { id: "Peak", start: 0, end: 16.92, Component: A1.Peak },
  { id: "Vertical", start: 16.92, end: 26.32, Component: A1.Vertical },
  { id: "Weight", start: 26.32, end: 38.64, Component: A1.Weight },
  { id: "Traffic", start: 38.64, end: 43.28, Component: A1.Traffic },
  { id: "SevenPeople", start: 43.28, end: 53.56, Component: A1.SevenPeople },
  { id: "SameWindow", start: 53.56, end: 61.42, Component: A1.SameWindow },
  { id: "Twist", start: 61.42, end: 68.27, Component: A1.Twist },

  // ── Act 2 · Every clone is everything ─────────────────────────
  { id: "FullClone", start: 68.27, end: 85.93, Component: A2.FullClone },
  { id: "TooBig", start: 85.93, end: 91.77, Component: A2.TooBig },
  { id: "EscapeHatches", start: 91.77, end: 104.25, Component: A2.EscapeHatches },
  { id: "ItGotWorse", start: 104.25, end: 118.75, Component: A2.ItGotWorse },
  { id: "OneTrueCopy", start: 118.75, end: 137.91, Component: A2.OneTrueCopy },
  { id: "NewQuestion", start: 137.91, end: 145.74, Component: A2.NewQuestion },

  // ── Act 3 · Two ideas ─────────────────────────────────────────
  { id: "TwoIdeas", start: 145.74, end: 158.48, Component: A3.TwoIdeas },
  { id: "Asymmetry", start: 158.48, end: 172.08, Component: A3.Asymmetry },
  { id: "ThinClient", start: 172.08, end: 182.96, Component: A3.ThinClient },
  { id: "ServerCommits", start: 182.96, end: 192.38, Component: A3.ServerCommits },
  { id: "NoCheckout", start: 192.38, end: 204.96, Component: A3.NoCheckout },
  { id: "SparseVirtual", start: 204.96, end: 216.56, Component: A3.SparseVirtual },
  { id: "Subscribe", start: 216.56, end: 222.48, Component: A3.Subscribe },

  // ── Act 4 · Layers of cache, and the numbers ──────────────────
  { id: "Changeset", start: 222.48, end: 237.76, Component: A4.Changeset },
  { id: "CacheAnywhere", start: 237.76, end: 247.42, Component: A4.CacheAnywhere },
  { id: "CacheLayers", start: 247.42, end: 259.88, Component: A4.CacheLayers },
  { id: "Smaller", start: 259.88, end: 267.06, Component: A4.Smaller },
  { id: "DevBench", start: 267.06, end: 276.44, Component: A4.DevBench },
  { id: "AgentBench", start: 276.44, end: 285.74, Component: A4.AgentBench },
  { id: "CiBench", start: 285.74, end: 299.55, Component: A4.CiBench },

  // ── Act 5 · Seven people, and Claude ──────────────────────────
  { id: "TheyHadHelp", start: 299.55, end: 313.35, Component: A5.TheyHadHelp },
  { id: "Rewrite", start: 313.35, end: 325.23, Component: A5.Rewrite },
  { id: "SayingNo", start: 325.23, end: 337.15, Component: A5.SayingNo },
  { id: "MergeQueue", start: 337.15, end: 353.45, Component: A5.MergeQueue },
  { id: "Superfans", start: 353.45, end: 363.27, Component: A5.Superfans },
  { id: "NotForYou", start: 363.27, end: 380.39, Component: A5.NotForYou },
  { id: "Bottleneck", start: 380.39, end: AUDIO_DURATION, Component: A5.Bottleneck },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
