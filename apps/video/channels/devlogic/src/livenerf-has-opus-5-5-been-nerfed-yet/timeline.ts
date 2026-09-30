import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Freeze";
import * as A3 from "./scenes/Act3Calibration";
import * as A4 from "./scenes/Act4Rules";
import * as A5 from "./scenes/Act5FinePrint";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/livenerf-has-opus-5-5-been-nerfed-yet-voice.wav */
export const AUDIO_DURATION = 369.97;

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
 * Every boundary sits on a sentence start from the narration timings, so cuts
 * land in the gaps between phrases rather than over them. Act boundaries are
 * the audio's chunk boundaries and cannot move.
 *
 * Act 1 (0–73s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Has it been nerfed? ───────────────────────────────
  { id: "ColdOpen", start: 0, end: 8.58, Component: A1.ColdOpen },
  { id: "EveryDay", start: 8.58, end: 17.12, Component: A1.EveryDay },
  { id: "LiveNerf", start: 17.12, end: 24.1, Component: A1.LiveNerf },
  { id: "Threads", start: 24.1, end: 34.32, Component: A1.Threads },
  { id: "Noise", start: 34.32, end: 43.78, Component: A1.Noise },
  { id: "NobodyKnows", start: 43.78, end: 57.48, Component: A1.NobodyKnows },
  { id: "Teaser", start: 57.48, end: 73.06, Component: A1.Teaser },

  // ── Act 2 · Freeze everything else ────────────────────────────
  { id: "CantFreeze", start: 73.06, end: 82.5, Component: A2.CantFreeze },
  { id: "FreezeElse", start: 82.5, end: 96.18, Component: A2.FreezeElse },
  { id: "Sealed", start: 96.18, end: 109.7, Component: A2.Sealed },
  { id: "Screening", start: 109.7, end: 130.14, Component: A2.Screening },
  { id: "CoinFlips", start: 130.14, end: 141.86, Component: A2.CoinFlips },
  { id: "Trap", start: 141.86, end: 155.14, Component: A2.Trap },

  // ── Act 3 · Calibration: a nerf on purpose ────────────────────
  { id: "FakeNerf", start: 155.14, end: 166.28, Component: A3.FakeNerf },
  { id: "EffortResults", start: 166.28, end: 180.74, Component: A3.EffortResults },
  { id: "LengthTells", start: 180.74, end: 192.52, Component: A3.LengthTells },
  { id: "OpusFive", start: 192.52, end: 205.98, Component: A3.OpusFive },
  { id: "Honesty", start: 205.98, end: 215.74, Component: A3.Honesty },
  { id: "Subscribe", start: 215.74, end: 221.33, Component: A3.Subscribe },

  // ── Act 4 · Rules written in advance ──────────────────────────
  { id: "Prereg", start: 221.33, end: 233.67, Component: A4.Prereg },
  { id: "Windows", start: 233.67, end: 246.15, Component: A4.Windows },
  { id: "ControlArm", start: 246.15, end: 259.11, Component: A4.ControlArm },
  { id: "Platform", start: 259.11, end: 272.97, Component: A4.Platform },
  { id: "Audit", start: 272.97, end: 283.35, Component: A4.Audit },
  { id: "WrittenByClaude", start: 283.35, end: 297.75, Component: A4.WrittenByClaude },

  // ── Act 5 · The fine print ────────────────────────────────────
  { id: "FinePrint", start: 297.75, end: 311.31, Component: A5.FinePrint },
  { id: "Budget", start: 311.31, end: 323.89, Component: A5.Budget },
  { id: "Sensitivity", start: 323.89, end: 337.13, Component: A5.Sensitivity },
  { id: "LaunchWeek", start: 337.13, end: 352.19, Component: A5.LaunchWeek },
  { id: "BothWays", start: 352.19, end: 358.79, Component: A5.BothWays },
  { id: "Status", start: 358.79, end: AUDIO_DURATION, Component: A5.Status },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
