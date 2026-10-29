import type React from "react";
import * as A1 from "./scenes/Act1Hook";
import * as A2 from "./scenes/Act2Bun";
import * as A3 from "./scenes/Act3Copilot";
import * as A4 from "./scenes/Act4Android";
import * as A5 from "./scenes/Act5Hype";
import * as A6 from "./scenes/Act6Nvidia";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/the-real-reason-big-companies-are-bettin-voice.wav */
export const AUDIO_DURATION = 516.21;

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
 * Every boundary sits on a sentence start of the recording, and act
 * boundaries follow the chunk boundaries of the audio, so cuts land in the
 * gaps between phrases rather than over them.
 *
 * Act 1 (0–71s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The real reason isn't speed ───────────────────────
  { id: "NotSpeed", start: 0, end: 4.86, Component: A1.NotSpeed },
  { id: "Flood", start: 4.86, end: 14.12, Component: A1.Flood },
  { id: "DeskOr3am", start: 14.12, end: 22.04, Component: A1.DeskOr3am },
  { id: "TwoRewrites", start: 22.04, end: 41.68, Component: A1.TwoRewrites },
  { id: "WhoChecked", start: 41.68, end: 49.88, Component: A1.WhoChecked },
  { id: "BorrowSliver", start: 49.88, end: 70.99, Component: A1.BorrowSliver },

  // ── Act 2 · Bun: the team losing sleep ────────────────────────
  { id: "BunBugs", start: 70.99, end: 86.13, Component: A2.BunBugs },
  { id: "StillComing", start: 86.13, end: 98.81, Component: A2.StillComing },
  { id: "CompileErrors", start: 98.81, end: 111.39, Component: A2.CompileErrors },
  { id: "FeedbackLoop", start: 111.39, end: 125.43, Component: A2.FeedbackLoop },
  { id: "TheMath", start: 125.43, end: 138.49, Component: A2.TheMath },
  { id: "MemoryFlat", start: 138.49, end: 151.12, Component: A2.MemoryFlat },

  // ── Act 3 · Copilot: what the compiler actually did ───────────
  { id: "Payoff", start: 151.12, end: 162.22, Component: A3.Payoff },
  { id: "ErrorCount", start: 162.22, end: 179.94, Component: A3.ErrorCount },
  { id: "OrdinaryTyping", start: 179.94, end: 190.76, Component: A3.OrdinaryTyping },
  { id: "TightLoop", start: 190.76, end: 204.64, Component: A3.TightLoop },
  { id: "NoCollector", start: 204.64, end: 217.96, Component: A3.NoCollector },
  { id: "QuietGuard", start: 217.96, end: 230.3, Component: A3.QuietGuard },
  { id: "NoEscape", start: 230.3, end: 255.35, Component: A3.NoEscape },

  // ── Act 4 · Android: years of data ────────────────────────────
  { id: "HoldUp", start: 255.35, end: 273.01, Component: A4.HoldUp },
  { id: "BelowTwenty", start: 273.01, end: 281.65, Component: A4.BelowTwenty },
  { id: "FiveThousandToOne", start: 281.65, end: 290.27, Component: A4.FiveThousandToOne },
  { id: "NearMiss", start: 290.27, end: 303.31, Component: A4.NearMiss },
  { id: "Delivery", start: 303.31, end: 322.15, Component: A4.Delivery },
  { id: "Bottleneck", start: 322.15, end: 335.38, Component: A4.Bottleneck },

  // ── Act 5 · The part the hype skips ───────────────────────────
  { id: "HeadlineNumber", start: 335.38, end: 352.9, Component: A5.HeadlineNumber },
  { id: "NotRustNode", start: 352.9, end: 366.44, Component: A5.NotRustNode },
  { id: "CodexToo", start: 366.44, end: 375.34, Component: A5.CodexToo },
  { id: "DisputedGain", start: 375.34, end: 391.42, Component: A5.DisputedGain },
  { id: "FastCompile", start: 391.42, end: 400.76, Component: A5.FastCompile },
  { id: "IfItCompiles", start: 400.76, end: 416.36, Component: A5.IfItCompiles },
  { id: "TestsDecide", start: 416.36, end: 434.61, Component: A5.TestsDecide },

  // ── Act 6 · NVIDIA, and the real reason ───────────────────────
  { id: "KernelLanguage", start: 434.61, end: 453.73, Component: A6.KernelLanguage },
  { id: "CudaRust", start: 453.73, end: 466.79, Component: A6.CudaRust },
  { id: "RaceBug", start: 466.79, end: 488.01, Component: A6.RaceBug },
  { id: "StepBack", start: 488.01, end: 504.27, Component: A6.StepBack },
  { id: "TwoGates", start: 504.27, end: AUDIO_DURATION, Component: A6.TwoGates },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
