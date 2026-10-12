import type { WinContest, WinSide } from "../../shared/WinBoard";
import { C } from "../../shared/theme";

/** Whistle carries the channel neon everywhere; Whisper base is the one amber
 * thing in the film, so "which model is this" never needs a label to read. */
export const WHISTLE = C.neon;
export const WHISPER = C.qwen;

export const SIDES: [WinSide, WinSide] = [
  { label: "Whistle", accent: WHISTLE },
  { label: "Whisper base", accent: WHISPER },
];

/** The eight published scores, in the order the narration calls them. The
 * `at` frames are set per scene. */
export const BENCHMARKS: Omit<WinContest, "at">[] = [
  { label: "LibriSpeech clean", sub: "audiobooks", winner: 0 },
  { label: "LibriSpeech other", sub: "harder audiobooks", winner: 0 },
  { label: "SPGISpeech", sub: "earnings calls", winner: 0 },
  { label: "Earnings-22", sub: "earnings calls", winner: 0 },
  { label: "FLEURS avg", sub: "multilingual", winner: 0 },
  { label: "TED-LIUM", sub: "TED talks", winner: 1 },
  { label: "AMI", sub: "recorded meetings", winner: 1 },
  { label: "MLS avg", sub: "multilingual audiobooks", winner: 1 },
];

export const LANGUAGES = ["EN", "DE", "FR", "ES", "IT", "NL", "PL"];
