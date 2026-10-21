import { random } from "remotion";
import type { WordError } from "../../shared/WordErrors";

/** A hundred words of meeting talk — exactly 100, so the counters read as a rate. */
export const PASSAGE =
  "Okay, so let's start with the quarterly numbers. Revenue came in slightly ahead of plan, mostly because the new pricing landed earlier than expected. Support tickets are down, but response times in the Lisbon office are still too slow, and I want a plan for that by Friday. Marta, can you walk us through the hiring update? We still have two open roles on the platform team, and the contractor budget runs out at the end of next month, so we need to decide quickly whether we extend it or move the work in house before the external audit starts.";

/** Fifteen errors: Whisper large-v3's 14.9% on FLEURS, as words. */
export const WHISPER_ERRORS: WordError[] = [
  { index: 6, heard: "quarter Lee" },
  { index: 8, heard: "Avenue" },
  { index: 11 },
  { index: 19, heard: "prizing" },
  { index: 21, heard: "early" },
  { index: 24, heard: "Sport" },
  { index: 29, heard: "responds" },
  { index: 33, heard: "listen" },
  { index: 47, heard: "Fried day." },
  { index: 48, heard: "Martha," },
  { index: 55, heard: "higher" },
  { index: 65, heard: "plat form" },
  { index: 69, heard: "contract her" },
  { index: 84 },
  { index: 98, heard: "Audi" },
];

/** Four errors: Voxtral Small Transcribe 3's 4.0%. */
export const VOXTRAL_ERRORS: WordError[] = [
  { index: 11 },
  { index: 48, heard: "Martha," },
  { index: 69, heard: "contractors" },
  { index: 98, heard: "audits" },
];

/** A long stretch of transcript drawn abstractly — word lengths only. */
export const longText = (words: number, seed: string) =>
  Array.from({ length: words }, (_, i) => "x".repeat(2 + Math.floor(random(`${seed}-${i}`) * 8))).join(" ");

/** Word indices that fail at a given error rate, deterministically. */
export const errorsAt = (words: number, rate: number, seed: string) =>
  Array.from({ length: words }, (_, i) => i).filter((i) => random(`${seed}-err-${i}`) < rate);
