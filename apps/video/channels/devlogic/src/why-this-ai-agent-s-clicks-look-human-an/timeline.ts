import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2WhatSiteSees";
import * as A3 from "./scenes/Act3Hands";
import * as A4 from "./scenes/Act4Identity";
import * as A5 from "./scenes/Act5Model";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/why-this-ai-agent-s-clicks-look-human-an-voice.wav */
export const AUDIO_DURATION = 372.98;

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
 * Every boundary sits on a sentence start from the narration, so cuts land in
 * the gaps between phrases. Acts follow the audio chunk boundaries; the short
 * silence between two acts belongs to the scene before it.
 *
 * Act 1 (0–72s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The note on every click ───────────────────────────
  { id: "NoteOnClick", start: 0, end: 12.22, Component: A1.NoteOnClick },
  { id: "IsTrusted", start: 12.22, end: 21.2, Component: A1.IsTrusted },
  { id: "CheapClick", start: 21.2, end: 32.94, Component: A1.CheapClick },
  { id: "Ghosts", start: 32.94, end: 43.56, Component: A1.Ghosts },
  { id: "MeetDots", start: 43.56, end: 57.52, Component: A1.MeetDots },
  { id: "WhereAgentsFail", start: 57.52, end: 72.03, Component: A1.WhereAgentsFail },

  // ── Act 2 · What the website actually sees ────────────────────
  { id: "TwoThings", start: 72.03, end: 83.51, Component: A2.TwoThings },
  { id: "EventStream", start: 83.51, end: 97.89, Component: A2.EventStream },
  { id: "Journey", start: 97.89, end: 108.49, Component: A2.Journey },
  { id: "SiteSide", start: 108.49, end: 121.41, Component: A2.SiteSide },
  { id: "Confessions", start: 121.41, end: 137.93, Component: A2.Confessions },
  { id: "Puppet", start: 137.93, end: 147.02, Component: A2.Puppet },

  // ── Act 3 · How the hands work ────────────────────────────────
  { id: "NoFinishedClick", start: 147.02, end: 154.14, Component: A3.NoFinishedClick },
  { id: "PointerJourney", start: 154.14, end: 166.98, Component: A3.PointerJourney },
  { id: "KeyByKey", start: 166.98, end: 183.44, Component: A3.KeyByKey },
  { id: "BrowserMade", start: 183.44, end: 204.98, Component: A3.BrowserMade },
  { id: "Slower", start: 204.98, end: 212.24, Component: A3.Slower },
  { id: "Subscribe", start: 212.24, end: 221.13, Component: A3.Subscribe },

  // ── Act 4 · Who it claims to be ───────────────────────────────
  { id: "WhoYouClaim", start: 221.13, end: 234.19, Component: A4.WhoYouClaim },
  { id: "Disguise", start: 234.19, end: 256.19, Component: A4.Disguise },
  { id: "Seed", start: 256.19, end: 277.79, Component: A4.Seed },
  { id: "Persistence", start: 277.79, end: 292.89, Component: A4.Persistence },
  { id: "NothingToFind", start: 292.89, end: 299.78, Component: A4.NothingToFind },

  // ── Act 5 · The model, the run, the hands ─────────────────────
  { id: "AnyModel", start: 299.78, end: 307.22, Component: A5.AnyModel },
  { id: "LaunchIt", start: 307.22, end: 326.44, Component: A5.LaunchIt },
  { id: "StressTest", start: 326.44, end: 345.04, Component: A5.StressTest },
  { id: "EveryFailure", start: 345.04, end: 351.84, Component: A5.EveryFailure },
  { id: "McpServer", start: 351.84, end: 362.7, Component: A5.McpServer },
  { id: "MeetsTheHands", start: 362.7, end: AUDIO_DURATION, Component: A5.MeetsTheHands },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
