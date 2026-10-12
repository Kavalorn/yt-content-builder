import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Patience";
import * as A3 from "./scenes/Act3Codemode";
import * as A4 from "./scenes/Act4Cache";
import * as A5 from "./scenes/Act5Durable";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/pi-1-0-what-s-actually-new-in-the-minima-voice.wav */
export const AUDIO_DURATION = 359.5;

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
 * Scene boundaries sit on sentence starts of the narration, and act
 * boundaries on the chunk boundaries of the recording, so cuts land in the
 * gaps between phrases rather than over them.
 *
 * Act 1 (0–69s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Seven stuck to the wall ───────────────────────────
  { id: "Hook", start: 0, end: 11.0, Component: A1.Hook },
  { id: "TheWall", start: 11.0, end: 19.16, Component: A1.TheWall },
  { id: "MeetPi", start: 19.16, end: 24.82, Component: A1.MeetPi },
  { id: "ItWaits", start: 24.82, end: 37.68, Component: A1.ItWaits },
  { id: "TheFilter", start: 37.68, end: 48.12, Component: A1.TheFilter },
  { id: "TheList", start: 48.12, end: 69.23, Component: A1.TheList },

  // ── Act 2 · What Pi already was, and why it waits ─────────────
  { id: "AlreadyWas", start: 69.23, end: 89.25, Component: A2.AlreadyWas },
  { id: "Trust", start: 89.25, end: 104.61, Component: A2.Trust },
  { id: "DeadWeight", start: 104.61, end: 118.87, Component: A2.DeadWeight },
  { id: "TheScale", start: 118.87, end: 128.05, Component: A2.TheScale },
  { id: "StillPi", start: 128.05, end: 143.74, Component: A2.StillPi },

  // ── Act 3 · MCP through Codemode, tools on demand ─────────────
  { id: "HeldOff", start: 143.74, end: 155.66, Component: A3.HeldOff },
  { id: "CodeMode", start: 155.66, end: 165.14, Component: A3.CodeMode },
  { id: "BeyondText", start: 165.14, end: 180.56, Component: A3.BeyondText },
  { id: "Deferred", start: 180.56, end: 201.82, Component: A3.Deferred },
  { id: "SideBySide", start: 201.82, end: 212.26, Component: A3.SideBySide },
  { id: "Subscribe", start: 212.26, end: 218.21, Component: A3.Subscribe },

  // ── Act 4 · Cache warming, live instructions, the new TUI ─────
  { id: "PromptCache", start: 218.21, end: 232.49, Component: A4.PromptCache },
  { id: "GoesCold", start: 232.49, end: 243.71, Component: A4.GoesCold },
  { id: "Resend", start: 243.71, end: 251.07, Component: A4.Resend },
  { id: "MidConversation", start: 251.07, end: 271.35, Component: A4.MidConversation },
  { id: "NewTui", start: 271.35, end: 277.69, Component: A4.NewTui },
  { id: "SevenTested", start: 277.69, end: 289.74, Component: A4.SevenTested },

  // ── Act 5 · Pi Durable and the word no ────────────────────────
  { id: "Mismatch", start: 289.74, end: 310.8, Component: A5.Mismatch },
  { id: "DidntCram", start: 310.8, end: 318.16, Component: A5.DidntCram },
  { id: "PiDurable", start: 318.16, end: 332.92, Component: A5.PiDurable },
  { id: "GetIt", start: 332.92, end: 345.02, Component: A5.GetIt },
  { id: "TheLesson", start: 345.02, end: AUDIO_DURATION, Component: A5.TheLesson },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
