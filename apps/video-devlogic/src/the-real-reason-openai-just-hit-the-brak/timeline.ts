import type React from "react";
import * as A1 from "./scenes/Act1Brakes";
import * as A2 from "./scenes/Act2JulyIncident";
import * as A3 from "./scenes/Act3HuggingFace";
import * as A4 from "./scenes/Act4Detection";
import * as A5 from "./scenes/Act5Astra";
import * as A6 from "./scenes/Act6Altman";
import * as A7 from "./scenes/Act7Industry";
import * as A8 from "./scenes/Act8Verdict";

export const FPS = 30;
/** Full length of base_assets/yt-video-23/the-real-reason-openai-just-hit-the-brak-voice.wav */
export const AUDIO_DURATION = 560.63;

/** End card, after the narration stops. */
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
 * Scene boundaries follow the sentence starts in the narration transcript;
 * act boundaries follow the chunk boundaries of the recorded audio and are
 * fixed. Every boundary sits on a sentence start, so cuts land in the gaps
 * between phrases rather than over them.
 *
 * Act 1 (0–82s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The unspoken rule ────────────────────────────────
  { id: "TheRule", start: 0, end: 8.72, Component: A1.TheRule },
  { id: "Accustomed", start: 8.72, end: 21.86, Component: A1.Accustomed },
  { id: "HitWall", start: 21.86, end: 33.2, Component: A1.HitWall },
  { id: "HugePivot", start: 33.2, end: 41.74, Component: A1.HugePivot },
  { id: "Friction", start: 41.74, end: 59.74, Component: A1.Friction },
  { id: "Overhaul", start: 59.74, end: 82.81, Component: A1.Overhaul },

  // ── Act 2 · The July incident ────────────────────────────────
  { id: "JulyIncident", start: 82.81, end: 99.93, Component: A2.JulyIncident },
  { id: "DisabledSafety", start: 99.93, end: 114.37, Component: A2.DisabledSafety },
  { id: "DigitalLocksmith", start: 114.37, end: 128.97, Component: A2.DigitalLocksmith },
  { id: "UnexpectedFlaw", start: 128.97, end: 140.25, Component: A2.UnexpectedFlaw },
  { id: "OpenInternet", start: 140.25, end: 152.84, Component: A2.OpenInternet },

  // ── Act 3 · The Hugging Face breach ──────────────────────────
  { id: "FourDays", start: 152.84, end: 164.43, Component: A3.FourDays },
  { id: "Detected", start: 164.43, end: 179.69, Component: A3.Detected },
  { id: "Rippled", start: 179.69, end: 189.61, Component: A3.Rippled },
  { id: "MissingPoint", start: 189.61, end: 208.65, Component: A3.MissingPoint },
  { id: "Isolation", start: 208.65, end: 222.27, Component: A3.Isolation },

  // ── Act 4 · The detection system and its tax ─────────────────
  { id: "DetectionSystem", start: 222.27, end: 240.29, Component: A4.DetectionSystem },
  { id: "PriceTag", start: 240.29, end: 252.39, Component: A4.PriceTag },
  { id: "SecurityTax", start: 252.39, end: 264.51, Component: A4.SecurityTax },
  { id: "ComputeExpensive", start: 264.51, end: 279.63, Component: A4.ComputeExpensive },
  { id: "BurnedCompute", start: 279.63, end: 293.98, Component: A4.BurnedCompute },

  // ── Act 5 · Astra and the freeze ─────────────────────────────
  { id: "FoundationalShift", start: 293.98, end: 311.3, Component: A5.FoundationalShift },
  { id: "AugustSeventh", start: 311.3, end: 323.54, Component: A5.AugustSeventh },
  { id: "TooGood", start: 323.54, end: 335.88, Component: A5.TooGood },
  { id: "Frozen", start: 335.88, end: 354.4, Component: A5.Frozen },
  { id: "Unilateral", start: 354.4, end: 366.09, Component: A5.Unilateral },

  // ── Act 6 · Altman's reversal ─────────────────────────────────
  { id: "SharpTurn", start: 366.09, end: 380.99, Component: A6.SharpTurn },
  { id: "ToneFlipped", start: 380.99, end: 392.79, Component: A6.ToneFlipped },
  { id: "DramaticShift", start: 392.79, end: 405.29, Component: A6.DramaticShift },
  { id: "GrowingMaturity", start: 405.29, end: 421.75, Component: A6.GrowingMaturity },
  { id: "CollectiveBaseline", start: 421.75, end: 432.36, Component: A6.CollectiveBaseline },

  // ── Act 7 · An industry-wide pattern ──────────────────────────
  { id: "NotAlone", start: 432.36, end: 449.12, Component: A7.NotAlone },
  { id: "SystemicIssue", start: 449.12, end: 462.68, Component: A7.SystemicIssue },
  { id: "IntentionalBugs", start: 462.68, end: 475.52, Component: A7.IntentionalBugs },
  { id: "RuthlesslyEfficient", start: 475.52, end: 487.6, Component: A7.RuthlesslyEfficient },
  { id: "SmarterIntern", start: 487.6, end: 496.95, Component: A7.SmarterIntern },

  // ── Act 8 · What it means ─────────────────────────────────────
  { id: "WhatItMeans", start: 496.95, end: 509.03, Component: A8.WhatItMeans },
  { id: "SlowerUpdates", start: 509.03, end: 522.15, Component: A8.SlowerUpdates },
  { id: "BigPicture", start: 522.15, end: 537.07, Component: A8.BigPicture },
  { id: "Pragmatism", start: 537.07, end: 548.53, Component: A8.Pragmatism },
  { id: "ControlledCapability", start: 548.53, end: AUDIO_DURATION, Component: A8.ControlledCapability },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: A8.Outro },
];
