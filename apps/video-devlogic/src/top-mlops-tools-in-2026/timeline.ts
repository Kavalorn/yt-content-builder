import type React from "react";
import * as A1 from "./scenes/Act1TheRumor";
import * as A2 from "./scenes/Act2WhatItIs";
import * as A3 from "./scenes/Act3SixStages";
import * as A4 from "./scenes/Act4LabNotebook";
import * as A5 from "./scenes/Act5ThreePieces";
import * as A6 from "./scenes/Act6Mlflow";
import * as A7 from "./scenes/Act7WeightsAndBiases";
import * as A8 from "./scenes/Act8NeptuneAndAim";
import * as A9 from "./scenes/Act9Dvc";
import * as A10 from "./scenes/Act10DvcVsMlflow";
import * as A11 from "./scenes/Act11ClearMl";
import * as A12 from "./scenes/Act12Clouds";
import * as A13 from "./scenes/Act13Kubeflow";
import * as A14 from "./scenes/Act14RestOfStack";
import * as A15 from "./scenes/Act15HowToChoose";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-18/yt-video-18.wav */
export const AUDIO_DURATION = 1239.84;

/** End card, after the narration stops. The music fade lands on it. */
export const OUTRO_DURATION = 7;
export const TOTAL_DURATION = AUDIO_DURATION + OUTRO_DURATION;

export const sec = (s: number) => Math.round(s * FPS);

/** Scene components receive their absolute start time so every inner beat can
 * be keyed straight off the voice-over timestamps. */
export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/** Seconds measured from the scene's own start to frames. */
export const off = (t: number) => Math.round(t * FPS);

/** Absolute VO timestamp to a frame, relative to a scene start. */
export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * Scene boundaries follow the sentence timings in
 * `base_assets/yt-video-18/yt-video-18.toon`, and act boundaries follow the
 * fifteen blocks in `timeline.csv`. Every boundary sits on a sentence start,
 * so cuts land in the gaps between phrases rather than over them.
 *
 * Inside a scene, timing is written with `rel(start)` and the absolute
 * timestamp printed in the `.toon` — the same number that is in the transcript,
 * so any beat can be checked against the recording by eye. `off()` exists only
 * for the outro, which has no narration to hang off.
 *
 * Act 1 (0-94s) is the retention gate and takes eight scenes where the rest
 * take six — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The rumour ────────────────────────────────────────
  { id: "TheModelNobodyCanRebuild", start: 0, end: 8.18, Component: A1.TheModelNobodyCanRebuild },
  { id: "WhatMovedOn", start: 8.18, end: 17.44, Component: A1.WhatMovedOn },
  { id: "NotAResult", start: 17.44, end: 20.92, Component: A1.NotAResult },
  { id: "SevenThings", start: 20.92, end: 47, Component: A1.SevenThings },
  { id: "MissAnyOne", start: 47, end: 53.32, Component: A1.MissAnyOne },
  { id: "NotDeploymentYet", start: 53.32, end: 63.3, Component: A1.NotDeploymentYet },
  { id: "TheyMixComponents", start: 63.3, end: 77.64, Component: A1.TheyMixComponents },
  { id: "NineTools", start: 77.64, end: 94.348, Component: A1.NineTools },

  // ── Act 2 · What MLOps actually is ────────────────────────────
  { id: "TheDefinition", start: 94.348, end: 113.75, Component: A2.TheDefinition },
  { id: "TheThirdMovingPart", start: 113.75, end: 139.19, Component: A2.TheThirdMovingPart },
  {
    id: "ThreeThingsDevOpsNeverNeeded",
    start: 139.19,
    end: 157.31,
    Component: A2.ThreeThingsDevOpsNeverNeeded,
  },
  { id: "YesNoVersusANumber", start: 157.31, end: 173.99, Component: A2.YesNoVersusANumber },
  { id: "NoRedBuild", start: 173.99, end: 187.73, Component: A2.NoRedBuild },
  { id: "TheGap", start: 187.73, end: 198.058, Component: A2.TheGap },

  // ── Act 3 · Six stages ────────────────────────────────────────
  { id: "SixStagesByName", start: 198.058, end: 209, Component: A3.SixStagesByName },
  { id: "StagesOneToThree", start: 209, end: 226.94, Component: A3.StagesOneToThree },
  { id: "StagesFourToSix", start: 226.94, end: 250.26, Component: A3.StagesFourToSix },
  { id: "WhichStageHurtsMost", start: 250.26, end: 261.56, Component: A3.WhichStageHurtsMost },
  { id: "TeamsStartAtFive", start: 261.56, end: 269.6, Component: A3.TeamsStartAtFive },
  { id: "NothingToRollBackTo", start: 269.6, end: 281.195, Component: A3.NothingToRollBackTo },

  // ── Act 4 · The lab notebook ──────────────────────────────────
  { id: "LoadBearing", start: 281.195, end: 290.4, Component: A4.LoadBearing },
  { id: "DigitalLabNotebook", start: 290.4, end: 298.82, Component: A4.DigitalLabNotebook },
  { id: "ResultOrAnecdote", start: 298.82, end: 319.78, Component: A4.ResultOrAnecdote },
  {
    id: "CollaborationAndGovernance",
    start: 319.78,
    end: 341.08,
    Component: A4.CollaborationAndGovernance,
  },
  { id: "TheFifthBenefit", start: 341.08, end: 353.56, Component: A4.TheFifthBenefit },
  { id: "ArchaeologyProject", start: 353.56, end: 358.413, Component: A4.ArchaeologyProject },

  // ── Act 5 · Three pieces, one decision ────────────────────────
  { id: "SameThreePieces", start: 358.413, end: 367.03, Component: A5.SameThreePieces },
  { id: "TheClientSdk", start: 367.03, end: 384.85, Component: A5.TheClientSdk },
  { id: "TheStorageBackend", start: 384.85, end: 392.87, Component: A5.TheStorageBackend },
  { id: "TheInterfaceAndApi", start: 392.87, end: 407.21, Component: A5.TheInterfaceAndApi },
  { id: "WhereDoesItLive", start: 407.21, end: 427.33, Component: A5.WhereDoesItLive },
  { id: "HalfTheListDisappears", start: 427.33, end: 437.563, Component: A5.HalfTheListDisappears },

  // ── Act 6 · MLflow ────────────────────────────────────────────
  { id: "MlflowOpenSource", start: 437.563, end: 447.14, Component: A6.MlflowOpenSource },
  { id: "FourComponents", start: 447.14, end: 460.88, Component: A6.FourComponents },
  { id: "GenuinelySeparable", start: 460.88, end: 470.02, Component: A6.GenuinelySeparable },
  { id: "FrameworkAgnostic", start: 470.02, end: 479.24, Component: A6.FrameworkAgnostic },
  { id: "AComponentNotABrand", start: 479.24, end: 492.98, Component: A6.AComponentNotABrand },
  { id: "TheTradeoffOutLoud", start: 492.98, end: 516.78, Component: A6.TheTradeoffOutLoud },

  // ── Act 7 · Weights & Biases ──────────────────────────────────
  { id: "OppositeDirection", start: 516.78, end: 525.64, Component: A7.OppositeDirection },
  { id: "TheSameStateForFour", start: 525.64, end: 538.14, Component: A7.TheSameStateForFour },
  { id: "TenMinutesNotASprint", start: 538.14, end: 549.96, Component: A7.TenMinutesNotASprint },
  { id: "Weave", start: 549.96, end: 570.92, Component: A7.Weave },
  { id: "GuardrailsAndFeedback", start: 570.92, end: 579.22, Component: A7.GuardrailsAndFeedback },
  { id: "TwoProductsOneAccount", start: 579.22, end: 593.61, Component: A7.TwoProductsOneAccount },

  // ── Act 8 · Neptune and Aim ───────────────────────────────────
  { id: "TwoEndsOfTheRange", start: 593.61, end: 600.47, Component: A8.TwoEndsOfTheRange },
  { id: "NeptuneMetadata", start: 600.47, end: 610.87, Component: A8.NeptuneMetadata },
  { id: "StructureIsTheProduct", start: 610.87, end: 633.73, Component: A8.StructureIsTheProduct },
  { id: "AimNothingElse", start: 633.73, end: 650.07, Component: A8.AimNothingElse },
  { id: "ALegitimatePlaceToStop", start: 650.07, end: 667.49, Component: A8.ALegitimatePlaceToStop },
  { id: "Subscribe", start: 667.49, end: 677.227, Component: A8.Subscribe },

  // ── Act 9 · DVC ───────────────────────────────────────────────
  { id: "DataVersionControl", start: 677.227, end: 686.69, Component: A9.DataVersionControl },
  { id: "GitFallsOver", start: 686.69, end: 695.37, Component: A9.GitFallsOver },
  { id: "APointerNotThePayload", start: 695.37, end: 708.93, Component: A9.APointerNotThePayload },
  { id: "ThePipelineToo", start: 708.93, end: 728.25, Component: A9.ThePipelineToo },
  { id: "GitCentricTeams", start: 728.25, end: 745.37, Component: A9.GitCentricTeams },
  {
    id: "AskedThemToThinkDifferently",
    start: 745.37,
    end: 753.399,
    Component: A9.AskedThemToThinkDifferently,
  },

  // ── Act 10 · DVC versus MLflow ────────────────────────────────
  { id: "DifferentQuestions", start: 753.399, end: 763.44, Component: A10.DifferentQuestions },
  { id: "InputsAndEvents", start: 763.44, end: 777.2, Component: A10.InputsAndEvents },
  { id: "WhenEachOneSavesYou", start: 777.2, end: 793.88, Component: A10.WhenEachOneSavesYou },
  { id: "TwoQuestions", start: 793.88, end: 806.42, Component: A10.TwoQuestions },
  { id: "CloseTheLoop", start: 806.42, end: 822.32, Component: A10.CloseTheLoop },
  { id: "HalfALoop", start: 822.32, end: 837.509, Component: A10.HalfALoop },

  // ── Act 11 · ClearML ──────────────────────────────────────────
  { id: "ClearMlCombines", start: 837.509, end: 849.07, Component: A11.ClearMlCombines },
  {
    id: "CaptureScheduleAllocate",
    start: 849.07,
    end: 860.99,
    Component: A11.CaptureScheduleAllocate,
  },
  { id: "ElevenPeopleFourGpus", start: 860.99, end: 876.51, Component: A11.ElevenPeopleFourGpus },
  { id: "TheNumberThatCompounds", start: 876.51, end: 891.99, Component: A11.TheNumberThatCompounds },
  { id: "ComposedVersusCombined", start: 891.99, end: 910.85, Component: A11.ComposedVersusCombined },
  { id: "NotAFeatureTable", start: 910.85, end: 916.339, Component: A11.NotAFeatureTable },

  // ── Act 12 · The cloud platforms ──────────────────────────────
  { id: "TheyWillDecideForYou", start: 916.339, end: 923.2, Component: A12.TheyWillDecideForYou },
  { id: "ThreePlatforms", start: 923.2, end: 949.9, Component: A12.ThreePlatforms },
  { id: "TheGoodPitch", start: 949.9, end: 967.22, Component: A12.TheGoodPitch },
  { id: "NoPlumbing", start: 967.22, end: 972.84, Component: A12.NoPlumbing },
  { id: "AHomeAddress", start: 972.84, end: 986.6, Component: A12.AHomeAddress },
  { id: "OnPurpose", start: 986.6, end: 994.645, Component: A12.OnPurpose },

  // ── Act 13 · Kubeflow, and what Docker is not ─────────────────
  { id: "KubernetesFirst", start: 994.645, end: 1006.14, Component: A13.KubernetesFirst },
  {
    id: "IfKubernetesIsAlreadyYours",
    start: 1006.14,
    end: 1020.84,
    Component: A13.IfKubernetesIsAlreadyYours,
  },
  { id: "IfItIsNot", start: 1020.84, end: 1034.52, Component: A13.IfItIsNot },
  { id: "IsDockerAnMlopsTool", start: 1034.52, end: 1047.16, Component: A13.IsDockerAnMlopsTool },
  { id: "HoldingItUp", start: 1047.16, end: 1054.78, Component: A13.HoldingItUp },
  { id: "PortableNotObservable", start: 1054.78, end: 1069.315, Component: A13.PortableNotObservable },

  // ── Act 14 · The rest of the stack ────────────────────────────
  { id: "OnceSomethingIsLive", start: 1069.315, end: 1075.05, Component: A14.OnceSomethingIsLive },
  { id: "FeatureStores", start: 1075.05, end: 1092.55, Component: A14.FeatureStores },
  { id: "ServingAndMonitoring", start: 1092.55, end: 1111.91, Component: A14.ServingAndMonitoring },
  { id: "TheExtraLayer", start: 1111.91, end: 1125.07, Component: A14.TheExtraLayer },
  { id: "EvalsAndTracing", start: 1125.07, end: 1139.03, Component: A14.EvalsAndTracing },
  { id: "NotABugReport", start: 1139.03, end: 1147.458, Component: A14.NotABugReport },

  // ── Act 15 · How to choose ────────────────────────────────────
  { id: "StartWithWhatYouLog", start: 1147.458, end: 1157.58, Component: A15.StartWithWhatYouLog },
  { id: "LogTheseFive", start: 1157.58, end: 1175.7, Component: A15.LogTheseFive },
  { id: "FourHabits", start: 1175.7, end: 1201.24, Component: A15.FourHabits },
  { id: "AdoptInOrder", start: 1201.24, end: 1214.96, Component: A15.AdoptInOrder },
  {
    id: "WorkflowFitOverChecklists",
    start: 1214.96,
    end: 1230.96,
    Component: A15.WorkflowFitOverChecklists,
  },
  {
    id: "TheNotebookIsThePoint",
    start: 1230.96,
    end: AUDIO_DURATION,
    Component: A15.TheNotebookIsThePoint,
  },

  // ── Outro ─────────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
