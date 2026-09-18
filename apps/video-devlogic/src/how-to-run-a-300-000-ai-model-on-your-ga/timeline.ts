import type React from "react";
import * as A1 from "./scenes/Act1Opening";
import * as A2 from "./scenes/Act2Weights";
import * as A3 from "./scenes/Act3StaticSplit";
import * as A4 from "./scenes/Act4Balance";
import * as A5 from "./scenes/Act5Prefill";
import * as A6 from "./scenes/Act6Agents";
import * as A7 from "./scenes/Act7Economics";
import * as A8 from "./scenes/Act8Trap";
import * as A9 from "./scenes/Act9Colibri";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/how-to-run-a-300-000-ai-model-on-your-ga-voice.wav */
export const AUDIO_DURATION = 740.84;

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
 * Act boundaries are the chunk boundaries of the recording and cannot move.
 * Every cut inside an act lands on the start of a spoken sentence, so a
 * transition never falls across a phrase. The 0.75 s of silence between two
 * chunks belongs to the scene that ends there, which is why an act's last
 * scene runs on to the next act's first timestamp.
 *
 * Act 1 (0–34 s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The $300,000 machine ──────────────────────────────
  { id: "PriceTag", start: 0, end: 10.3, Component: A1.PriceTag },
  { id: "Release", start: 10.3, end: 17.1, Component: A1.Release },
  { id: "OneComputer", start: 17.1, end: 27.92, Component: A1.OneComputer },
  { id: "Catch", start: 27.92, end: 34.27, Component: A1.Catch },

  // ── Act 2 · Where the weights actually live ───────────────────
  { id: "DenseWall", start: 34.27, end: 48.69, Component: A2.DenseWall },
  { id: "Sparse", start: 48.69, end: 57.51, Component: A2.Sparse },
  { id: "SixOfTwoFiftySix", start: 57.51, end: 67.71, Component: A2.SixOfTwoFiftySix },
  { id: "ThirteenActive", start: 67.71, end: 83.51, Component: A2.ThirteenActive },
  { id: "WhereTheRestLives", start: 83.51, end: 99.63, Component: A2.WhereTheRestLives },
  { id: "TrafficJam", start: 99.63, end: 114.57, Component: A2.TrafficJam },
  { id: "Crawl", start: 114.57, end: 119.83, Component: A2.Crawl },
  { id: "TrapCard", start: 119.83, end: 125.57, Component: A2.TrapCard },

  // ── Act 3 · The static split ──────────────────────────────────
  { id: "StaticSplit", start: 125.57, end: 137.93, Component: A3.StaticSplit },
  { id: "RouterIgnores", start: 137.93, end: 154.93, Component: A3.RouterIgnores },
  { id: "LockedHotExperts", start: 154.93, end: 167.17, Component: A3.LockedHotExperts },
  { id: "TheTest", start: 167.17, end: 176.77, Component: A3.TheTest },
  { id: "MissRates", start: 176.77, end: 191.07, Component: A3.MissRates },
  { id: "UnifiedCache", start: 191.07, end: 199.73, Component: A3.UnifiedCache },
  { id: "BinaryChoice", start: 199.73, end: 218.92, Component: A3.BinaryChoice },

  // ── Act 4 · Measured, not guessed ─────────────────────────────
  { id: "Measured", start: 218.92, end: 230.56, Component: A4.Measured },
  { id: "SplitByThroughput", start: 230.56, end: 240.48, Component: A4.SplitByThroughput },
  { id: "LaptopSplit", start: 240.48, end: 254.66, Component: A4.LaptopSplit },
  { id: "DesktopSplit", start: 254.66, end: 268.38, Component: A4.DesktopSplit },
  { id: "WorkstationSplit", start: 268.38, end: 279.04, Component: A4.WorkstationSplit },
  { id: "Subscribe", start: 279.04, end: 290.58, Component: A4.Subscribe },
  { id: "EveryChipBusy", start: 290.58, end: 294.36, Component: A4.EveryChipBusy },
  { id: "PrefillCard", start: 294.36, end: 301.11, Component: A4.PrefillCard },

  // ── Act 5 · The prefill wall ──────────────────────────────────
  { id: "Prefill", start: 301.11, end: 316.43, Component: A5.Prefill },
  { id: "TransferTime", start: 316.43, end: 335.25, Component: A5.TransferTime },
  { id: "DoubleBuffer", start: 335.25, end: 355.37, Component: A5.DoubleBuffer },
  { id: "HiddenTransfer", start: 355.37, end: 364.17, Component: A5.HiddenTransfer },
  { id: "TwentySixPercent", start: 364.17, end: 370.93, Component: A5.TwentySixPercent },
  { id: "ResetTease", start: 370.93, end: 382.34, Component: A5.ResetTease },

  // ── Act 6 · Agents break the cache ────────────────────────────
  { id: "Agents", start: 382.34, end: 396.54, Component: A6.Agents },
  { id: "EditingHistory", start: 396.54, end: 405.66, Component: A6.EditingHistory },
  { id: "CacheBreaks", start: 405.66, end: 416.98, Component: A6.CacheBreaks },
  { id: "NineFortySix", start: 416.98, end: 433.44, Component: A6.NineFortySix },
  { id: "Timeouts", start: 433.44, end: 445.6, Component: A6.Timeouts },
  { id: "Anchors", start: 445.6, end: 459.84, Component: A6.Anchors },
  { id: "FortyFour", start: 459.84, end: 469.92, Component: A6.FortyFour },
  { id: "MoneyCard", start: 469.92, end: 476.37, Component: A6.MoneyCard },

  // ── Act 7 · The arithmetic ────────────────────────────────────
  { id: "ChatbotMath", start: 476.37, end: 487.17, Component: A7.ChatbotMath },
  { id: "AgentLoop", start: 487.17, end: 494.83, Component: A7.AgentLoop },
  { id: "TokenBurn", start: 494.83, end: 508.13, Component: A7.TokenBurn },
  { id: "TeamBill", start: 508.13, end: 517.15, Component: A7.TeamBill },
  { id: "Breakeven", start: 517.15, end: 537.77, Component: A7.Breakeven },
  { id: "Privacy", start: 537.77, end: 553.69, Component: A7.Privacy },
  { id: "OnYourDesk", start: 553.69, end: 562.29, Component: A7.OnYourDesk },
  { id: "CatchCard", start: 562.29, end: 568.8, Component: A7.CatchCard },

  // ── Act 8 · The hardware trap ─────────────────────────────────
  { id: "Headline", start: 568.8, end: 578.52, Component: A8.Headline },
  { id: "NoCompression", start: 578.52, end: 591.04, Component: A8.NoCompression },
  { id: "IntoRam", start: 591.04, end: 607.5, Component: A8.IntoRam },
  { id: "FiveTwelve", start: 607.5, end: 618.9, Component: A8.FiveTwelve },
  { id: "PlatformLock", start: 618.9, end: 640.48, Component: A8.PlatformLock },
  { id: "EarlyDays", start: 640.48, end: 652.67, Component: A8.EarlyDays },

  // ── Act 9 · Colibri, and the dispute ──────────────────────────
  { id: "Colibri", start: 652.67, end: 665.75, Component: A9.Colibri },
  { id: "LaptopNoGpu", start: 665.75, end: 681.35, Component: A9.LaptopNoGpu },
  { id: "PullRequests", start: 681.35, end: 698.15, Component: A9.PullRequests },
  { id: "Attribution", start: 698.15, end: 707.55, Component: A9.Attribution },
  { id: "FifteenPercent", start: 707.55, end: 715.35, Component: A9.FifteenPercent },
  { id: "Baseline", start: 715.35, end: 733.19, Component: A9.Baseline },
  { id: "YourCall", start: 733.19, end: AUDIO_DURATION, Component: A9.YourCall },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
