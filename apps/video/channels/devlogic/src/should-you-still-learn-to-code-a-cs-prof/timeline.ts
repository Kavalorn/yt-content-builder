import type React from "react";
import * as A1 from "./scenes/Act1Question";
import * as A2 from "./scenes/Act2WhatItIs";
import * as A3 from "./scenes/Act3WriteIt";
import * as A4 from "./scenes/Act4TheAnd";
import * as A5 from "./scenes/Act5Juniors";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-48 voice-over. */
export const AUDIO_DURATION = 369.94;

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
 * Scene boundaries sit on sentence starts; act boundaries are the chunk
 * boundaries of the recording, so the short silence between two acts belongs
 * to the scene that opens the next act.
 *
 * Act 1 (0–68s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The question ──────────────────────────────────────
  { id: "GhostCode", start: 0, end: 6.04, Component: A1.GhostCode },
  { id: "Professor", start: 6.04, end: 12.98, Component: A1.Professor },
  { id: "NotABan", start: 12.98, end: 16.54, Component: A1.NotABan },
  { id: "WhoHeIs", start: 16.54, end: 26.08, Component: A1.WhoHeIs },
  { id: "TheQuestion", start: 26.08, end: 38.62, Component: A1.TheQuestion },
  { id: "YesAnd", start: 38.62, end: 45.32, Component: A1.YesAnd },
  { id: "Threads", start: 45.32, end: 68.27, Component: A1.Threads },

  // ── Act 2 · What programming actually is ──────────────────────
  { id: "TwoThings", start: 68.27, end: 88.39, Component: A2.TwoThings },
  { id: "Ladder", start: 88.39, end: 101.69, Component: A2.Ladder },
  { id: "Deterministic", start: 101.69, end: 121.13, Component: A2.Deterministic },
  { id: "Accidental", start: 121.13, end: 140.93, Component: A2.Accidental },
  { id: "HowWouldYouTell", start: 140.93, end: 146.54, Component: A2.HowWouldYouTell },

  // ── Act 3 · Write it yourself ─────────────────────────────────
  { id: "ReadingSkill", start: 146.54, end: 160.62, Component: A3.ReadingSkill },
  { id: "Apprentice", start: 160.62, end: 171.62, Component: A3.Apprentice },
  { id: "NotAntiAI", start: 171.62, end: 177.2, Component: A3.NotAntiAI },
  { id: "StuckWall", start: 177.2, end: 192.94, Component: A3.StuckWall },
  { id: "Berkeley", start: 192.94, end: 200.44, Component: A3.Berkeley },
  { id: "AgentsMd", start: 200.44, end: 207.92, Component: A3.AgentsMd },
  { id: "Subscribe", start: 207.92, end: 214.32, Component: A3.Subscribe },

  // ── Act 4 · The and ───────────────────────────────────────────
  { id: "WillChange", start: 214.32, end: 222.8, Component: A4.WillChange },
  { id: "SkillBoard", start: 222.8, end: 235.96, Component: A4.SkillBoard },
  { id: "Business", start: 235.96, end: 252.02, Component: A4.Business },
  { id: "Architecture", start: 252.02, end: 271.54, Component: A4.Architecture },
  { id: "BrainRot", start: 271.54, end: 285.54, Component: A4.BrainRot },
  { id: "HisSplit", start: 285.54, end: 295.23, Component: A4.HisSplit },

  // ── Act 5 · Juniors and the job hunt ──────────────────────────
  { id: "TwoRunners", start: 295.23, end: 320.49, Component: A5.TwoRunners },
  { id: "BoomBust", start: 320.49, end: 329.49, Component: A5.BoomBust },
  { id: "Lottery", start: 329.49, end: 336.19, Component: A5.Lottery },
  { id: "FourFs", start: 336.19, end: 349.17, Component: A5.FourFs },
  { id: "Costco", start: 349.17, end: 360.61, Component: A5.Costco },
  { id: "Answer", start: 360.61, end: AUDIO_DURATION, Component: A5.Answer },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
