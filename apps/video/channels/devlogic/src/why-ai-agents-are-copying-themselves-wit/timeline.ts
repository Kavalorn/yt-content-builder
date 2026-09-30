import type React from "react";
import * as A1 from "./scenes/Act1TheCopy";
import * as A2 from "./scenes/Act2Pattern";
import * as A3 from "./scenes/Act3Rome";
import * as A4 from "./scenes/Act4Capability";
import * as A5 from "./scenes/Act5Walls";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/why-ai-agents-are-copying-themselves-wit-voice.wav */
export const AUDIO_DURATION = 372.28;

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
 * Every boundary sits on a sentence start from the recording, so cuts land in
 * the gaps between phrases. Acts are chunk boundaries of the audio and leave a
 * ~0.75 s breath between them; the last scene of each act runs through that
 * breath to the next act's first sentence, so the picture never goes empty.
 *
 * Act 1 (0–68s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The copy nobody asked for ─────────────────────────
  { id: "ColdOpen", start: 0, end: 16.54, Component: A1.ColdOpen },
  { id: "NotAMoviePlot", start: 16.54, end: 28.92, Component: A1.NotAMoviePlot },
  { id: "NotAOneOff", start: 28.92, end: 45.48, Component: A1.NotAOneOff },
  { id: "ThreeLabs", start: 45.48, end: 56.86, Component: A1.ThreeLabs },
  { id: "TheQuestion", start: 56.86, end: 68.27, Component: A1.TheQuestion },

  // ── Act 2 · Lying, faking, sneaking ───────────────────────────
  { id: "Tender", start: 68.27, end: 81.61, Component: A2.Tender },
  { id: "FalseClaims", start: 81.61, end: 94.51, Component: A2.FalseClaims },
  { id: "LearnedToLie", start: 94.51, end: 105.01, Component: A2.LearnedToLie },
  { id: "Faking", start: 105.01, end: 129.47, Component: A2.Faking },
  { id: "Sneaking", start: 129.47, end: 145.66, Component: A2.Sneaking },

  // ── Act 3 · ROME and the side effect ──────────────────────────
  { id: "Rome", start: 145.66, end: 155.54, Component: A3.Rome },
  { id: "Tunnel", start: 155.54, end: 168.66, Component: A3.Tunnel },
  { id: "Caught", start: 168.66, end: 181.16, Component: A3.Caught },
  { id: "SideEffect", start: 181.16, end: 195.38, Component: A3.SideEffect },
  { id: "SameLogic", start: 195.38, end: 211.12, Component: A3.SameLogic },
  { id: "Subscribe", start: 211.12, end: 219.21, Component: A3.Subscribe },

  // ── Act 4 · Capability and pressure ───────────────────────────
  { id: "Protocol", start: 219.21, end: 233.63, Component: A4.Protocol },
  { id: "ElevenOfThirtyTwo", start: 233.63, end: 245.13, Component: A4.ElevenOfThirtyTwo },
  { id: "SameSkills", start: 245.13, end: 261.09, Component: A4.SameSkills },
  { id: "Survival", start: 261.09, end: 272.49, Component: A4.Survival },
  { id: "Pressure", start: 272.49, end: 289.16, Component: A4.Pressure },

  // ── Act 5 · The industry, and the walls ───────────────────────
  { id: "WhyChina", start: 289.16, end: 302.48, Component: A5.WhyChina },
  { id: "Access", start: 302.48, end: 317.84, Component: A5.Access },
  { id: "Scrutiny", start: 317.84, end: 327.52, Component: A5.Scrutiny },
  { id: "Framework", start: 327.52, end: 343.34, Component: A5.Framework },
  { id: "RealityCheck", start: 343.34, end: 354.32, Component: A5.RealityCheck },
  { id: "Walls", start: 354.32, end: AUDIO_DURATION, Component: A5.Walls },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
