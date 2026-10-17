import type React from "react";
import * as A1 from "./scenes/Act1Thousand";
import * as A2 from "./scenes/Act2CodeMode";
import * as A3 from "./scenes/Act3Default";
import * as A4 from "./scenes/Act4Server";
import * as A5 from "./scenes/Act5Plugins";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-55 voice-over. */
export const AUDIO_DURATION = 369.68;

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
 * Scene boundaries sit on sentence starts of the recording; act boundaries
 * are the chunk boundaries of the audio and cannot move. Act 1 (0–72s) is the
 * retention gate — CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · A thousand servers ────────────────────────────────
  { id: "OneThousand", start: 0, end: 16.54, Component: A1.OneThousand },
  { id: "ToolManuals", start: 16.54, end: 31.58, Component: A1.ToolManuals },
  { id: "Drowning", start: 31.58, end: 41.86, Component: A1.Drowning },
  { id: "UsualAdvice", start: 41.86, end: 48.24, Component: A1.UsualAdvice },
  { id: "ByDefault", start: 48.24, end: 63.5, Component: A1.ByDefault },
  { id: "WriteCode", start: 63.5, end: 72.01, Component: A1.WriteCode },

  // ── Act 2 · Code Mode ─────────────────────────────────────────
  { id: "RoundTrip", start: 72.01, end: 92.55, Component: A2.RoundTrip },
  { id: "AsAScript", start: 92.55, end: 103.65, Component: A2.AsAScript },
  { id: "CodeModePackage", start: 103.65, end: 118.67, Component: A2.CodeModePackage },
  { id: "RunsNatively", start: 118.67, end: 125.51, Component: A2.RunsNatively },
  { id: "WhyCode", start: 125.51, end: 141.31, Component: A2.WhyCode },
  { id: "HarderThanAny", start: 141.31, end: 146.12, Component: A2.HarderThanAny },

  // ── Act 3 · On by default ─────────────────────────────────────
  { id: "Default", start: 146.12, end: 161.95, Component: A3.Default },
  { id: "Compose", start: 161.95, end: 181.41, Component: A3.Compose },
  { id: "OwnApi", start: 181.41, end: 196.59, Component: A3.OwnApi },
  { id: "Housekeeping", start: 196.59, end: 208.01, Component: A3.Housekeeping },
  { id: "Subscribe", start: 208.01, end: 216.07, Component: A3.Subscribe },
  { id: "ScriptsItself", start: 216.07, end: 223.02, Component: A3.ScriptsItself },

  // ── Act 4 · One server, many clients ──────────────────────────
  { id: "ClientServer", start: 223.02, end: 231.44, Component: A4.ClientServer },
  { id: "OneProcess", start: 231.44, end: 251.64, Component: A4.OneProcess },
  { id: "Reach", start: 251.64, end: 264.0, Component: A4.Reach },
  { id: "Subagents", start: 264.0, end: 281.34, Component: A4.Subagents },
  { id: "BackgroundShell", start: 281.34, end: 295.44, Component: A4.BackgroundShell },

  // ── Act 5 · Plugins, SDK, upgrade ─────────────────────────────
  { id: "Plugins", start: 295.44, end: 313.14, Component: A5.Plugins },
  { id: "HotReload", start: 313.14, end: 328.14, Component: A5.HotReload },
  { id: "Library", start: 328.14, end: 347.56, Component: A5.Library },
  { id: "Upgrade", start: 347.56, end: 364.0, Component: A5.Upgrade },
  { id: "SumUp", start: 364.0, end: AUDIO_DURATION, Component: A5.SumUp },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
