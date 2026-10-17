import type React from "react";
import * as A1 from "./scenes/Act1Upset";
import * as A2 from "./scenes/Act2Names";
import * as A3 from "./scenes/Act3Scoreboard";
import * as A4 from "./scenes/Act4Training";
import * as A5 from "./scenes/Act5Speed";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-56 voice-over. */
export const AUDIO_DURATION = 380.66;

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
 * the gaps between phrases. The short silences between acts (67.89 → 68.64
 * and so on) belong to the outgoing scene, so the picture never goes empty.
 *
 * Act 1 (0–68s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The upset ─────────────────────────────────────────
  { id: "ColdScore", start: 0, end: 13.0, Component: A1.ColdScore },
  { id: "TwoCorners", start: 13.0, end: 29.32, Component: A1.TwoCorners },
  { id: "FiveOfEight", start: 29.32, end: 42.42, Component: A1.FiveOfEight },
  { id: "FasterLighter", start: 42.42, end: 48.64, Component: A1.FasterLighter },
  { id: "ItCheated", start: 48.64, end: 62.3, Component: A1.ItCheated },
  { id: "TakeItApart", start: 62.3, end: 68.64, Component: A1.TakeItApart },

  // ── Act 2 · Decode the names ──────────────────────────────────
  { id: "DecodeName", start: 68.64, end: 80.42, Component: A2.DecodeName },
  { id: "Experts", start: 80.42, end: 101.9, Component: A2.Experts },
  { id: "WarehouseWorkers", start: 101.9, end: 124.7, Component: A2.WarehouseWorkers },
  { id: "NotATransformer", start: 124.7, end: 145.16, Component: A2.NotATransformer },
  { id: "OnPaper", start: 145.16, end: 150.17, Component: A2.OnPaper },

  // ── Act 3 · The scoreboard ────────────────────────────────────
  { id: "ClearWins", start: 150.17, end: 165.61, Component: A3.ClearWins },
  { id: "PhotoFinish", start: 165.61, end: 187.37, Component: A3.PhotoFinish },
  { id: "QwenFightsBack", start: 187.37, end: 207.35, Component: A3.QwenFightsBack },
  { id: "HonestSplit", start: 207.35, end: 217.11, Component: A3.HonestSplit },
  { id: "Subscribe", start: 217.11, end: 223.63, Component: A3.Subscribe },

  // ── Act 4 · Training, and the shortcuts ───────────────────────
  { id: "Recipe", start: 223.63, end: 245.85, Component: A4.Recipe },
  { id: "Harnesses", start: 245.85, end: 253.29, Component: A4.Harnesses },
  { id: "Shortcuts", start: 253.29, end: 273.83, Component: A4.Shortcuts },
  { id: "PriceOfSmall", start: 273.83, end: 292.19, Component: A4.PriceOfSmall },
  { id: "FollowsOrders", start: 292.19, end: 297.06, Component: A4.FollowsOrders },

  // ── Act 5 · Speed, and the verdict ────────────────────────────
  { id: "AppleRace", start: 297.06, end: 310.8, Component: A5.AppleRace },
  { id: "AmdMemory", start: 310.8, end: 322.64, Component: A5.AmdMemory },
  { id: "ServingCrowds", start: 322.64, end: 343.18, Component: A5.ServingCrowds },
  { id: "OnDevice", start: 343.18, end: 357.14, Component: A5.OnDevice },
  { id: "OpenAndCheap", start: 357.14, end: 364.66, Component: A5.OpenAndCheap },
  { id: "WhoWins", start: 364.66, end: AUDIO_DURATION, Component: A5.WhoWins },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
