import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Connectome";
import * as A3 from "./scenes/Act3VonNeumann";
import * as A4 from "./scenes/Act4Neuromorphic";
import * as A5 from "./scenes/Act5Embodied";
import * as A6 from "./scenes/Act6HumanScale";
import * as A7 from "./scenes/Act7Cost";
import * as A8 from "./scenes/Act8Synthetic";
import * as A9 from "./scenes/Act9Dimorphism";
import * as A10 from "./scenes/Act10Dynome";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/modern-ai-is-horribly-inefficient-compar-voice.wav */
export const AUDIO_DURATION = 915.16;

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
 * Act boundaries are the chunk boundaries of the recording and cannot move.
 * Every scene boundary inside an act sits on the start of a spoken sentence,
 * so a cut always lands in the gap between two phrases.
 *
 * Act 1 (0–36.75 s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open: microwatts against a reactor ────────────
  { id: "PowerBill", start: 0, end: 7.44, Component: A1.PowerBill },
  { id: "TinyFly", start: 7.44, end: 15.58, Component: A1.TinyFly },
  { id: "FifteenOrders", start: 15.58, end: 23.0, Component: A1.FifteenOrders },
  { id: "TheWiring", start: 23.0, end: 31.66, Component: A1.TheWiring },
  { id: "ArchitectureBug", start: 31.66, end: 36.75, Component: A1.ArchitectureBug },

  // ── Act 2 · The connectome, and what it cost to draw ───────────
  { id: "Published", start: 36.75, end: 51.93, Component: A2.Published },
  { id: "WholeSystem", start: 51.93, end: 62.89, Component: A2.WholeSystem },
  { id: "SixteenYears", start: 62.89, end: 82.45, Component: A2.SixteenYears },
  { id: "TheLadder", start: 82.45, end: 95.73, Component: A2.TheLadder },
  { id: "HowItWasMade", start: 95.73, end: 112.39, Component: A2.HowItWasMade },
  { id: "ExactSchematic", start: 112.39, end: 131.42, Component: A2.ExactSchematic },

  // ── Act 3 · Von Neumann against a spiking brain ────────────────
  { id: "VonNeumann", start: 131.42, end: 147.08, Component: A3.VonNeumann },
  { id: "EveryWeight", start: 147.08, end: 164.3, Component: A3.EveryWeight },
  { id: "SparseByDefault", start: 164.3, end: 193.42, Component: A3.SparseByDefault },
  { id: "WristwatchBudget", start: 193.42, end: 208.3, Component: A3.WristwatchBudget },
  { id: "IdleGates", start: 208.3, end: 219.5, Component: A3.IdleGates },
  { id: "BuildTheChip", start: 219.5, end: 232.51, Component: A3.BuildTheChip },

  // ── Act 4 · Neuromorphic engineering ───────────────────────────
  { id: "IntoSilicon", start: 232.51, end: 246.77, Component: A4.IntoSilicon },
  { id: "Loihi", start: 246.77, end: 262.51, Component: A4.Loihi },
  { id: "FpgaOlfactory", start: 262.51, end: 278.53, Component: A4.FpgaOlfactory },
  { id: "NoClock", start: 278.53, end: 288.45, Component: A4.NoClock },
  { id: "Subscribe", start: 288.45, end: 300.65, Component: A4.Subscribe },
  { id: "InnateAlgorithm", start: 300.65, end: 320.81, Component: A4.InnateAlgorithm },

  // ── Act 5 · The brain that played Doom ─────────────────────────
  { id: "IntoTheGame", start: 320.81, end: 332.71, Component: A5.IntoTheGame },
  { id: "EyesAndPain", start: 332.71, end: 347.39, Component: A5.EyesAndPain },
  { id: "ToTheMotorCell", start: 347.39, end: 365.87, Component: A5.ToTheMotorCell },
  { id: "GraphModel", start: 365.87, end: 381.71, Component: A5.GraphModel },
  { id: "NoTraining", start: 381.71, end: 397.85, Component: A5.NoTraining },
  { id: "InductiveBias", start: 397.85, end: 417.48, Component: A5.InductiveBias },

  // ── Act 6 · The human-scale wall ───────────────────────────────
  { id: "TheBottleneck", start: 417.48, end: 434.64, Component: A6.TheBottleneck },
  { id: "CubicMillimetre", start: 434.64, end: 454.88, Component: A6.CubicMillimetre },
  { id: "PetabyteSpeck", start: 454.88, end: 468.1, Component: A6.PetabyteSpeck },
  { id: "WholeOrgan", start: 468.1, end: 484.3, Component: A6.WholeOrgan },
  { id: "Zettabytes", start: 484.3, end: 506.5, Component: A6.Zettabytes },
  { id: "NotYetBuilt", start: 506.5, end: 524.39, Component: A6.NotYetBuilt },

  // ── Act 7 · What that infrastructure costs ─────────────────────
  { id: "FiftyBillion", start: 524.39, end: 544.97, Component: A7.FiftyBillion },
  { id: "HundredFields", start: 544.97, end: 559.15, Component: A7.HundredFields },
  { id: "GridDrain", start: 559.15, end: 567.47, Component: A7.GridDrain },
  { id: "RealTimeCompute", start: 567.47, end: 585.59, Component: A7.RealTimeCompute },
  { id: "DollarsPerHour", start: 585.59, end: 602.47, Component: A7.DollarsPerHour },
  { id: "EfficiencyGap", start: 602.47, end: 617.86, Component: A7.EfficiencyGap },

  // ── Act 8 · Synthetic neurons that read real ones ──────────────
  { id: "HallucinatedAnatomy", start: 617.86, end: 635.02, Component: A8.HallucinatedAnatomy },
  { id: "StitchAndFail", start: 635.02, end: 653.56, Component: A8.StitchAndFail },
  { id: "NoGroundTruth", start: 653.56, end: 667.38, Component: A8.NoGroundTruth },
  { id: "MoGen", start: 667.38, end: 686.54, Component: A8.MoGen },
  { id: "FourPointFour", start: 686.54, end: 703.1, Component: A8.FourPointFour },
  { id: "TeachingTheEye", start: 703.1, end: 720.89, Component: A8.TeachingTheEye },

  // ── Act 9 · Behaviour soldered into the wiring ─────────────────
  { id: "TwoMaps", start: 720.89, end: 739.73, Component: A9.TwoMaps },
  { id: "NotCellCounts", start: 739.73, end: 754.65, Component: A9.NotCellCounts },
  { id: "ExclusiveTypes", start: 754.65, end: 766.01, Component: A9.ExclusiveTypes },
  { id: "Aotu008", start: 766.01, end: 777.89, Component: A9.Aotu008 },
  { id: "RailwaySwitch", start: 777.89, end: 795.27, Component: A9.RailwaySwitch },
  { id: "SameInput", start: 795.27, end: 822.2, Component: A9.SameInput },

  // ── Act 10 · The Dynome, and the close ─────────────────────────
  { id: "StaticStreetMap", start: 822.2, end: 838.22, Component: A10.StaticStreetMap },
  { id: "ChemicalWash", start: 838.22, end: 854.6, Component: A10.ChemicalWash },
  { id: "TimingProblem", start: 854.6, end: 866.6, Component: A10.TimingProblem },
  { id: "PhilosophicalZombie", start: 866.6, end: 887.02, Component: A10.PhilosophicalZombie },
  { id: "RealRevolution", start: 887.02, end: 901.46, Component: A10.RealRevolution },
  { id: "TheQuestion", start: 901.46, end: AUDIO_DURATION, Component: A10.TheQuestion },

  // ── End card ───────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
