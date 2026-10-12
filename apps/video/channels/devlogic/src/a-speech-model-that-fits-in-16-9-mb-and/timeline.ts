import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Pipeline";
import * as A3 from "./scenes/Act3Recompute";
import * as A4 from "./scenes/Act4Scoreboard";
import * as A5 from "./scenes/Act5Engine";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-45 voice-over. */
export const AUDIO_DURATION = 365.97;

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
 * phrases. Act boundaries are the chunk boundaries of the recording; the gap
 * between one act's last sentence and the next act's first belongs to the
 * scene that was already on screen.
 *
 * Act 1 (0–64.5s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Sixteen point nine megabytes ──────────────────────
  { id: "SixteenNine", start: 0, end: 9.26, Component: A1.SixteenNine },
  { id: "NineTimes", start: 9.26, end: 17.84, Component: A1.NineTimes },
  { id: "FiveOfEight", start: 17.84, end: 29.16, Component: A1.FiveOfEight },
  { id: "FirstToken", start: 29.16, end: 44.72, Component: A1.FirstToken },
  { id: "Suspicious", start: 44.72, end: 57.54, Component: A1.Suspicious },
  { id: "OpenItUp", start: 57.54, end: 64.51, Component: A1.OpenItUp },

  // ── Act 2 · From sound to tokens ──────────────────────────────
  { id: "AudioIn", start: 64.51, end: 83.95, Component: A2.AudioIn },
  { id: "Halving", start: 83.95, end: 103.29, Component: A2.Halving },
  { id: "Encoder", start: 103.29, end: 116.21, Component: A2.Encoder },
  { id: "Decoder", start: 116.21, end: 124.19, Component: A2.Decoder },
  { id: "Vocabulary", start: 124.19, end: 140.22, Component: A2.Vocabulary },

  // ── Act 3 · What it refuses to recompute ──────────────────────
  { id: "ComputeOnce", start: 140.22, end: 162.22, Component: A3.ComputeOnce },
  { id: "FiveBeams", start: 162.22, end: 175.22, Component: A3.FiveBeams },
  { id: "DepthLadder", start: 175.22, end: 188.52, Component: A3.DepthLadder },
  { id: "Silence", start: 188.52, end: 203.04, Component: A3.Silence },
  { id: "Subscribe", start: 203.04, end: 210.57, Component: A3.Subscribe },

  // ── Act 4 · The scoreboard, honestly ──────────────────────────
  { id: "Scoreboard", start: 210.57, end: 238.61, Component: A4.Scoreboard },
  { id: "FairTest", start: 238.61, end: 259.85, Component: A4.FairTest },
  { id: "Caveat", start: 259.85, end: 268.25, Component: A4.Caveat },
  { id: "Speed", start: 268.25, end: 286.85, Component: A4.Speed },

  // ── Act 5 · The engine around it ──────────────────────────────
  { id: "Engine", start: 286.85, end: 301.01, Component: A5.Engine },
  { id: "VoiceToTool", start: 301.01, end: 315.87, Component: A5.VoiceToTool },
  { id: "Extras", start: 315.87, end: 330.97, Component: A5.Extras },
  { id: "Targets", start: 330.97, end: 340.19, Component: A5.Targets },
  { id: "Api", start: 340.19, end: 350.95, Component: A5.Api },
  { id: "Limits", start: 350.95, end: 360.75, Component: A5.Limits },
  { id: "MovedTheLine", start: 360.75, end: AUDIO_DURATION, Component: A5.MovedTheLine },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
