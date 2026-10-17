import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Experts";
import * as A3 from "./scenes/Act3TwoMacs";
import * as A4 from "./scenes/Act4ContextEyes";
import * as A5 from "./scenes/Act5TheClaim";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/meta-s-muse-spark-open-816b-parameters-o-voice.wav */
export const AUDIO_DURATION = 374.95;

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
 * boundary inside an act sits on a sentence start, so cuts land between
 * phrases rather than over them.
 *
 * Act 1 (0–64s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · 816B, and the sliver that works ───────────────────
  { id: "Colossus", start: 0, end: 7.78, Component: A1.Colossus },
  { id: "OnADesk", start: 7.78, end: 17.96, Component: A1.OnADesk },
  { id: "Sliver", start: 17.96, end: 33.94, Component: A1.Sliver },
  { id: "ThreeClaims", start: 33.94, end: 46.96, Component: A1.ThreeClaims },
  { id: "TakeApart", start: 46.96, end: 59.62, Component: A1.TakeApart },
  { id: "QuietWord", start: 59.62, end: 63.87, Component: A1.QuietWord },

  // ── Act 2 · Mixture of experts: two bills ─────────────────────
  { id: "TheGap", start: 63.87, end: 72.13, Component: A2.TheGap },
  { id: "Router", start: 72.13, end: 84.41, Component: A2.Router },
  { id: "Library", start: 84.41, end: 90.27, Component: A2.Library },
  { id: "TwoBills", start: 90.27, end: 114.05, Component: A2.TwoBills },
  { id: "DenseCrawl", start: 114.05, end: 131.55, Component: A2.DenseCrawl },
  { id: "WhereToPut", start: 131.55, end: 138.78, Component: A2.WhereToPut },

  // ── Act 3 · Two Mac Studios, one terabyte ─────────────────────
  { id: "TwoMacs", start: 138.78, end: 157.36, Component: A3.TwoMacs },
  { id: "DoTheMath", start: 157.36, end: 169.28, Component: A3.DoTheMath },
  { id: "Bandwidth", start: 169.28, end: 179.94, Component: A3.Bandwidth },
  { id: "IceCubes", start: 179.94, end: 192.84, Component: A3.IceCubes },
  { id: "Resolve", start: 192.84, end: 199.5, Component: A3.Resolve },
  { id: "Subscribe", start: 199.5, end: 207.49, Component: A3.Subscribe },

  // ── Act 4 · A million tokens, and eyes ────────────────────────
  { id: "MillionTokens", start: 207.49, end: 222.75, Component: A4.MillionTokens },
  { id: "StaysInView", start: 222.75, end: 234.85, Component: A4.StaysInView },
  { id: "Eyes", start: 234.85, end: 245.13, Component: A4.Eyes },
  { id: "NotSupported", start: 245.13, end: 254.83, Component: A4.NotSupported },
  { id: "VisionScores", start: 254.83, end: 273.23, Component: A4.VisionScores },
  { id: "OnPaper", start: 273.23, end: 280.79, Component: A4.OnPaper },

  // ── Act 5 · The claim, and the word "American" ────────────────
  { id: "VsNemotron", start: 280.79, end: 304.25, Component: A5.VsNemotron },
  { id: "TopRows", start: 304.25, end: 315.37, Component: A5.TopRows },
  { id: "CodingRows", start: 315.37, end: 328.39, Component: A5.CodingRows },
  { id: "American", start: 328.39, end: 331.59, Component: A5.American },
  { id: "Asterisks", start: 331.59, end: 344.17, Component: A5.Asterisks },
  { id: "Kernels", start: 344.17, end: 356.29, Component: A5.Kernels },
  { id: "WhereToGet", start: 356.29, end: 365.15, Component: A5.WhereToGet },
  { id: "Shape", start: 365.15, end: AUDIO_DURATION, Component: A5.Shape },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
