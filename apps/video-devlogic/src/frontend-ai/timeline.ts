import type React from "react";
import * as A1 from "./scenes/Act1ColdOpen";
import * as A2 from "./scenes/Act2Steelman";
import * as A3 from "./scenes/Act3LastThirty";
import * as A4 from "./scenes/Act4Accessibility";
import * as A5 from "./scenes/Act5Churn";
import * as A6 from "./scenes/Act6Security";
import * as A7 from "./scenes/Act7Slop";
import * as A8 from "./scenes/Act8Market";
import * as A9 from "./scenes/Act9Metr";

export const FPS = 30;
/** Full length of base_assets/yt-video-2/yt-video-2.wav */
export const AUDIO_DURATION = 1110.88;

export const sec = (s: number) => Math.round(s * FPS);

/** Scene components receive their absolute start time so every inner beat can
 * be keyed straight off the voice-over timestamps. */
export type SceneProps = { start: number };
export type SceneComponent = React.FC<SceneProps>;

/** Seconds measured from the scene's own start → frames.
 * Scene bodies use this: `at(4.6)` means 4.6s after this scene begins, which
 * is how the voice-over offsets were read off the .toon file. */
export const off = (t: number) => Math.round(t * FPS);

/** Absolute VO timestamp → frame, relative to a scene start. Kept for cases
 * where quoting the absolute timecode is clearer than the offset. */
export const rel = (start: number) => (t: number) =>
  Math.round((t - start) * FPS);

export type SceneDef = {
  id: string;
  start: number;
  end: number;
  Component: SceneComponent;
};

/**
 * Scene boundaries follow the sentence timings in
 * `base_assets/yt-video-2/yt-video-2.toon`. Every boundary sits on a sentence
 * start, so cuts land in the gaps between phrases rather than over them.
 *
 * Act 1 (0–114s) is the retention gate — see CLAUDE.md rule 4.
 */
export const SCENES: SceneDef[] = [
  // ── Act 1 · Cold open ─────────────────────────────────────────
  { id: "Vision", start: 0, end: 16.22, Component: A1.Vision },
  { id: "Breach", start: 16.22, end: 31.78, Component: A1.Breach },
  { id: "TheBug", start: 31.78, end: 42.14, Component: A1.TheBug },
  { id: "NotOneGuy", start: 42.14, end: 50.3, Component: A1.NotOneGuy },
  { id: "TheMillion", start: 50.3, end: 72.64, Component: A1.TheMillion },
  { id: "WebAIMQuote", start: 72.64, end: 88.96, Component: A1.WebAIMQuote },
  { id: "Thesis", start: 88.96, end: 114.01, Component: A1.Thesis },

  // ── Act 2 · The steelman ──────────────────────────────────────
  { id: "Steelman", start: 114.01, end: 123.03, Component: A2.Steelman },
  { id: "Adoption", start: 123.03, end: 138.31, Component: A2.Adoption },
  { id: "Productivity", start: 138.31, end: 156.2, Component: A2.Productivity },
  { id: "Juniors", start: 156.2, end: 168.7, Component: A2.Juniors },
  { id: "WhatAiTook", start: 168.7, end: 182.4, Component: A2.WhatAiTook },
  { id: "Concede", start: 182.4, end: 189.6, Component: A2.Concede },
  { id: "WhatItDoesnt", start: 189.6, end: 216.5, Component: A2.WhatItDoesnt },

  // ── Act 3 · The last 30% ──────────────────────────────────────
  { id: "Osmani", start: 216.5, end: 227.3, Component: A3.Osmani },
  { id: "Seventy", start: 227.3, end: 250.8, Component: A3.Seventy },
  { id: "EightyUpdate", start: 250.8, end: 265.5, Component: A3.EightyUpdate },
  { id: "Caveat", start: 265.5, end: 285.9, Component: A3.Caveat },
  { id: "DoraGap", start: 285.9, end: 308.3, Component: A3.DoraGap },
  { id: "BackVsFront", start: 308.3, end: 337.9, Component: A3.BackVsFront },
  { id: "DemoIsProduct", start: 337.9, end: 347.1, Component: A3.DemoIsProduct },
  { id: "Subscribe", start: 347.1, end: 361.4, Component: A3.Subscribe },

  // ── Act 4 · Accessibility and the law ─────────────────────────
  { id: "FailureTypes", start: 361.4, end: 378.7, Component: A4.FailureTypes },
  { id: "NoLabel", start: 378.7, end: 386.9, Component: A4.NoLabel },
  { id: "Complexity", start: 386.9, end: 410.0, Component: A4.Complexity },
  { id: "Lawsuits", start: 410.0, end: 434.5, Component: A4.Lawsuits },
  { id: "FashionNova", start: 434.5, end: 443.3, Component: A4.FashionNova },
  { id: "EAA", start: 443.3, end: 466.6, Component: A4.EAA },
  { id: "Paradox", start: 466.6, end: 485.3, Component: A4.Paradox },

  // ── Act 5 · Churn and the review bottleneck ───────────────────
  { id: "WhoFixes", start: 485.3, end: 495.5, Component: A5.WhoFixes },
  { id: "FarosNumbers", start: 495.5, end: 516.9, Component: A5.FarosNumbers },
  { id: "BugsIncidents", start: 516.9, end: 529.7, Component: A5.BugsIncidents },
  { id: "PlausibleQuote", start: 529.7, end: 544.9, Component: A5.PlausibleQuote },
  { id: "GitClear", start: 544.9, end: 576.0, Component: A5.GitClear },
  { id: "VerificationTax", start: 576.0, end: 598.2, Component: A5.VerificationTax },

  // ── Act 6 · Security ──────────────────────────────────────────
  { id: "Veracode", start: 598.2, end: 615.2, Component: A6.Veracode },
  { id: "XssOurs", start: 615.2, end: 630.5, Component: A6.XssOurs },
  { id: "FlatLine", start: 630.5, end: 660.1, Component: A6.FlatLine },
  { id: "BoringList", start: 660.1, end: 686.6, Component: A6.BoringList },
  { id: "ThreeAm", start: 686.6, end: 706.1, Component: A6.ThreeAm },
  { id: "Illusion", start: 706.1, end: 722.0, Component: A6.Illusion },

  // ── Act 7 · AI slop and performance ───────────────────────────
  { id: "SameLanding", start: 722.0, end: 752.1, Component: A7.SameLanding },
  { id: "SameBlue", start: 752.1, end: 760.0, Component: A7.SameBlue },
  { id: "UWPaper", start: 760.0, end: 777.2, Component: A7.UWPaper },
  { id: "JapanExample", start: 777.2, end: 805.3, Component: A7.JapanExample },
  { id: "Compounds", start: 805.3, end: 815.0, Component: A7.Compounds },
  { id: "Performance", start: 815.0, end: 834.1, Component: A7.Performance },
  {
    id: "ProductiveFriction",
    start: 834.1,
    end: 849.0,
    Component: A7.ProductiveFriction,
  },

  // ── Act 8 · The market ────────────────────────────────────────
  { id: "Postings", start: 849.0, end: 875.6, Component: A8.Postings },
  { id: "SkillGap", start: 875.6, end: 889.1, Component: A8.SkillGap },
  { id: "Stratification", start: 889.1, end: 911.7, Component: A8.Stratification },
  { id: "AiAgents", start: 911.7, end: 929.0, Component: A8.AiAgents },
  { id: "TypeScriptPay", start: 929.0, end: 946.2, Component: A8.TypeScriptPay },
  { id: "Split", start: 946.2, end: 954.2, Component: A8.Split },
  { id: "BLS", start: 954.2, end: 970.3, Component: A8.BLS },

  // ── Act 9 · METR and the close ────────────────────────────────
  { id: "MetrSetup", start: 970.3, end: 993.1, Component: A9.MetrSetup },
  { id: "MetrResult", start: 993.1, end: 1009.7, Component: A9.MetrResult },
  { id: "MetrFollowup", start: 1009.7, end: 1032.5, Component: A9.MetrFollowup },
  { id: "Spread", start: 1032.5, end: 1055.3, Component: A9.Spread },
  { id: "WhereILand", start: 1055.3, end: 1068.3, Component: A9.WhereILand },
  { id: "WhatsLeft", start: 1068.3, end: 1088.6, Component: A9.WhatsLeft },
  { id: "Close", start: 1088.6, end: AUDIO_DURATION, Component: A9.Close },
];
