import type React from "react";
import * as A1 from "./scenes/Act1Sharpen";
import * as A2 from "./scenes/Act2TwoCamps";
import * as A3 from "./scenes/Act3Ladder";
import * as A4 from "./scenes/Act4Scoreboard";
import * as A5 from "./scenes/Act5Budget";
import * as A6 from "./scenes/Act6Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of the voice-over, audio/next-token-prediction-is-dead-stanford-s-voice.wav */
export const AUDIO_DURATION = 489.11;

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
 * Act boundaries are the chunk boundaries of the recording; every scene
 * boundary sits on a sentence start, so cuts land between phrases.
 *
 * Act 1 (0–80s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The sentence that sharpens ────────────────────────
  { id: "Sharpen", start: 0, end: 36.8, Component: A1.Sharpen },
  { id: "Score", start: 36.8, end: 46.4, Component: A1.Score },
  { id: "Paper", start: 46.4, end: 59.76, Component: A1.Paper },
  { id: "Headlines", start: 59.76, end: 77.5, Component: A1.Headlines },
  { id: "Question", start: 77.5, end: 80.59, Component: A1.Question },

  // ── Act 2 · Two ways to fill a slot ───────────────────────────
  { id: "Commit", start: 80.59, end: 95.01, Component: A2.Commit },
  { id: "BadCall", start: 95.01, end: 105.33, Component: A2.BadCall },
  { id: "Diffusion", start: 105.33, end: 120.19, Component: A2.Diffusion },
  { id: "Catches", start: 120.19, end: 152.27, Component: A2.Catches },
  { id: "TwoCamps", start: 152.27, end: 161.98, Component: A2.TwoCamps },

  // ── Act 3 · The ladder ────────────────────────────────────────
  { id: "Compressor", start: 161.98, end: 189.0, Component: A3.Compressor },
  { id: "Generator", start: 189.0, end: 207.52, Component: A3.Generator },
  { id: "Borrowed", start: 207.52, end: 222.6, Component: A3.Borrowed },
  { id: "StoryProbe", start: 222.6, end: 252.89, Component: A3.StoryProbe },

  // ── Act 4 · The scoreboard ────────────────────────────────────
  { id: "Subscribe", start: 252.89, end: 257.37, Component: A4.Subscribe },
  { id: "Rivals", start: 257.37, end: 270.05, Component: A4.Rivals },
  { id: "OneBillionWord", start: 270.05, end: 287.15, Component: A4.OneBillionWord },
  { id: "Judges", start: 287.15, end: 298.75, Component: A4.Judges },
  { id: "OpenWebText", start: 298.75, end: 320.39, Component: A4.OpenWebText },
  { id: "XSum", start: 320.39, end: 336.12, Component: A4.XSum },

  // ── Act 5 · Spending the speed ────────────────────────────────
  { id: "Candidates", start: 336.12, end: 347.4, Component: A5.Candidates },
  { id: "Budget", start: 347.4, end: 363.14, Component: A5.Budget },
  { id: "SudokuRules", start: 363.14, end: 374.64, Component: A5.SudokuRules },
  { id: "SudokuFocus", start: 374.64, end: 399.8, Component: A5.SudokuFocus },
  { id: "SolvedRates", start: 399.8, end: 411.83, Component: A5.SolvedRates },

  // ── Act 6 · Not dead, not alone ───────────────────────────────
  { id: "Scale", start: 411.83, end: 431.49, Component: A6.Scale },
  { id: "Translation", start: 431.49, end: 440.13, Component: A6.Translation },
  { id: "Caveats", start: 440.13, end: 460.17, Component: A6.Caveats },
  { id: "ToDo", start: 460.17, end: 468.01, Component: A6.ToDo },
  { id: "Shown", start: 468.01, end: 481.89, Component: A6.Shown },
  { id: "Close", start: 481.89, end: AUDIO_DURATION, Component: A6.Close },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
