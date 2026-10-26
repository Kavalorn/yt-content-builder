import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2TheTest";
import * as A3 from "./scenes/Act3Scoreboard";
import * as A4 from "./scenes/Act4GoHome";
import * as A5 from "./scenes/Act5CaseAgainst";
import * as A6 from "./scenes/Act6Specialists";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/a-10-year-old-cnn-beat-gpt-6-astra-and-c-voice.wav */
export const AUDIO_DURATION = 518.74;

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
 * phrases. The short silences between acts (81.80 → 82.55 and so on) belong
 * to the last scene of the act before them, so the scenes tile the film
 * without a gap.
 *
 * Act 1 (0–82s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The melanoma ──────────────────────────────────────
  { id: "ShownAMelanoma", start: 0, end: 19.82, Component: A1.ShownAMelanoma },
  { id: "AskedAboutAMole", start: 19.82, end: 24.28, Component: A1.AskedAboutAMole },
  { id: "TwoHundredLesions", start: 24.28, end: 48.48, Component: A1.TwoHundredLesions },
  { id: "DecadeOld", start: 48.48, end: 56.5, Component: A1.DecadeOld },
  { id: "StrangerFailure", start: 56.5, end: 76.26, Component: A1.StrangerFailure },
  { id: "SealedNumber", start: 76.26, end: 82.55, Component: A1.SealedNumber },

  // ── Act 2 · The test ──────────────────────────────────────────
  { id: "TheDoctor", start: 82.55, end: 90.77, Component: A2.TheDoctor },
  { id: "PhotographedTwice", start: 90.77, end: 106.11, Component: A2.PhotographedTwice },
  { id: "TheDraw", start: 106.11, end: 126.59, Component: A2.TheDraw },
  { id: "HardCases", start: 126.59, end: 133.07, Component: A2.HardCases },
  { id: "OnePrompt", start: 133.07, end: 148.43, Component: A2.OnePrompt },
  { id: "TheChallenger", start: 148.43, end: 166.9, Component: A2.TheChallenger },

  // ── Act 3 · The scoreboard ────────────────────────────────────
  { id: "Scoreboard", start: 166.9, end: 183.4, Component: A3.Scoreboard },
  { id: "MelanomaRow", start: 183.4, end: 194.72, Component: A3.MelanomaRow },
  { id: "HarmlessGap", start: 194.72, end: 220.66, Component: A3.HarmlessGap },
  { id: "FavouriteAnswer", start: 220.66, end: 241.1, Component: A3.FavouriteAnswer },
  { id: "OtherWay", start: 241.1, end: 249.26, Component: A3.OtherWay },
  { id: "LikeSubscribe", start: 249.26, end: 258.61, Component: A3.LikeSubscribe },

  // ── Act 4 · Can this patient go home? ─────────────────────────
  { id: "GoHome", start: 258.61, end: 284.17, Component: A4.GoHome },
  { id: "PatientMode", start: 284.17, end: 305.09, Component: A4.PatientMode },
  { id: "PresetThreshold", start: 305.09, end: 321.99, Component: A4.PresetThreshold },
  { id: "ResearchSetting", start: 321.99, end: 327.07, Component: A4.ResearchSetting },
  { id: "TheDial", start: 327.07, end: 343.84, Component: A4.TheDial },

  // ── Act 5 · The case against ──────────────────────────────────
  { id: "HomeGame", start: 343.84, end: 366.06, Component: A5.HomeGame },
  { id: "AskedOnce", start: 366.06, end: 378.26, Component: A5.AskedOnce },
  { id: "Caveats", start: 378.26, end: 399.72, Component: A5.Caveats },
  { id: "Gpt4vStudy", start: 399.72, end: 419.38, Component: A5.Gpt4vStudy },
  { id: "Gpt4oStudy", start: 419.38, end: 434.99, Component: A5.Gpt4oStudy },

  // ── Act 6 · The specialist lane ───────────────────────────────
  { id: "Baseline", start: 434.99, end: 454.75, Component: A6.Baseline },
  { id: "PanDerm", start: 454.75, end: 469.23, Component: A6.PanDerm },
  { id: "DermNhs", start: 469.23, end: 486.43, Component: A6.DermNhs },
  { id: "FinalIrony", start: 486.43, end: 495.71, Component: A6.FinalIrony },
  { id: "GoEngine", start: 495.71, end: 510.55, Component: A6.GoEngine },
  { id: "SeeADermatologist", start: 510.55, end: AUDIO_DURATION, Component: A6.SeeADermatologist },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
