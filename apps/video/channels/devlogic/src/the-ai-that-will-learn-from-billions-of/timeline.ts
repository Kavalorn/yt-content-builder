import type React from "react";
import * as A1 from "./scenes/Act1NeverHappened";
import * as A2 from "./scenes/Act2AssemblyLine";
import * as A3 from "./scenes/Act3AnswerKey";
import * as A4 from "./scenes/Act4FourJobs";
import * as A5 from "./scenes/Act5WhyNow";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/the-ai-that-will-learn-from-billions-of-voice.wav */
export const AUDIO_DURATION = 372.99;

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
 * Every boundary sits on a sentence start from the narration, and act
 * boundaries follow the audio's chunk boundaries — so cuts land in the gaps
 * between phrases rather than over them. Each act runs to the next act's first
 * scene, so the short silences between chunks belong to the scene before.
 *
 * Act 1 (0–67s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Collisions that never happened ────────────────────
  { id: "NeverHappened", start: 0, end: 8.56, Component: A1.NeverHappened },
  { id: "ExabyteVault", start: 8.56, end: 21.06, Component: A1.ExabyteVault },
  { id: "NoAnswers", start: 21.06, end: 38.26, Component: A1.NoAnswers },
  { id: "StartWithTruth", start: 38.26, end: 44.2, Component: A1.StartWithTruth },
  { id: "TheAgreement", start: 44.2, end: 56.56, Component: A1.TheAgreement },
  { id: "OneModel", start: 56.56, end: 67.34, Component: A1.OneModel },

  // ── Act 2 · The assembly line ─────────────────────────────────
  { id: "AssemblyLine", start: 67.34, end: 87.02, Component: A2.AssemblyLine },
  { id: "InsideTheBox", start: 87.02, end: 106.56, Component: A2.InsideTheBox },
  { id: "Keyholes", start: 106.56, end: 114.94, Component: A2.Keyholes },
  { id: "OneShape", start: 114.94, end: 127.82, Component: A2.OneShape },
  { id: "LikeLanguage", start: 127.82, end: 144.49, Component: A2.LikeLanguage },

  // ── Act 3 · An answer key for every collision ─────────────────
  { id: "HowToPretrain", start: 144.49, end: 157.01, Component: A3.HowToPretrain },
  { id: "Backwards", start: 157.01, end: 178.39, Component: A3.Backwards },
  { id: "TrainingExample", start: 178.39, end: 185.15, Component: A3.TrainingExample },
  { id: "Billions", start: 185.15, end: 195.13, Component: A3.Billions },
  { id: "ReadsPatterns", start: 195.13, end: 202.69, Component: A3.ReadsPatterns },
  { id: "DataIsTheTrick", start: 202.69, end: 213.27, Component: A3.DataIsTheTrick },
  { id: "LikeSubscribe", start: 213.27, end: 220.2, Component: A3.LikeSubscribe },

  // ── Act 4 · Four jobs, one model ──────────────────────────────
  { id: "FourJobs", start: 220.2, end: 241.3, Component: A4.FourJobs },
  { id: "NoExample", start: 241.3, end: 252.08, Component: A4.NoExample },
  { id: "Ordinary", start: 252.08, end: 266.84, Component: A4.Ordinary },
  { id: "LookHere", start: 266.84, end: 280.18, Component: A4.LookHere },
  { id: "FlipDirection", start: 280.18, end: 290.06, Component: A4.FlipDirection },
  { id: "FourQuestions", start: 290.06, end: 293.95, Component: A4.FourQuestions },

  // ── Act 5 · Why now, and the honest part ──────────────────────
  { id: "WhyNow", start: 293.95, end: 310.67, Component: A5.WhyNow },
  { id: "TenTimes", start: 310.67, end: 314.69, Component: A5.TenTimes },
  { id: "Rigour", start: 314.69, end: 336.39, Component: A5.Rigour },
  { id: "TwoPartners", start: 336.39, end: 357.87, Component: A5.TwoPartners },
  { id: "HonestPart", start: 357.87, end: 365.45, Component: A5.HonestPart },
  { id: "Close", start: 365.45, end: AUDIO_DURATION, Component: A5.Close },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
