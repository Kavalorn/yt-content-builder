import type React from "react";
import * as A1 from "./scenes/Act1Hook";
import * as A2 from "./scenes/Act2Toolbox";
import * as A3 from "./scenes/Act3Subscribe";
import * as A4 from "./scenes/Act4Models";
import * as A5 from "./scenes/Act5Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-14/yt-video-14.wav */
export const AUDIO_DURATION = 66.79;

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
export const rel = (start: number) => (t: number) =>
  Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * timeline.csv has a single block (0 → 66.79s) — the whole recording is one
 * continuous, unbroken thought, so there is no block-level act boundary to
 * inherit. Acts below are grouped by subject instead: every scene boundary
 * still sits on a sentence start from yt-video-14.toon, so cuts land in the
 * gaps between phrases, never over them. Act 1 is deliberately a single short
 * beat — rule 4 wants the retention hook first, before the tool names start.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Own it, or rent it ──────────────────────────────────
  { id: "FiveTools", start: 0, end: 5.74, Component: A1.FiveTools },

  // ── Act 2 · The toolbox ──────────────────────────────────────────
  { id: "Ollama", start: 5.74, end: 12.5, Component: A2.Ollama },
  { id: "LmStudio", start: 12.5, end: 20.08, Component: A2.LmStudio },
  { id: "LlamaCpp", start: 20.08, end: 28.6, Component: A2.LlamaCpp },
  { id: "Vllm", start: 28.6, end: 36, Component: A2.Vllm },

  // ── Act 3 · Subscribe ─────────────────────────────────────────────
  { id: "Subscribe", start: 36, end: 40.48, Component: A3.Subscribe },

  // ── Act 4 · The models caught up ─────────────────────────────────
  { id: "ClosingTheGap", start: 40.48, end: 53.4, Component: A4.ClosingTheGap },

  // ── Act 5 · Pick your tool ────────────────────────────────────────
  { id: "PickYourTool", start: 53.4, end: 61.24, Component: A5.PickYourTool },
  {
    id: "MeterStopsRunning",
    start: 61.24,
    end: AUDIO_DURATION,
    Component: A5.MeterStopsRunning,
  },

  // ── End card ──────────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
