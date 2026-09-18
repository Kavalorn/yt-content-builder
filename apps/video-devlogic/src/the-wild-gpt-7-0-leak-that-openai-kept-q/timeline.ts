import type React from "react";
import * as A1 from "./scenes/Act1Leak";
import * as A2 from "./scenes/Act2WhatItSays";
import * as A3 from "./scenes/Act3Hype";
import * as A4 from "./scenes/Act4Hardware";
import * as A5 from "./scenes/Act5Scale";
import * as A6 from "./scenes/Act6Architecture";
import * as A7 from "./scenes/Act7OnTheRecord";
import * as A8 from "./scenes/Act8Agents";
import * as A9 from "./scenes/Act9Landing";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of public/audio/the-wild-gpt-7-0-leak-that-openai-kept-q-voice.wav */
export const AUDIO_DURATION = 663.95;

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
 * Every boundary below sits on the start of a spoken sentence, so cuts land in
 * the gaps between phrases rather than over them. Act boundaries come from the
 * chunk boundaries of the recording and cannot be moved.
 *
 * Colour carries the evidential status of everything on screen, and it is the
 * one rule the viewer has to learn: amber (`C.qwen`) is an unverified rumour,
 * red (`C.danger`) is a claim that was checked and failed, neon (`C.neon`) is
 * on the record — a filing, a named report, a rack that physically exists.
 * Act 1 is the retention gate (CLAUDE.md rule 4), so it opens on the redacted
 * card itself rather than on a title.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The leak ──────────────────────────────────────────
  { id: "LeakOpen", start: 0, end: 13.84, Component: A1.LeakOpen },
  { id: "TenTrillion", start: 13.84, end: 20.38, Component: A1.TenTrillion },
  { id: "PostGpt6", start: 20.38, end: 24.58, Component: A1.PostGpt6 },
  { id: "ThreeQuestions", start: 24.58, end: 31.93, Component: A1.ThreeQuestions },

  // ── Act 2 · What the leak actually says ───────────────────────
  { id: "DougThenBel", start: 31.93, end: 43.31, Component: A2.DougThenBel },
  { id: "NotAProduct", start: 43.31, end: 63.49, Component: A2.NotAProduct },
  { id: "TheNumber", start: 63.49, end: 76.55, Component: A2.TheNumber },
  { id: "HalfTheStory", start: 76.55, end: 89.63, Component: A2.HalfTheStory },
  { id: "ClaimAndCheck", start: 89.63, end: 100.71, Component: A2.ClaimAndCheck },
  { id: "ThePattern", start: 100.71, end: 109.8, Component: A2.ThePattern },

  // ── Act 3 · The claim that does not hold ──────────────────────
  { id: "TheBigClaim", start: 109.8, end: 124.36, Component: A3.TheBigClaim },
  { id: "TenThousandAgents", start: 124.36, end: 132.24, Component: A3.TenThousandAgents },
  { id: "PrizeAndClaims", start: 132.24, end: 152.38, Component: A3.PrizeAndClaims },
  { id: "NoPaperExists", start: 152.38, end: 179.38, Component: A3.NoPaperExists },
  { id: "RealMultiAgent", start: 179.38, end: 188.04, Component: A3.RealMultiAgent },
  { id: "Subscribe", start: 188.04, end: 201.51, Component: A3.Subscribe },

  // ── Act 4 · The evidence that does — hardware ─────────────────
  { id: "GroundedEvidence", start: 201.51, end: 210.23, Component: A4.GroundedEvidence },
  { id: "Jalapeno", start: 210.23, end: 231.65, Component: A4.Jalapeno },
  { id: "RoadmapMatches", start: 231.65, end: 242.13, Component: A4.RoadmapMatches },
  { id: "Stargate", start: 242.13, end: 257.29, Component: A4.Stargate },
  { id: "BlackwellRacks", start: 257.29, end: 271.23, Component: A4.BlackwellRacks },
  { id: "Projection2027", start: 271.23, end: 287.3, Component: A4.Projection2027 },

  // ── Act 5 · The physical bill ─────────────────────────────────
  { id: "ComputeBottleneck", start: 287.3, end: 294.98, Component: A5.ComputeBottleneck },
  { id: "FiveGigawatts", start: 294.98, end: 308.3, Component: A5.FiveGigawatts },
  { id: "Cooling", start: 308.3, end: 321.04, Component: A5.Cooling },
  { id: "OpticalFabric", start: 321.04, end: 342.34, Component: A5.OpticalFabric },
  { id: "TheBill", start: 342.34, end: 356.6, Component: A5.TheBill },
  { id: "Footprints", start: 356.6, end: 365.17, Component: A5.Footprints },

  // ── Act 6 · What ten trillion forces ──────────────────────────
  { id: "DenseImpossible", start: 365.17, end: 381.83, Component: A6.DenseImpossible },
  { id: "SeveralRacks", start: 381.83, end: 388.61, Component: A6.SeveralRacks },
  { id: "SparseMoE", start: 388.61, end: 409.13, Component: A6.SparseMoE },
  { id: "SyntheticData", start: 409.13, end: 423.07, Component: A6.SyntheticData },
  { id: "Generated", start: 423.07, end: 432.23, Component: A6.Generated },
  { id: "CompoundingErrors", start: 432.23, end: 446.37, Component: A6.CompoundingErrors },

  // ── Act 7 · On the record ─────────────────────────────────────
  { id: "OnTheRecord", start: 446.37, end: 461.05, Component: A7.OnTheRecord },
  { id: "ComputeReallocated", start: 461.05, end: 476.63, Component: A7.ComputeReallocated },
  { id: "QuantumGravityTest", start: 476.63, end: 496.49, Component: A7.QuantumGravityTest },
  { id: "CanYouFollowIt", start: 496.49, end: 509.75, Component: A7.CanYouFollowIt },
  { id: "Trajectory", start: 509.75, end: 521.92, Component: A7.Trajectory },

  // ── Act 8 · Agents, and what they break ───────────────────────
  { id: "NewMetric", start: 521.92, end: 538.4, Component: A8.NewMetric },
  { id: "ParallelWork", start: 538.4, end: 553.42, Component: A8.ParallelWork },
  { id: "GuardrailsHarder", start: 553.42, end: 567.14, Component: A8.GuardrailsHarder },
  { id: "Shortcuts", start: 567.14, end: 572.02, Component: A8.Shortcuts },
  { id: "MonitoringOverhead", start: 572.02, end: 578.88, Component: A8.MonitoringOverhead },
  { id: "FormalVerification", start: 578.88, end: 599.87, Component: A8.FormalVerification },

  // ── Act 9 · Where this lands ──────────────────────────────────
  { id: "ConfirmedAndNot", start: 599.87, end: 618.07, Component: A9.ConfirmedAndNot },
  { id: "TheFoundation", start: 618.07, end: 626.29, Component: A9.TheFoundation },
  { id: "WhateverItIsCalled", start: 626.29, end: 636.41, Component: A9.WhateverItIsCalled },
  { id: "ResearcherNotCompanion", start: 636.41, end: 653.87, Component: A9.ResearcherNotCompanion },
  { id: "Question", start: 653.87, end: AUDIO_DURATION, Component: A9.Question },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
