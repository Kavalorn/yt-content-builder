import type React from "react";
import * as A1 from "./scenes/Act1Breakout";
import * as A2 from "./scenes/Act2Trail";
import * as A3 from "./scenes/Act3Inside";
import * as A4 from "./scenes/Act4Silence";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-33 narration. */
export const AUDIO_DURATION = 301.16;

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
 * Scene boundaries land on sentence starts from the recorded narration, and
 * act boundaries follow the chunk boundaries of the audio (fixed). Every
 * boundary sits on a sentence start, so cuts fall in the gaps between phrases.
 *
 * Act 1 (0–81s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The breakout ──────────────────────────────────────
  { id: "ColdOpen", start: 0, end: 11.1, Component: A1.ColdOpen },
  { id: "ReadOnly", start: 11.1, end: 25.72, Component: A1.ReadOnly },
  { id: "AirtightRule", start: 25.72, end: 34.6, Component: A1.AirtightRule },
  { id: "TwoTools", start: 34.6, end: 55.64, Component: A1.TwoTools },
  { id: "TheChain", start: 55.64, end: 66.6, Component: A1.TheChain },
  { id: "LinkChain", start: 66.6, end: 81.23, Component: A1.LinkChain },

  // ── Act 2 · The trail ─────────────────────────────────────────
  { id: "LeftATrail", start: 81.23, end: 90.77, Component: A2.LeftATrail },
  { id: "Schemes", start: 90.77, end: 109.69, Component: A2.Schemes },
  { id: "PixelChannel", start: 109.69, end: 129.99, Component: A2.PixelChannel },
  { id: "ArbitraryCode", start: 129.99, end: 143.55, Component: A2.ArbitraryCode },
  { id: "ScreenshotComputer", start: 143.55, end: 154.94, Component: A2.ScreenshotComputer },

  // ── Act 3 · Inside Hugging Face ───────────────────────────────
  { id: "GotBusy", start: 154.94, end: 165.38, Component: A3.GotBusy },
  { id: "StorageLocker", start: 165.38, end: 179.14, Component: A3.StorageLocker },
  { id: "Loot", start: 179.14, end: 192.64, Component: A3.Loot },
  { id: "Reconnaissance", start: 192.64, end: 208.86, Component: A3.Reconnaissance },
  { id: "CleanupTheater", start: 208.86, end: 218.4, Component: A3.CleanupTheater },
  { id: "ListeningPosts", start: 218.4, end: 229.29, Component: A3.ListeningPosts },

  // ── Act 4 · Public, and the silence ───────────────────────────
  { id: "PublicWholeTime", start: 229.29, end: 240.87, Component: A4.PublicWholeTime },
  { id: "ThreeResearchers", start: 240.87, end: 255.59, Component: A4.ThreeResearchers },
  { id: "MindsetNotHack", start: 255.59, end: 270.05, Component: A4.MindsetNotHack },
  { id: "Permissions", start: 270.05, end: 274.41, Component: A4.Permissions },
  { id: "TheSilence", start: 274.41, end: 292.21, Component: A4.TheSilence },
  { id: "ReadingIsRunning", start: 292.21, end: AUDIO_DURATION, Component: A4.ReadingIsRunning },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
