import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2TheStudy";
import * as A3 from "./scenes/Act3Identity";
import * as A4 from "./scenes/Act4RejectAll";
import * as A5 from "./scenes/Act5Aftermath";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/your-ai-chatbot-is-spying-on-you-a-priva-voice.wav */
export const AUDIO_DURATION = 386.4;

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
 * Scene boundaries sit on sentence starts from the narration; act boundaries
 * are the audio's own chunk boundaries and cannot move. Act 1 (0–76s) is the
 * retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The title that names your chat ────────────────────
  { id: "ChatTitle", start: 0, end: 8.62, Component: A1.ChatTitle },
  { id: "RealTitle", start: 8.62, end: 15.16, Component: A1.RealTitle },
  { id: "SevenTrackers", start: 15.16, end: 32.76, Component: A1.SevenTrackers },
  { id: "PublicLink", start: 32.76, end: 47.08, Component: A1.PublicLink },
  { id: "NineOfNine", start: 47.08, end: 57.76, Component: A1.NineOfNine },
  { id: "TrapLinks", start: 57.76, end: 76.67, Component: A1.TrapLinks },

  // ── Act 2 · The study and what leaks ──────────────────────────
  { id: "TheStudy", start: 76.67, end: 86.93, Component: A2.TheStudy },
  { id: "NineApps", start: 86.93, end: 96.65, Component: A2.NineApps },
  { id: "Domains", start: 96.65, end: 106.47, Component: A2.Domains },
  { id: "WhatTheySee", start: 106.47, end: 124.25, Component: A2.WhatTheySee },
  { id: "LeakedPieces", start: 124.25, end: 147.11, Component: A2.LeakedPieces },
  { id: "TitlesAndIds", start: 147.11, end: 160.46, Component: A2.TitlesAndIds },

  // ── Act 3 · Tied to your identity ─────────────────────────────
  { id: "ClueToProfile", start: 160.46, end: 167.68, Component: A3.ClueToProfile },
  { id: "HashedEmail", start: 167.68, end: 188.6, Component: A3.HashedEmail },
  { id: "AdvertisingId", start: 188.6, end: 204.8, Component: A3.AdvertisingId },
  { id: "ServerSide", start: 204.8, end: 224.08, Component: A3.ServerSide },
  { id: "ClaudeRelay", start: 224.08, end: 232.06, Component: A3.ClaudeRelay },
  { id: "Subscribe", start: 232.06, end: 237.19, Component: A3.Subscribe },

  // ── Act 4 · Reject all, and what still flows ──────────────────
  { id: "RejectAll", start: 237.19, end: 253.66, Component: A4.RejectAll },
  { id: "SometimesHelps", start: 253.66, end: 260.62, Component: A4.SometimesHelps },
  { id: "NoWayOut", start: 260.62, end: 271.12, Component: A4.NoWayOut },
  { id: "ShareButton", start: 271.12, end: 287.28, Component: A4.ShareButton },
  { id: "TrapsReturn", start: 287.28, end: 303.96, Component: A4.TrapsReturn },
  { id: "WhoReads", start: 303.96, end: 311.04, Component: A4.WhoReads },

  // ── Act 5 · Aftermath and what to do ──────────────────────────
  { id: "Reported", start: 311.04, end: 330.84, Component: A5.Reported },
  { id: "StillPublic", start: 330.84, end: 346.7, Component: A5.StillPublic },
  { id: "Caveat", start: 346.7, end: 357.0, Component: A5.Caveat },
  { id: "WhatToDo", start: 357.0, end: 371.54, Component: A5.WhatToDo },
  { id: "ProviderFix", start: 371.54, end: 379.14, Component: A5.ProviderFix },
  { id: "Audience", start: 379.14, end: AUDIO_DURATION, Component: A5.Audience },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
