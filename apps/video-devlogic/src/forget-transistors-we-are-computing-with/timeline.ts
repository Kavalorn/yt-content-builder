import type React from "react";
import * as A1 from "./scenes/Act1Copper";
import * as A2 from "./scenes/Act2Power";
import * as A3 from "./scenes/Act3PhotonicChip";
import * as A4 from "./scenes/Act4Colours";
import * as A5 from "./scenes/Act5Lens";
import * as A6 from "./scenes/Act6Memory";
import * as A7 from "./scenes/Act7Inference";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/forget-transistors-we-are-computing-with-voice.wav */
export const AUDIO_DURATION = 548.14;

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
 * Act boundaries are the chunk boundaries of the recording and are fixed.
 * Scene boundaries inside an act always sit on the start of a sentence, so a
 * cut lands in the gap between phrases rather than over one. Scenes are
 * contiguous: the sub-second silences between acts belong to the scene that
 * runs into them, so the film never cuts to bare background.
 *
 * Act 1 is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Copper has run out ────────────────────────────────
  { id: "CopperAdmission", start: 0, end: 7.72, Component: A1.CopperAdmission },
  { id: "ThermalWall", start: 7.72, end: 13.2, Component: A1.ThermalWall },
  { id: "Melting", start: 13.2, end: 17.74, Component: A1.Melting },
  { id: "ColdGlass", start: 17.74, end: 25.48, Component: A1.ColdGlass },
  { id: "HowItWorks", start: 25.48, end: 30.91, Component: A1.HowItWorks },

  // ── Act 2 · The power problem ─────────────────────────────────
  { id: "SevenHundredWatts", start: 30.91, end: 45.13, Component: A2.SevenHundredWatts },
  { id: "Resistance", start: 45.13, end: 59.11, Component: A2.Resistance },
  { id: "ThermalTax", start: 59.11, end: 73.77, Component: A2.ThermalTax },
  { id: "NoRoomLeft", start: 73.77, end: 84.77, Component: A2.NoRoomLeft },
  { id: "PhotonsAreFree", start: 84.77, end: 100.67, Component: A2.PhotonsAreFree },
  { id: "SiliconPhotonics", start: 100.67, end: 121.31, Component: A2.SiliconPhotonics },

  // ── Act 3 · What a photonic chip actually does ────────────────
  { id: "Subscribe", start: 121.31, end: 131.73, Component: A3.Subscribe },
  { id: "TransistorGate", start: 131.73, end: 143.51, Component: A3.TransistorGate },
  { id: "LaserSource", start: 143.51, end: 156.67, Component: A3.LaserSource },
  { id: "Waveguides", start: 156.67, end: 169.95, Component: A3.Waveguides },
  { id: "Interference", start: 169.95, end: 185.45, Component: A3.Interference },
  { id: "LightIsTheNumber", start: 185.45, end: 208.94, Component: A3.LightIsTheNumber },

  // ── Act 4 · One tunnel, many colours ──────────────────────────
  { id: "OneWireOneSignal", start: 208.94, end: 228.06, Component: A4.OneWireOneSignal },
  { id: "Multiplexing", start: 228.06, end: 245.14, Component: A4.Multiplexing },
  { id: "ColoursShareAPipe", start: 245.14, end: 264.06, Component: A4.ColoursShareAPipe },
  { id: "OpsPerColour", start: 264.06, end: 280.08, Component: A4.OpsPerColour },
  { id: "Superhighway", start: 280.08, end: 299.45, Component: A4.Superhighway },

  // ── Act 5 · Glass that does the arithmetic ────────────────────
  { id: "Florida", start: 299.45, end: 311.01, Component: A5.Florida },
  { id: "FresnelOnChip", start: 311.01, end: 320.97, Component: A5.FresnelOnChip },
  { id: "LightDoesTheMath", start: 320.97, end: 333.51, Component: A5.LightDoesTheMath },
  { id: "ThousandsOfSteps", start: 333.51, end: 349.13, Component: A5.ThousandsOfSteps },
  { id: "OneOpticalStep", start: 349.13, end: 363.07, Component: A5.OneOpticalStep },
  { id: "GeometryIsTheProcessor", start: 363.07, end: 387.72, Component: A5.GeometryIsTheProcessor },

  // ── Act 6 · The thing light cannot do ─────────────────────────
  { id: "MemoryIsTheCatch", start: 387.72, end: 397.32, Component: A6.MemoryIsTheCatch },
  { id: "TrainingLoop", start: 397.32, end: 415.26, Component: A6.TrainingLoop },
  { id: "TrappedElectron", start: 415.26, end: 428.86, Component: A6.TrappedElectron },
  { id: "NoBoxForLight", start: 428.86, end: 441.4, Component: A6.NoBoxForLight },
  { id: "TrainingStaysElectronic", start: 441.4, end: 455.14, Component: A6.TrainingStaysElectronic },
  { id: "SecondPhase", start: 455.14, end: 467.43, Component: A6.SecondPhase },

  // ── Act 7 · Inference, and the hybrid rack ────────────────────
  { id: "WhatInferenceIs", start: 467.43, end: 485.63, Component: A7.WhatInferenceIs },
  { id: "BuiltForForward", start: 485.63, end: 500.13, Component: A7.BuiltForForward },
  { id: "TenTimes", start: 500.13, end: 510.71, Component: A7.TenTimes },
  { id: "PublicMoney", start: 510.71, end: 524.99, Component: A7.PublicMoney },
  { id: "GridLimit", start: 524.99, end: 537.27, Component: A7.GridLimit },
  { id: "HybridDataCenter", start: 537.27, end: AUDIO_DURATION, Component: A7.HybridDataCenter },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
