import type React from "react";
import * as A1 from "./scenes/Act1Hook";
import * as A2 from "./scenes/Act2Price";
import * as A3 from "./scenes/Act3Architecture";
import * as A4 from "./scenes/Act4Benchmarks";
import * as A5 from "./scenes/Act5Verdict";
import * as OutroScene from "./scenes/Outro";

export const FPS = 30;
/** Full length of base_assets/yt-video-60 voice-over. */
export const AUDIO_DURATION = 370.66;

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
 * Every boundary sits on a sentence start of the narration, and the act
 * boundaries are the audio's own chunk boundaries (68.02, 144.77, 219.59,
 * 290.26), so cuts land in the gaps between phrases rather than over them.
 *
 * Act 1 (0–68s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Fifty cents ───────────────────────────────────────
  { id: "FiftyCents", start: 0, end: 11.24, Component: A1.FiftyCents },
  { id: "CheapIsBetter", start: 11.24, end: 24.94, Component: A1.CheapIsBetter },
  { id: "NotStripped", start: 24.94, end: 38.12, Component: A1.NotStripped },
  { id: "AlreadyBusy", start: 38.12, end: 43.22, Component: A1.AlreadyBusy },
  { id: "FinePrint", start: 43.22, end: 50.36, Component: A1.FinePrint },
  { id: "ThreeFolders", start: 50.36, end: 68.02, Component: A1.ThreeFolders },

  // ── Act 2 · The bill ──────────────────────────────────────────
  { id: "RateCards", start: 68.02, end: 87.3, Component: A2.RateCards },
  { id: "LineByLine", start: 87.3, end: 97.22, Component: A2.LineByLine },
  { id: "ReadOrWrite", start: 97.22, end: 108.16, Component: A2.ReadOrWrite },
  { id: "HundredMillion", start: 108.16, end: 119.2, Component: A2.HundredMillion },
  { id: "CachedLine", start: 119.2, end: 138.86, Component: A2.CachedLine },
  { id: "HardQuestion", start: 138.86, end: 144.77, Component: A2.HardQuestion },

  // ── Act 3 · Inside the model ──────────────────────────────────
  { id: "Library", start: 144.77, end: 158.41, Component: A3.Library },
  { id: "ThreeLibraries", start: 158.41, end: 176.97, Component: A3.ThreeLibraries },
  { id: "ReadWriteSplit", start: 176.97, end: 194.97, Component: A3.ReadWriteSplit },
  { id: "KvAndVision", start: 194.97, end: 212.07, Component: A3.KvAndVision },
  { id: "CheapNotBetter", start: 212.07, end: 215.35, Component: A3.CheapNotBetter },
  { id: "LikeSubscribe", start: 215.35, end: 219.59, Component: A3.LikeSubscribe },

  // ── Act 4 · The independent numbers ───────────────────────────
  { id: "WhoClaims", start: 219.59, end: 236.41, Component: A4.WhoClaims },
  { id: "ScoreSheet", start: 236.41, end: 256.41, Component: A4.ScoreSheet },
  { id: "Omniscience", start: 256.41, end: 273.01, Component: A4.Omniscience },
  { id: "WhoChecks", start: 273.01, end: 281.01, Component: A4.WhoChecks },
  { id: "MissingColumn", start: 281.01, end: 290.26, Component: A4.MissingColumn },

  // ── Act 5 · Speed and the verdict ─────────────────────────────
  { id: "SpeedBoard", start: 290.26, end: 313.56, Component: A5.SpeedBoard },
  { id: "WhoUsesIt", start: 313.56, end: 333.08, Component: A5.WhoUsesIt },
  { id: "Verdict", start: 333.08, end: 351.02, Component: A5.Verdict },
  { id: "UseIt", start: 351.02, end: 362.36, Component: A5.UseIt },
  { id: "TierName", start: 362.36, end: AUDIO_DURATION, Component: A5.TierName },

  // ── End card ──────────────────────────────────────────────────
  { id: "Outro", start: AUDIO_DURATION, end: TOTAL_DURATION, Component: OutroScene.Outro },
];
