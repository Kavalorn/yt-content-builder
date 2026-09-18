import type React from "react";
import * as A1 from "./scenes/Act1Intro";
import * as A2 from "./scenes/Act2Qwen";
import * as A3 from "./scenes/Act3Chatterbox";
import * as A4 from "./scenes/Act4Cloning";
import * as A5 from "./scenes/Act5Emotion";
import * as A6 from "./scenes/Act6Performance";
import * as A7 from "./scenes/Act7Verdict";

export const FPS = 30;
/** Full length of the voice-over track. */
export const AUDIO_DURATION = 791.02;

export const sec = (s: number) => Math.round(s * FPS);

/** Scene components receive their absolute start time so every inner beat
 * can be keyed straight off the voice-over timestamps. */
export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/** frames-relative-to-scene helper: `at(163.4)` → frame of that VO moment. */
export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/** Scene boundaries follow the sentence timings in
 * base_assets/ep6_READ_CONTENT.toon. */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Intro ─────────────────────────────────────────────
  { id: "Hook", start: 0, end: 7.34, Component: A1.Hook },
  { id: "Monopoly", start: 7.34, end: 17.86, Component: A1.Monopoly },
  { id: "OpenSource", start: 17.86, end: 26.14, Component: A1.OpenSource },
  { id: "Versus", start: 26.14, end: 40.66, Component: A1.Versus },
  { id: "Agenda", start: 40.66, end: 65.0, Component: A1.Agenda },
  { id: "RoboticOver", start: 65.0, end: 80.94, Component: A1.RoboticOver },
  { id: "Philosophies", start: 80.94, end: 92.2, Component: A1.Philosophies },
  { id: "Payoff", start: 92.2, end: 104.04, Component: A1.Payoff },
  { id: "Subscribe", start: 104.04, end: 117.07, Component: A1.Subscribe },

  // ── Act 2 · Qwen 3 TTS ────────────────────────────────────────
  { id: "QwenChapter", start: 117.07, end: 129.07, Component: A2.QwenChapter },
  { id: "QwenArch", start: 129.07, end: 143.73, Component: A2.QwenArch },
  { id: "Pipeline", start: 143.73, end: 159.27, Component: A2.Pipeline },
  { id: "QwenDirect", start: 159.27, end: 172.41, Component: A2.QwenDirect },
  { id: "QwenSizes", start: 172.41, end: 187.75, Component: A2.QwenSizes },
  { id: "VoiceDesign", start: 187.75, end: 215.07, Component: A2.VoiceDesign },
  { id: "QwenFeatures", start: 215.07, end: 243.07, Component: A2.QwenFeatures },
  { id: "MultiSpeaker", start: 243.07, end: 252.1, Component: A2.MultiSpeaker },

  // ── Act 3 · Chatterbox ────────────────────────────────────────
  { id: "CbChapter", start: 252.1, end: 265.26, Component: A3.CbChapter },
  { id: "CbEfficiency", start: 265.26, end: 289.0, Component: A3.CbEfficiency },
  { id: "CbFamily", start: 289.0, end: 323.08, Component: A3.CbFamily },
  { id: "CbLocalDream", start: 323.08, end: 328.88, Component: A3.CbLocalDream },
  { id: "Watermark", start: 328.88, end: 351.02, Component: A3.Watermark },
  { id: "Deepfake", start: 351.02, end: 364.52, Component: A3.Deepfake },

  // ── Act 4 · Voice cloning ─────────────────────────────────────
  { id: "CloneChapter", start: 364.52, end: 385.72, Component: A4.CloneChapter },
  { id: "QwenClone", start: 385.72, end: 412.92, Component: A4.QwenClone },
  { id: "CloneNoise", start: 412.92, end: 423.0, Component: A4.CloneNoise },
  { id: "CbClone", start: 423.0, end: 447.94, Component: A4.CbClone },
  { id: "ClonePacks", start: 447.94, end: 465.06, Component: A4.ClonePacks },

  // ── Act 5 · Emotion & expressiveness ──────────────────────────
  { id: "EmotionChapter", start: 465.06, end: 484.04, Component: A5.EmotionChapter },
  { id: "CbControls", start: 484.04, end: 511.1, Component: A5.CbControls },
  { id: "ParaTags", start: 511.1, end: 533.74, Component: A5.ParaTags },
  { id: "QwenExpression", start: 533.74, end: 558.38, Component: A5.QwenExpression },
  { id: "QwenEmotionPrompt", start: 558.38, end: 579.59, Component: A5.QwenEmotionPrompt },

  // ── Act 6 · Performance & hardware ────────────────────────────
  { id: "PerfChapter", start: 579.59, end: 596.11, Component: A6.PerfChapter },
  { id: "QwenHardware", start: 596.11, end: 630.43, Component: A6.QwenHardware },
  { id: "CbHardware", start: 630.43, end: 664.69, Component: A6.CbHardware },
  { id: "CbInstall", start: 664.69, end: 683.52, Component: A6.CbInstall },

  // ── Act 7 · Verdict ───────────────────────────────────────────
  { id: "VerdictChapter", start: 683.52, end: 695.92, Component: A7.VerdictChapter },
  { id: "ChooseQwen", start: 695.92, end: 728.24, Component: A7.ChooseQwen },
  { id: "ChooseChatterbox", start: 728.24, end: 764.56, Component: A7.ChooseChatterbox },
  { id: "Outro", start: 764.56, end: AUDIO_DURATION, Component: A7.Outro },
];
