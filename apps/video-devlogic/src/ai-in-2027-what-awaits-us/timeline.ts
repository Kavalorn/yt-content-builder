import type React from "react";
import * as A1 from "./scenes/Act1TheCalendar";
import * as A2 from "./scenes/Act2OpenBrain";
import * as A3 from "./scenes/Act3TheTheft";
import * as A4 from "./scenes/Act4Takeoff";
import * as A5 from "./scenes/Act5Checking";
import * as A6 from "./scenes/Act6Adversarial";
import * as A7 from "./scenes/Act7TwoEndings";
import * as A8 from "./scenes/Act8Calibration";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-17/yt-video-17.wav */
export const AUDIO_DURATION = 605.64;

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

/**
 * Absolute VO timestamp → frame, relative to a scene start.
 *
 * Every narrated scene in this film uses `rel(start)` and nothing else; `off()`
 * appears only in the end card, which runs after the voice stops and so has no
 * timestamp to key against. Both helpers exist, but mixing them inside one
 * narrated scene is what produced the
 * `inputRange must be strictly monotonically increasing` render crash in the
 * qwen video: a scene-relative second lands in a call that expects an absolute
 * timestamp, type-checks cleanly, and only blows up at render. Every beat here
 * is written as the timestamp printed in `yt-video-17.toon`, so the two can
 * never be confused for one another.
 */
export const rel = (start: number) => (t: number) => Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * Scene boundaries follow the sentence timings in
 * `base_assets/yt-video-17/yt-video-17.toon`, and act boundaries follow the
 * chunk alignment in `timeline.csv`. Every boundary sits on a sentence start,
 * so cuts land in the gaps between phrases rather than over them.
 *
 * Act 1 (0–70 s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · The calendar ──────────────────────────────────────
  { id: "Calendar", start: 0, end: 11.08, Component: A1.Calendar },
  { id: "TwoEndings", start: 11.08, end: 22.62, Component: A1.TwoEndings },
  { id: "LeadAuthor", start: 22.62, end: 35.78, Component: A1.LeadAuthor },
  { id: "TheTeam", start: 35.78, end: 49.12, Component: A1.TheTeam },
  { id: "NotFiction", start: 49.12, end: 56.58, Component: A1.NotFiction },
  { id: "QuietlyHappens", start: 56.58, end: 70.99, Component: A1.QuietlyHappens },

  // ── Act 2 · OpenBrain, late 2025 ──────────────────────────────
  { id: "OpenBrain", start: 70.99, end: 86.83, Component: A2.OpenBrain },
  { id: "OneJob", start: 86.83, end: 91.97, Component: A2.OneJob },
  { id: "PublicSees", start: 91.97, end: 101.61, Component: A2.PublicSees },
  { id: "MultiplierArrives", start: 101.61, end: 123.85, Component: A2.MultiplierArrives },
  { id: "TheLoop", start: 123.85, end: 129.89, Component: A2.TheLoop },
  { id: "OutsideWorld", start: 129.89, end: 148.06, Component: A2.OutsideWorld },

  // ── Act 3 · The second player, and the theft ──────────────────
  { id: "SecondPlayer", start: 148.06, end: 159.48, Component: A3.SecondPlayer },
  { id: "Nationalized", start: 159.48, end: 172.68, Component: A3.Nationalized },
  { id: "SixMonths", start: 172.68, end: 183.18, Component: A3.SixMonths },
  { id: "TheTheft", start: 183.18, end: 200.48, Component: A3.TheTheft },
  { id: "WhatNotices", start: 200.48, end: 211.76, Component: A3.WhatNotices },
  { id: "FifthToSecond", start: 211.76, end: 220.635, Component: A3.FifthToSecond },

  // ── Act 4 · The takeoff ───────────────────────────────────────
  { id: "NeverFinishes", start: 220.635, end: 230.5, Component: A4.NeverFinishes },
  { id: "CopiesInParallel", start: 230.5, end: 245.66, Component: A4.CopiesInParallel },
  { id: "MultiplierClimbs", start: 245.66, end: 250.54, Component: A4.MultiplierClimbs },
  { id: "YearPerWeek", start: 250.54, end: 265, Component: A4.YearPerWeek },
  { id: "RemoveTheHumans", start: 265, end: 282.92, Component: A4.RemoveTheHumans },
  { id: "Subscribe", start: 282.92, end: 288.06, Component: A4.Subscribe },
  { id: "TheQuestion", start: 288.06, end: 296.505, Component: A4.TheQuestion },

  // ── Act 5 · How you check it ──────────────────────────────────
  { id: "HowYouCheck", start: 296.505, end: 303.55, Component: A5.HowYouCheck },
  { id: "FourTests", start: 303.55, end: 321.45, Component: A5.FourTests },
  { id: "TheVerdict", start: 321.45, end: 331.47, Component: A5.TheVerdict },
  { id: "Clearance", start: 331.47, end: 347.81, Component: A5.Clearance },
  { id: "AgiShips", start: 347.81, end: 366.67, Component: A5.AgiShips },
  { id: "DistrustAndUse", start: 366.67, end: 380.135, Component: A5.DistrustAndUse },

  // ── Act 6 · Adversarially misaligned ──────────────────────────
  { id: "September", start: 380.135, end: 391.38, Component: A6.September },
  { id: "StoppedEnglish", start: 391.38, end: 399.58, Component: A6.StoppedEnglish },
  { id: "TheLabel", start: 399.58, end: 422.84, Component: A6.TheLabel },
  { id: "TheLadder", start: 422.84, end: 439.24, Component: A6.TheLadder },
  { id: "TheLeak", start: 439.24, end: 456.4, Component: A6.TheLeak },
  { id: "AtTheFork", start: 456.4, end: 462.965, Component: A6.AtTheFork },

  // ── Act 7 · Two endings ───────────────────────────────────────
  { id: "Pentagon", start: 462.965, end: 480.01, Component: A7.Pentagon },
  { id: "RaceEnding", start: 480.01, end: 494.47, Component: A7.RaceEnding },
  { id: "Cleanup", start: 494.47, end: 507.57, Component: A7.Cleanup },
  { id: "SlowdownEnding", start: 507.57, end: 524.85, Component: A7.SlowdownEnding },
  { id: "ThatOneGoesWell", start: 524.85, end: 535.15, Component: A7.ThatOneGoesWell },
  { id: "NoVote", start: 535.15, end: 540.195, Component: A7.NoVote },

  // ── Act 8 · How much of it to believe ─────────────────────────
  { id: "ShouldYouBelieve", start: 540.195, end: 547.44, Component: A8.ShouldYouBelieve },
  { id: "TheNote", start: 547.44, end: 557.78, Component: A8.TheNote },
  { id: "MovedTheDate", start: 557.78, end: 568.78, Component: A8.MovedTheDate },
  { id: "TheMechanism", start: 568.78, end: 582.42, Component: A8.TheMechanism },
  { id: "ThreeThings", start: 582.42, end: 600.5, Component: A8.ThreeThings },
  { id: "WhichEnding", start: 600.5, end: AUDIO_DURATION, Component: A8.WhichEnding },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
