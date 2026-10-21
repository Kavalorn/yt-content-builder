import type React from "react";
import * as A1 from "./scenes/Act1Headline";
import * as A2 from "./scenes/Act2Chart";
import * as A3 from "./scenes/Act3Speakers";
import * as A4 from "./scenes/Act4MissingName";
import * as A5 from "./scenes/Act5Switch";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/voxtral-3-beats-whisper-and-scribe-v2-in-voice.wav */
export const AUDIO_DURATION = 366.16;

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
 * Every boundary sits on a sentence start of base_assets/yt-video-64, so cuts
 * land in the gaps between phrases. Act boundaries are the chunk boundaries
 * of the recording and cannot move.
 *
 * Act 1 (0–63s) is the retention gate — CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The headline ──────────────────────────────────────
  { id: "HundredWords", start: 0, end: 12.28, Component: A1.HundredWords },
  { id: "OneHourMeeting", start: 12.28, end: 18.26, Component: A1.OneHourMeeting },
  { id: "Headline", start: 18.26, end: 29.44, Component: A1.Headline },
  { id: "Languages", start: 29.44, end: 37.66, Component: A1.Languages },
  { id: "SpeakersPrice", start: 37.66, end: 43.98, Component: A1.SpeakersPrice },
  { id: "HiddenRow", start: 43.98, end: 53.62, Component: A1.HiddenRow },
  { id: "Roadmap", start: 53.62, end: 63.31, Component: A1.Roadmap },

  // ── Act 2 · The chart behind the claim ────────────────────────
  { id: "BenchSetup", start: 63.31, end: 78.37, Component: A2.BenchSetup },
  { id: "TwoRuns", start: 78.37, end: 88.49, Component: A2.TwoRuns },
  { id: "FleursChart", start: 88.49, end: 112.19, Component: A2.FleursChart },
  { id: "Unlabeled", start: 112.19, end: 118.47, Component: A2.Unlabeled },
  { id: "NoSeparateScore", start: 118.47, end: 130.27, Component: A2.NoSeparateScore },
  { id: "HonestVersion", start: 130.27, end: 141.26, Component: A2.HonestVersion },

  // ── Act 3 · Who said what, and jargon ─────────────────────────
  { id: "WhoSaidWhat", start: 141.26, end: 160.96, Component: A3.WhoSaidWhat },
  { id: "DiarizationScores", start: 160.96, end: 176.5, Component: A3.DiarizationScores },
  { id: "Jargon", start: 176.5, end: 190.0, Component: A3.Jargon },
  { id: "TakesAHint", start: 190.0, end: 211.94, Component: A3.TakesAHint },
  { id: "Subscribe", start: 211.94, end: 218.29, Component: A3.Subscribe },

  // ── Act 4 · The name the headline leaves out ──────────────────
  { id: "RowTwo", start: 218.29, end: 232.83, Component: A4.RowTwo },
  { id: "SecondBoard", start: 232.83, end: 263.25, Component: A4.SecondBoard },
  { id: "LiveTranscription", start: 263.25, end: 275.39, Component: A4.LiveTranscription },
  { id: "Spotlight", start: 275.39, end: 286.0, Component: A4.Spotlight },

  // ── Act 5 · Who should switch ─────────────────────────────────
  { id: "WhoSwitches", start: 286.0, end: 305.8, Component: A5.WhoSwitches },
  { id: "MiniModel", start: 305.8, end: 324.74, Component: A5.MiniModel },
  { id: "BothModels", start: 324.74, end: 341.58, Component: A5.BothModels },
  { id: "VoiceAgent", start: 341.58, end: 351.18, Component: A5.VoiceAgent },
  { id: "HappyWithScribe", start: 351.18, end: 358.28, Component: A5.HappyWithScribe },
  { id: "YourOwnAudio", start: 358.28, end: AUDIO_DURATION, Component: A5.YourOwnAudio },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
