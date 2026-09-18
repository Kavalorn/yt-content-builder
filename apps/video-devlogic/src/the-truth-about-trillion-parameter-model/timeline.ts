import type React from "react";
import * as A1 from "./scenes/Act1Illusion";
import * as A2 from "./scenes/Act2DenseWall";
import * as A3 from "./scenes/Act3Routing";
import * as A4 from "./scenes/Act4FineGrained";
import * as A5 from "./scenes/Act5Collapse";
import * as A6 from "./scenes/Act6LossFree";
import * as A7 from "./scenes/Act7Interconnect";
import * as A8 from "./scenes/Act8HomeParadox";
import * as A9 from "./scenes/Act9Compression";
import * as A10 from "./scenes/Act10Close";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of the recorded narration. */
export const AUDIO_DURATION = 926.72;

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
 * Every boundary below is the start of a spoken sentence, so cuts land in the
 * gaps between phrases rather than over them. The act boundaries are the chunk
 * boundaries of the recording itself and are fixed.
 *
 * The last scene of each act runs to the *next* act's first word, which is
 * where the chapter cards live: the narration ends each act on a question, and
 * the card answers it with the name of what comes next.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The illusion ──────────────────────────────────────
  { id: "Illusion", start: 0, end: 8.16, Component: A1.Illusion },
  { id: "Monolith", start: 8.16, end: 19.48, Component: A1.Monolith },
  { id: "GridFails", start: 19.48, end: 26.0, Component: A1.GridFails },
  { id: "Asleep", start: 26.0, end: 36.5, Component: A1.Asleep },
  { id: "Necessity", start: 36.5, end: 47.2, Component: A1.Necessity },
  { id: "Swarm", start: 47.2, end: 61.62, Component: A1.Swarm },
  { id: "HiveMind", start: 61.62, end: 74.82, Component: A1.HiveMind },
  { id: "ActTwoCard", start: 74.82, end: 81.78, Component: A1.ActTwoCard },

  // ── Act 2 · The dense wall ────────────────────────────────────
  { id: "EveryToken", start: 81.78, end: 94.9, Component: A2.EveryToken },
  { id: "LinearCost", start: 94.9, end: 106.26, Component: A2.LinearCost },
  { id: "VillageDoctor", start: 106.26, end: 129.16, Component: A2.VillageDoctor },
  { id: "BandwidthBound", start: 129.16, end: 150.14, Component: A2.BandwidthBound },
  { id: "TheWall", start: 150.14, end: 167.52, Component: A2.TheWall },
  { id: "ActThreeCard", start: 167.52, end: 173.17, Component: A2.ActThreeCard },

  // ── Act 3 · Conditional computation ───────────────────────────
  { id: "Conditional", start: 173.17, end: 186.33, Component: A3.Conditional },
  { id: "Triage", start: 186.33, end: 197.75, Component: A3.Triage },
  { id: "TopK", start: 197.75, end: 214.17, Component: A3.TopK },
  { id: "Mixtral", start: 214.17, end: 230.99, Component: A3.Mixtral },
  { id: "Subscribe", start: 230.99, end: 245.21, Component: A3.Subscribe },
  { id: "Duplication", start: 245.21, end: 255.69, Component: A3.Duplication },
  { id: "ActFourCard", start: 255.69, end: 261.58, Component: A3.ActFourCard },

  // ── Act 4 · Fine-grained experts ──────────────────────────────
  { id: "FineGrained", start: 261.58, end: 274.16, Component: A4.FineGrained },
  { id: "Combinatorics", start: 274.16, end: 291.76, Component: A4.Combinatorics },
  { id: "TwoFiftySix", start: 291.76, end: 308.98, Component: A4.TwoFiftySix },
  { id: "Bespoke", start: 308.98, end: 320.44, Component: A4.Bespoke },
  { id: "SharedExpert", start: 320.44, end: 338.2, Component: A4.SharedExpert },
  { id: "FatalDanger", start: 338.2, end: 350.46, Component: A4.FatalDanger },
  { id: "ActFiveCard", start: 350.46, end: 355.69, Component: A4.ActFiveCard },

  // ── Act 5 · Expert collapse ───────────────────────────────────
  { id: "Collapse", start: 355.69, end: 369.73, Component: A5.Collapse },
  { id: "RichGetRicher", start: 369.73, end: 383.53, Component: A5.RichGetRicher },
  { id: "NinetyPercent", start: 383.53, end: 400.25, Component: A5.NinetyPercent },
  { id: "AuxLoss", start: 400.25, end: 412.03, Component: A5.AuxLoss },
  { id: "QuotaRouting", start: 412.03, end: 430.71, Component: A5.QuotaRouting },
  { id: "Stuck", start: 430.71, end: 443.85, Component: A5.Stuck },
  { id: "ActSixCard", start: 443.85, end: 450.93, Component: A5.ActSixCard },

  // ── Act 6 · Loss-free balancing ───────────────────────────────
  { id: "LossFree", start: 450.93, end: 464.44, Component: A6.LossFree },
  { id: "BiasDown", start: 464.44, end: 476.74, Component: A6.BiasDown },
  { id: "BiasUp", start: 476.74, end: 490.64, Component: A6.BiasUp },
  { id: "SelectionOnly", start: 490.64, end: 509.66, Component: A6.SelectionOnly },
  { id: "ZLoss", start: 509.66, end: 528.62, Component: A6.ZLoss },
  { id: "Balanced", start: 528.62, end: 541.0, Component: A6.Balanced },
  { id: "ActSevenCard", start: 541.0, end: 547.2, Component: A6.ActSevenCard },

  // ── Act 7 · The interconnect ──────────────────────────────────
  { id: "ExpertParallel", start: 547.2, end: 560.81, Component: A7.ExpertParallel },
  { id: "TwoExchanges", start: 560.81, end: 578.17, Component: A7.TwoExchanges },
  { id: "Irregular", start: 578.17, end: 596.99, Component: A7.Irregular },
  { id: "EightyFour", start: 596.99, end: 615.01, Component: A7.EightyFour },
  { id: "Fabric", start: 615.01, end: 632.87, Component: A7.Fabric },
  { id: "ActEightCard", start: 632.87, end: 638.58, Component: A7.ActEightCard },

  // ── Act 8 · The paradox at home ───────────────────────────────
  { id: "Paradox", start: 638.58, end: 652.6, Component: A8.Paradox },
  { id: "ComputeIsEasy", start: 652.6, end: 666.06, Component: A8.ComputeIsEasy },
  { id: "NoCache", start: 666.06, end: 680.3, Component: A8.NoCache },
  { id: "Terabyte", start: 680.3, end: 699.06, Component: A8.Terabyte },
  { id: "Ceiling", start: 699.06, end: 713.06, Component: A8.Ceiling },
  { id: "Unified", start: 713.06, end: 732.66, Component: A8.Unified },
  { id: "ActNineCard", start: 732.66, end: 739.25, Component: A8.ActNineCard },

  // ── Act 9 · Compression ───────────────────────────────────────
  { id: "SubOneBit", start: 739.25, end: 753.17, Component: A9.SubOneBit },
  { id: "Ternary", start: 753.17, end: 767.31, Component: A9.Ternary },
  { id: "SwitchShrunk", start: 767.31, end: 781.05, Component: A9.SwitchShrunk },
  { id: "FitsWorkstation", start: 781.05, end: 786.81, Component: A9.FitsWorkstation },
  { id: "Upcycling", start: 786.81, end: 808.09, Component: A9.Upcycling },
  { id: "CutCost", start: 808.09, end: 829.19, Component: A9.CutCost },
  { id: "ActTenCard", start: 829.19, end: 835.84, Component: A9.ActTenCard },

  // ── Act 10 · What it means ────────────────────────────────────
  { id: "AwayFromBrute", start: 835.84, end: 851.52, Component: A10.AwayFromBrute },
  { id: "Precision", start: 851.52, end: 866.72, Component: A10.Precision },
  { id: "MicroTeam", start: 866.72, end: 879.94, Component: A10.MicroTeam },
  { id: "BrainRegions", start: 879.94, end: 894.38, Component: A10.BrainRegions },
  { id: "EraOver", start: 894.38, end: 914.7, Component: A10.EraOver },
  { id: "YourCall", start: 914.7, end: AUDIO_DURATION, Component: A10.YourCall },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
