import { C } from "../../shared/theme";

/** One hue per camp for the whole film, so no chart needs a legend twice. */
export const NCM = C.neon;
/** Diffusion LMs (DUO, MDLM, AURORA-LM, FMLM+, ELF). */
export const DIFF = C.qwen;
/** Left-to-right, next-token models: the incumbent, drawn neutral. */
export const L2R = C.gray;

/** The WMT14 sample from the paper's Figure 3, step by step. */
export const DRAFTS = {
  s1: "However, it is a important to the the the and the.",
  s3: "However, it is a concern for small small small medium-sized and-sized-sized and and and...",
  s6: "However, there is a concern that medium medium-sized enterprises will remain remain remain surveillance surveillance surveillance capabilities",
  s8: "However, there is that concern and and medium-sized enterprises will remain vulnerable to hacking and surveillance.",
  s11: "However, there is concern that small and medium-sized enterprises will remain vulnerable to hacking and surveillance.",
};
export const REFERENCE =
  "However, there is concern that small and medium-sized companies remain vulnerable to hacking and surveillance.";
export const SOURCE_DE =
  "Es besteht allerdings die Sorge, dass kleine und mittlere Unternehmen angreifbar gegenüber Hacking und Überwachung bleiben.";

/** Solution of the hard puzzle the paper walks through. */
export const SUDOKU = [
  "921647385",
  "764835291",
  "583912764",
  "452369178",
  "179458623",
  "836721549",
  "217584936",
  "698173452",
  "345296817",
];
/** Correct cells after each of the 12 steps, and codes written per step. */
export const SUDOKU_CORRECT = [16, 15, 16, 21, 19, 25, 28, 44, 55, 62, 64, 81];
export const SUDOKU_CODES = [1, 2, 4, 6, 9, 13, 18, 26, 37, 50, 67, 89];
