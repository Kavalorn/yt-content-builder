import type React from "react";
import * as A1 from "./scenes/Act1ShortList";
import * as A2 from "./scenes/Act2WhatShips";
import * as A3 from "./scenes/Act3KvCache";
import * as A4 from "./scenes/Act4SplitAndRouter";
import * as A5 from "./scenes/Act5Deploy";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of the narration, base_assets/yt-video-63. */
export const AUDIO_DURATION = 362.22;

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
 * Every boundary sits on a sentence start, so cuts land in the gaps between
 * phrases. The short silences between acts belong to the scene before them,
 * so the picture never drops to the bare background.
 *
 * Act 1 (0–68s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The short list ────────────────────────────────────
  { id: "OpenEngine", start: 0, end: 9.72, Component: A1.OpenEngine },
  { id: "ShortList", start: 9.72, end: 27.1, Component: A1.ShortList },
  { id: "WhoSaysIt", start: 27.1, end: 39.14, Component: A1.WhoSaysIt },
  { id: "OfflineOnly", start: 39.14, end: 54.28, Component: A1.OfflineOnly },
  { id: "NotTheStack", start: 54.28, end: 68.19, Component: A1.NotTheStack },

  // ── Act 2 · What ships ────────────────────────────────────────
  { id: "InTheBox", start: 68.19, end: 80.61, Component: A2.InTheBox },
  { id: "TwoTargets", start: 80.61, end: 96.27, Component: A2.TwoTargets },
  { id: "KernelsAndDrafts", start: 96.27, end: 111.87, Component: A2.KernelsAndDrafts },
  { id: "AsyncSchedule", start: 111.87, end: 118.41, Component: A2.AsyncSchedule },
  { id: "Determinism", start: 118.41, end: 134.93, Component: A2.Determinism },
  { id: "StructuredOutputs", start: 134.93, end: 145.85, Component: A2.StructuredOutputs },

  // ── Act 3 · Missing piece one: the KV cache system ────────────
  { id: "KeysAndValues", start: 145.85, end: 161.88, Component: A3.KeysAndValues },
  { id: "CacheLayer", start: 161.88, end: 178.16, Component: A3.CacheLayer },
  { id: "Resent", start: 178.16, end: 189.94, Component: A3.Resent },
  { id: "PayAgain", start: 189.94, end: 200.5, Component: A3.PayAgain },
  { id: "YoursToBuild", start: 200.5, end: 210.42, Component: A3.YoursToBuild },
  { id: "Subscribe", start: 210.42, end: 216.11, Component: A3.Subscribe },

  // ── Act 4 · Missing pieces two and three ──────────────────────
  { id: "TwoJobs", start: 216.11, end: 232.21, Component: A4.TwoJobs },
  { id: "SeparatePools", start: 232.21, end: 238.43, Component: A4.SeparatePools },
  { id: "FourAndSixtyFour", start: 238.43, end: 252.09, Component: A4.FourAndSixtyFour },
  { id: "Tangled", start: 252.09, end: 264.03, Component: A4.Tangled },
  { id: "ExpertBalancer", start: 264.03, end: 274.45, Component: A4.ExpertBalancer },
  { id: "TenIslands", start: 274.45, end: 288.46, Component: A4.TenIslands },

  // ── Act 5 · Deploying it ──────────────────────────────────────
  { id: "TwoRoads", start: 288.46, end: 300.84, Component: A5.TwoRoads },
  { id: "OfflineKit", start: 300.84, end: 315.76, Component: A5.OfflineKit },
  { id: "ThreeSystems", start: 315.76, end: 336.08, Component: A5.ThreeSystems },
  { id: "InTheReadme", start: 336.08, end: 340.26, Component: A5.InTheReadme },
  { id: "Lineage", start: 340.26, end: 352.82, Component: A5.Lineage },
  { id: "TheGarage", start: 352.82, end: AUDIO_DURATION, Component: A5.TheGarage },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
