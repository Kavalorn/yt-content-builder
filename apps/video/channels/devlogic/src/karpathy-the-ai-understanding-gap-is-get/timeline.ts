import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2ShallowEnd";
import * as A3 from "./scenes/Act3NarrowEnd";
import * as A4 from "./scenes/Act4ThreeFilters";
import * as A5 from "./scenes/Act5Depths";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/karpathy-the-ai-understanding-gap-is-get-voice.wav */
export const AUDIO_DURATION = 367.08;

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
 * Every boundary sits on a sentence start from the narration (base_assets/yt-video-51),
 * and each act opens on its audio chunk boundary, so cuts land in the gaps
 * between phrases rather than over them.
 *
 * Act 1 (0–78s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · From typing to one prompt ─────────────────────────
  { id: "ByHand", start: 0, end: 17.88, Component: A1.ByHand },
  { id: "OnePrompt", start: 17.88, end: 23.94, Component: A1.OnePrompt },
  { id: "TheGap", start: 23.94, end: 40.48, Component: A1.TheGap },
  { id: "TwoGroups", start: 40.48, end: 46.6, Component: A1.TwoGroups },
  { id: "PlanetFunnel", start: 46.6, end: 61.26, Component: A1.PlanetFunnel },
  { id: "Swarms", start: 61.26, end: 78.83, Component: A1.Swarms },

  // ── Act 2 · The shallow end ───────────────────────────────────
  { id: "TopOfFunnel", start: 78.83, end: 96.85, Component: A2.TopOfFunnel },
  { id: "WhatTheySee", start: 96.85, end: 114.41, Component: A2.WhatTheySee },
  { id: "SecondHand", start: 114.41, end: 130.39, Component: A2.SecondHand },
  { id: "RecencyTier", start: 130.39, end: 147.57, Component: A2.RecencyTier },
  { id: "ShallowEnd", start: 147.57, end: 155.09, Component: A2.ShallowEnd },

  // ── Act 3 · The narrow end ────────────────────────────────────
  { id: "Tightens", start: 155.09, end: 164.07, Component: A3.Tightens },
  { id: "FirstHand", start: 164.07, end: 176.55, Component: A3.FirstHand },
  { id: "HappenedFast", start: 176.55, end: 184.87, Component: A3.HappenedFast },
  { id: "TheBottom", start: 184.87, end: 194.67, Component: A3.TheBottom },
  { id: "SwarmWork", start: 194.67, end: 210.41, Component: A3.SwarmWork },
  { id: "ReviewFalls", start: 210.41, end: 224.22, Component: A3.ReviewFalls },

  // ── Act 4 · Three filters ─────────────────────────────────────
  { id: "Subscribe", start: 224.22, end: 230.52, Component: A4.Subscribe },
  { id: "WhyFunnel", start: 230.52, end: 237.86, Component: A4.WhyFunnel },
  { id: "Ambition", start: 237.86, end: 257.3, Component: A4.Ambition },
  { id: "Jagged", start: 257.3, end: 267.52, Component: A4.Jagged },
  { id: "Verifiable", start: 267.52, end: 285.54, Component: A4.Verifiable },
  { id: "Access", start: 285.54, end: 300.84, Component: A4.Access },

  // ── Act 5 · Different depths ──────────────────────────────────
  { id: "Weirdness", start: 300.84, end: 320.14, Component: A5.Weirdness },
  { id: "SameTech", start: 320.14, end: 333.34, Component: A5.SameTech },
  { id: "Depths", start: 333.34, end: 349.96, Component: A5.Depths },
  { id: "WhichLayer", start: 349.96, end: 359.1, Component: A5.WhichLayer },
  { id: "HowFarDown", start: 359.1, end: AUDIO_DURATION, Component: A5.HowFarDown },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
