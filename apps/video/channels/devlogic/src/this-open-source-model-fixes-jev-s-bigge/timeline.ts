import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Inside";
import * as A3 from "./scenes/Act3Training";
import * as A4 from "./scenes/Act4Scoreboard";
import * as A5 from "./scenes/Act5Cost";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-37 voice-over. */
export const AUDIO_DURATION = 381.38;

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
 * Every boundary sits on a sentence start from the recording, and every act
 * boundary on the chunk boundary of the audio, so cuts land in the gaps
 * between phrases rather than over them.
 *
 * Act 1 (0–67s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The catch ─────────────────────────────────────────
  { id: "Ticket", start: 0, end: 9.08, Component: A1.Ticket },
  { id: "Calibrated", start: 9.08, end: 20.98, Component: A1.Calibrated },
  { id: "TheCatch", start: 20.98, end: 27.18, Component: A1.TheCatch },
  { id: "TwoSystems", start: 27.18, end: 38.08, Component: A1.TwoSystems },
  { id: "MeetJeeves", start: 38.08, end: 46.64, Component: A1.MeetJeeves },
  { id: "Scoreboard", start: 46.64, end: 57.66, Component: A1.Scoreboard },
  { id: "OneLoss", start: 57.66, end: 67.47, Component: A1.OneLoss },

  // ── Act 2 · Inside Jeeves ─────────────────────────────────────
  { id: "Recipe", start: 67.47, end: 81.33, Component: A2.Recipe },
  { id: "PromptLayout", start: 81.33, end: 89.73, Component: A2.PromptLayout },
  { id: "PointerHead", start: 89.73, end: 110.61, Component: A2.PointerHead },
  { id: "SmallDetails", start: 110.61, end: 126.37, Component: A2.SmallDetails },
  { id: "ShoeOutput", start: 126.37, end: 142.46, Component: A2.ShoeOutput },

  // ── Act 3 · Training ──────────────────────────────────────────
  { id: "TwoStages", start: 142.46, end: 161.5, Component: A3.TwoStages },
  { id: "Cispo", start: 161.5, end: 177.96, Component: A3.Cispo },
  { id: "RlRun", start: 177.96, end: 186.82, Component: A3.RlRun },
  { id: "EarlyStop", start: 186.82, end: 212.94, Component: A3.EarlyStop },
  { id: "Subscribe", start: 212.94, end: 221.59, Component: A3.Subscribe },

  // ── Act 4 · The scoreboard ────────────────────────────────────
  { id: "OutOfDomain", start: 221.59, end: 235.14, Component: A4.OutOfDomain },
  { id: "Paws", start: 235.14, end: 246.88, Component: A4.Paws },
  { id: "Perfect", start: 246.88, end: 261.28, Component: A4.Perfect },
  { id: "StillHonest", start: 261.28, end: 279.46, Component: A4.StillHonest },
  { id: "TheLoss", start: 279.46, end: 291.66, Component: A4.TheLoss },
  { id: "Caveat", start: 291.66, end: 300.5, Component: A4.Caveat },

  // ── Act 5 · The price and the verdict ─────────────────────────
  { id: "PriceOfThinking", start: 300.5, end: 316.48, Component: A5.PriceOfThinking },
  { id: "TwoKnobs", start: 316.48, end: 326.46, Component: A5.TwoKnobs },
  { id: "Tradeoff", start: 326.46, end: 343.56, Component: A5.Tradeoff },
  { id: "Drafter", start: 343.56, end: 355.08, Component: A5.Drafter },
  { id: "DropIn", start: 355.08, end: 371.0, Component: A5.DropIn },
  { id: "Verdict", start: 371.0, end: AUDIO_DURATION, Component: A5.Verdict },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
