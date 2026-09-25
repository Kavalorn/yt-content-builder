import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Coding";
import * as A3 from "./scenes/Act3Agents";
import * as A4 from "./scenes/Act4Terminal";
import * as A5 from "./scenes/Act5VisualCyber";
import * as A6 from "./scenes/Act6Training";
import * as A7 from "./scenes/Act7Pricing";
import * as A8 from "./scenes/Act8Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/mimo-v2-6-pro-vs-gpt-6-astra-the-open-so-voice.wav */
export const AUDIO_DURATION = 620.15;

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
 * Scene boundaries sit on sentence starts from the narration of
 * base_assets/yt-video-33, and act boundaries on the audio chunk boundaries.
 * The short silence between two acts belongs to the scene before it, so the
 * picture never goes empty between chunks.
 *
 * Act 1 (0–75s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open ─────────────────────────────────────────
  { id: "Drop", start: 0, end: 10.1, Component: A1.Drop },
  { id: "IndexCrown", start: 10.1, end: 27.44, Component: A1.IndexCrown },
  { id: "FaceOff", start: 27.44, end: 37.66, Component: A1.FaceOff },
  { id: "LineByLine", start: 37.66, end: 52.2, Component: A1.LineByLine },
  { id: "Roadmap", start: 52.2, end: 70.32, Component: A1.Roadmap },
  { id: "RealScorecard", start: 70.32, end: 75.71, Component: A1.RealScorecard },

  // ── Act 2 · Coding ────────────────────────────────────────────
  { id: "CodingRound", start: 75.71, end: 86.29, Component: A2.CodingRound },
  { id: "DeepSwe", start: 86.29, end: 108.01, Component: A2.DeepSwe },
  { id: "ProgramBench", start: 108.01, end: 118.93, Component: A2.ProgramBench },
  { id: "HomeTurf", start: 118.93, end: 139.77, Component: A2.HomeTurf },
  { id: "OpusLeads", start: 139.77, end: 155.74, Component: A2.OpusLeads },

  // ── Act 3 · General agents ────────────────────────────────────
  { id: "AgentRound", start: 155.74, end: 165.22, Component: A3.AgentRound },
  { id: "GdpVal", start: 165.22, end: 185.82, Component: A3.GdpVal },
  { id: "AutomationBench", start: 185.82, end: 194.76, Component: A3.AutomationBench },
  { id: "LastExam", start: 194.76, end: 213.18, Component: A3.LastExam },
  { id: "Toolathlon", start: 213.18, end: 226.36, Component: A3.Toolathlon },
  { id: "AgentPattern", start: 226.36, end: 248.45, Component: A3.AgentPattern },

  // ── Act 4 · Terminal ──────────────────────────────────────────
  { id: "TerminalRound", start: 248.45, end: 257.57, Component: A4.TerminalRound },
  { id: "TerminalBench4", start: 257.57, end: 280.59, Component: A4.TerminalBench4 },
  { id: "TerminalBench21", start: 280.59, end: 289.53, Component: A4.TerminalBench21 },
  { id: "OsWorldJobBench", start: 289.53, end: 307.73, Component: A4.OsWorldJobBench },
  { id: "Mastery", start: 307.73, end: 319.52, Component: A4.Mastery },

  // ── Act 5 · Visual and cyber ──────────────────────────────────
  { id: "SplitRound", start: 319.52, end: 332.54, Component: A5.SplitRound },
  { id: "VisualCoding", start: 332.54, end: 353.64, Component: A5.VisualCoding },
  { id: "CyberGym", start: 353.64, end: 370.48, Component: A5.CyberGym },
  { id: "ExploitGym", start: 370.48, end: 380.48, Component: A5.ExploitGym },
  { id: "Specialized", start: 380.48, end: 393.37, Component: A5.Specialized },

  // ── Act 6 · How it was trained ────────────────────────────────
  { id: "BuiltInOpen", start: 393.37, end: 410.33, Component: A6.BuiltInOpen },
  { id: "LiveRun", start: 410.33, end: 424.11, Component: A6.LiveRun },
  { id: "RlGains", start: 424.11, end: 440.19, Component: A6.RlGains },
  { id: "ThreeAxes", start: 440.19, end: 453.91, Component: A6.ThreeAxes },
  { id: "Guardrails", start: 453.91, end: 467.05, Component: A6.Guardrails },
  { id: "AllPublic", start: 467.05, end: 475.08, Component: A6.AllPublic },

  // ── Act 7 · Pricing and platform ──────────────────────────────
  { id: "PriceFreeze", start: 475.08, end: 489.64, Component: A7.PriceFreeze },
  { id: "ProPrices", start: 489.64, end: 503.36, Component: A7.ProPrices },
  { id: "FlashTier", start: 503.36, end: 512.32, Component: A7.FlashTier },
  { id: "UltraSpeed", start: 512.32, end: 522.58, Component: A7.UltraSpeed },
  { id: "Everywhere", start: 522.58, end: 537.38, Component: A7.Everywhere },
  { id: "Platform", start: 537.38, end: 549.27, Component: A7.Platform },

  // ── Act 8 · Verdict and close ─────────────────────────────────
  { id: "Verdict", start: 549.27, end: 560.05, Component: A8.Verdict },
  { id: "FinalScorecard", start: 560.05, end: 583.97, Component: A8.FinalScorecard },
  { id: "OpenStandard", start: 583.97, end: 593.77, Component: A8.OpenStandard },
  { id: "Subscribe", start: 593.77, end: 606.85, Component: A8.Subscribe },
  { id: "Tracking", start: 606.85, end: AUDIO_DURATION, Component: A8.Tracking },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
