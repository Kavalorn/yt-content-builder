import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Capex";
import * as A3 from "./scenes/Act3Memory";
import * as A4 from "./scenes/Act4Power";
import * as A5 from "./scenes/Act5Unified";
import * as A6 from "./scenes/Act6OneBit";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/three-technologies-that-will-finally-mak-voice.wav */
export const AUDIO_DURATION = 499.95;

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
 * Every boundary below is the start of a spoken sentence, and every act
 * boundary is a chunk boundary of the recording, so cuts land in the gaps
 * between phrases rather than over them.
 *
 * Act 1 (0–27 s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open: stop buying the card ───────────────────
  { id: "HoldTheOrder", start: 0, end: 3.56, Component: A1.HoldTheOrder },
  { id: "StandardAdvice", start: 3.56, end: 15.56, Component: A1.StandardAdvice },
  { id: "ThreeShifts", start: 15.56, end: 21.12, Component: A1.ThreeShifts },
  { id: "NotWhatYouExpect", start: 21.12, end: 27.39, Component: A1.NotWhatYouExpect },

  // ── Act 2 · The money, and why it never reaches your desk ─────
  { id: "CapexWave", start: 27.39, end: 38.13, Component: A2.CapexWave },
  { id: "PackagingBottleneck", start: 38.13, end: 52.43, Component: A2.PackagingBottleneck },
  { id: "RentalCollapse", start: 52.43, end: 60.11, Component: A2.RentalCollapse },
  { id: "TrickleDownMyth", start: 60.11, end: 79.67, Component: A2.TrickleDownMyth },
  { id: "TrappedInRacks", start: 79.67, end: 88.09, Component: A2.TrappedInRacks },
  { id: "TeslaP40", start: 88.09, end: 96.83, Component: A2.TeslaP40 },
  { id: "ThreeWordsASecond", start: 96.83, end: 110.52, Component: A2.ThreeWordsASecond },

  // ── Act 3 · The memory market keeps prices up ─────────────────
  { id: "SuperCycle", start: 110.52, end: 123.26, Component: A3.SuperCycle },
  { id: "SeventyPercent", start: 123.26, end: 138.08, Component: A3.SeventyPercent },
  { id: "ChipPrice", start: 138.08, end: 150.62, Component: A3.ChipPrice },
  { id: "PriceFixing", start: 150.62, end: 166.74, Component: A3.PriceFixing },
  { id: "SqueezeAndSupport", start: 166.74, end: 179.0, Component: A3.SqueezeAndSupport },
  { id: "Used3090", start: 179.0, end: 195.66, Component: A3.Used3090 },
  { id: "SeventyTwoGigabytes", start: 195.66, end: 204.13, Component: A3.SeventyTwoGigabytes },

  // ── Act 4 · Shift one: power, and expert offloading ───────────
  { id: "WattsFromTheWall", start: 204.13, end: 220.07, Component: A4.WattsFromTheWall },
  { id: "TheMonthlyBill", start: 220.07, end: 230.17, Component: A4.TheMonthlyBill },
  { id: "DenseThenMoe", start: 230.17, end: 248.55, Component: A4.DenseThenMoe },
  { id: "TotalVersusActive", start: 248.55, end: 262.87, Component: A4.TotalVersusActive },
  { id: "HotAndCold", start: 262.87, end: 280.47, Component: A4.HotAndCold },
  { id: "TinyDelay", start: 280.47, end: 290.77, Component: A4.TinyDelay },
  { id: "StillABus", start: 290.77, end: 299.92, Component: A4.StillABus },

  // ── Act 5 · Shift two: unified memory ─────────────────────────
  { id: "TwoPools", start: 299.92, end: 315.14, Component: A5.TwoPools },
  { id: "OnePool", start: 315.14, end: 320.56, Component: A5.OnePool },
  { id: "AppleProof", start: 320.56, end: 336.86, Component: A5.AppleProof },
  { id: "FiveThousandDollars", start: 336.86, end: 346.64, Component: A5.FiveThousandDollars },
  { id: "StrixHalo", start: 346.64, end: 365.78, Component: A5.StrixHalo },
  { id: "NinetySixGigabytes", start: 365.78, end: 381.96, Component: A5.NinetySixGigabytes },
  { id: "OneTwentyWatts", start: 381.96, end: 395.87, Component: A5.OneTwentyWatts },

  // ── Act 6 · Shift three: one-bit models ───────────────────────
  { id: "OneBitArrives", start: 395.87, end: 406.05, Component: A6.OneBitArrives },
  { id: "FloatingPoint", start: 406.05, end: 417.77, Component: A6.FloatingPoint },
  { id: "TernaryWeights", start: 417.77, end: 431.97, Component: A6.TernaryWeights },
  { id: "AddSubtractSkip", start: 431.97, end: 442.49, Component: A6.AddSubtractSkip },
  { id: "SeventyTimesLess", start: 442.49, end: 457.75, Component: A6.SeventyTimesLess },
  { id: "FortyTokens", start: 457.75, end: 469.05, Component: A6.FortyTokens },
  { id: "TheConvergence", start: 469.05, end: 490.59, Component: A6.TheConvergence },
  { id: "Close", start: 490.59, end: AUDIO_DURATION, Component: A6.Close },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
