import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Neurons";
import * as A3 from "./scenes/Act3Superposition";
import * as A4 from "./scenes/Act4ExhibitA";
import * as A5 from "./scenes/Act5FeatureViz";
import * as A6 from "./scenes/Act6Whiskers";
import * as A7 from "./scenes/Act7TheV";
import * as A8 from "./scenes/Act8NegativePole";
import * as A9 from "./scenes/Act9DogCircuit";
import * as A10 from "./scenes/Act10DogBasin";
import * as A11 from "./scenes/Act11LastLayer";
import * as A12 from "./scenes/Act12Crush";
import * as A13 from "./scenes/Act13Generalization";
import * as A14 from "./scenes/Act14LanguageModels";
import * as A15 from "./scenes/Act15PlainSight";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-58 voice-over. */
export const AUDIO_DURATION = 1203.48;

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
 * the gaps between phrases. Act boundaries are the audio's chunk boundaries;
 * the last scene of each act runs to the first sentence of the next.
 *
 * Act 1 (0–77s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The cat-and-car neuron ───────────────────────────
  { id: "TheGrid", start: 0, end: 16.08, Component: A1.TheGrid },
  { id: "Unrelated", start: 16.08, end: 22.44, Component: A1.Unrelated },
  { id: "Famous", start: 22.44, end: 37.74, Component: A1.Famous },
  { id: "OpenedAgain", start: 37.74, end: 51.88, Component: A1.OpenedAgain },
  { id: "AV", start: 51.88, end: 60.56, Component: A1.AV },
  { id: "AlreadyClean", start: 60.56, end: 77.31, Component: A1.AlreadyClean },

  // ── Act 2 · What a neuron is ─────────────────────────────────
  { id: "WhatIsANeuron", start: 77.31, end: 88.41, Component: A2.WhatIsANeuron },
  { id: "LayerClimb", start: 88.41, end: 103.81, Component: A2.LayerClimb },
  { id: "CircuitDream", start: 103.81, end: 112.69, Component: A2.CircuitDream },
  { id: "LabMouse", start: 112.69, end: 123.41, Component: A2.LabMouse },
  { id: "CurveFamily", start: 123.41, end: 136.67, Component: A2.CurveFamily },
  { id: "Polysemantic", start: 136.67, end: 159.74, Component: A2.Polysemantic },

  // ── Act 3 · Superposition ────────────────────────────────────
  { id: "OutOfRoom", start: 159.74, end: 171.36, Component: A3.OutOfRoom },
  { id: "Folding", start: 171.36, end: 188.74, Component: A3.Folding },
  { id: "TheKnot", start: 188.74, end: 204.36, Component: A3.TheKnot },
  { id: "TheCopy", start: 204.36, end: 221.74, Component: A3.TheCopy },
  { id: "BelievedIt", start: 221.74, end: 230.01, Component: A3.BelievedIt },

  // ── Act 4 · Exhibit A ────────────────────────────────────────
  { id: "ExhibitA", start: 230.01, end: 238.53, Component: A4.ExhibitA },
  { id: "ThreePapers", start: 238.53, end: 260.25, Component: A4.ThreePapers },
  { id: "SoClose", start: 260.25, end: 274.29, Component: A4.SoClose },
  { id: "ThePicture", start: 274.29, end: 294.07, Component: A4.ThePicture },
  { id: "HowMade", start: 294.07, end: 300.28, Component: A4.HowMade },

  // ── Act 5 · Feature visualization ────────────────────────────
  { id: "FeatureViz", start: 300.28, end: 311.8, Component: A5.FeatureViz },
  { id: "Recipe", start: 311.8, end: 325.74, Component: A5.Recipe },
  { id: "WhatItOptimizes", start: 325.74, end: 339.54, Component: A5.WhatItOptimizes },
  { id: "MurkyToCrisp", start: 339.54, end: 360.96, Component: A5.MurkyToCrisp },
  { id: "BetterMicroscope", start: 360.96, end: 370.31, Component: A5.BetterMicroscope },

  // ── Act 6 · The whiskers ─────────────────────────────────────
  { id: "Votes", start: 370.31, end: 391.19, Component: A6.Votes },
  { id: "ClimbRoute", start: 391.19, end: 412.01, Component: A6.ClimbRoute },
  { id: "Witch", start: 412.01, end: 431.39, Component: A6.Witch },
  { id: "Inputs", start: 431.39, end: 439.23, Component: A6.Inputs },
  { id: "FaintCat", start: 439.23, end: 451.13, Component: A6.FaintCat },

  // ── Act 7 · Seeing the V ─────────────────────────────────────
  { id: "LanguageModels", start: 451.13, end: 469.35, Component: A7.LanguageModels },
  { id: "Reopen", start: 469.35, end: 491.23, Component: A7.Reopen },
  { id: "Testing", start: 491.23, end: 512.45, Component: A7.Testing },
  { id: "Predictions", start: 512.45, end: 530.67, Component: A7.Predictions },

  // ── Act 8 · The negative pole ────────────────────────────────
  { id: "NegativePole", start: 530.67, end: 550.21, Component: A8.NegativePole },
  { id: "Giveaway", start: 550.21, end: 555.61, Component: A8.Giveaway },
  { id: "NounsVerb", start: 555.61, end: 577.75, Component: A8.NounsVerb },
  { id: "SaeSplit", start: 577.75, end: 591.69, Component: A8.SaeSplit },
  { id: "Tokyo", start: 591.69, end: 613.05, Component: A8.Tokyo },

  // ── Act 9 · The dog circuit ──────────────────────────────────
  { id: "Subscribe", start: 613.05, end: 620.65, Component: A9.Subscribe },
  { id: "SecondExhibit", start: 620.65, end: 644.49, Component: A9.SecondExhibit },
  { id: "SecretStorage", start: 644.49, end: 671.73, Component: A9.SecretStorage },
  { id: "Pose", start: 671.73, end: 690.2, Component: A9.Pose },

  // ── Act 10 · The dog basin ───────────────────────────────────
  { id: "DogBasin", start: 690.2, end: 717.94, Component: A10.DogBasin },
  { id: "RewardHacking", start: 717.94, end: 740.14, Component: A10.RewardHacking },
  { id: "FourReaders", start: 740.14, end: 759.0, Component: A10.FourReaders },
  { id: "Dinov2", start: 759.0, end: 771.03, Component: A10.Dinov2 },

  // ── Act 11 · The last layer ──────────────────────────────────
  { id: "Chaos", start: 771.03, end: 792.83, Component: A11.Chaos },
  { id: "Microscope", start: 792.83, end: 815.17, Component: A11.Microscope },
  { id: "Architecture", start: 815.17, end: 839.63, Component: A11.Architecture },
  { id: "NotALaw", start: 839.63, end: 846.25, Component: A11.NotALaw },

  // ── Act 12 · Forcing the pack ────────────────────────────────
  { id: "Skeptic", start: 846.25, end: 856.03, Component: A12.Skeptic },
  { id: "Crush", start: 856.03, end: 878.73, Component: A12.Crush },
  { id: "Coarser", start: 878.73, end: 898.27, Component: A12.Coarser },
  { id: "ThreeSizes", start: 898.27, end: 922.03, Component: A12.ThreeSizes },

  // ── Act 13 · Recursive generalization ────────────────────────
  { id: "TreeBranch", start: 922.03, end: 939.55, Component: A13.TreeBranch },
  { id: "Conjoined", start: 939.55, end: 952.69, Component: A13.Conjoined },
  { id: "FlowerNeuron", start: 952.69, end: 976.09, Component: A13.FlowerNeuron },
  { id: "LanguageToo", start: 976.09, end: 994.49, Component: A13.LanguageToo },
  { id: "Opposite", start: 994.49, end: 1010.46, Component: A13.Opposite },

  // ── Act 14 · Language models ─────────────────────────────────
  { id: "Grim2023", start: 1010.46, end: 1036.82, Component: A14.Grim2023 },
  { id: "QwenAudit", start: 1036.82, end: 1057.84, Component: A14.QwenAudit },
  { id: "PrNeuron", start: 1057.84, end: 1071.52, Component: A14.PrNeuron },
  { id: "Colorado", start: 1071.52, end: 1085.34, Component: A14.Colorado },
  { id: "CanLose", start: 1085.34, end: 1112.93, Component: A14.CanLose },

  // ── Act 15 · In plain sight ──────────────────────────────────
  { id: "FeltRight", start: 1112.93, end: 1129.82, Component: A15.FeltRight },
  { id: "SelfProtecting", start: 1129.82, end: 1151.28, Component: A15.SelfProtecting },
  { id: "TwoMistakes", start: 1151.28, end: 1163.94, Component: A15.TwoMistakes },
  { id: "Laboratory", start: 1163.94, end: 1181.42, Component: A15.Laboratory },
  { id: "PlainSight", start: 1181.42, end: 1198.36, Component: A15.PlainSight },
  { id: "NotAKnot", start: 1198.36, end: AUDIO_DURATION, Component: A15.NotAKnot },

  // ── End card ─────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
