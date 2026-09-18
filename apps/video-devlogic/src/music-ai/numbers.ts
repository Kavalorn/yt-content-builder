/**
 * Every figure that reaches the screen in this film.
 *
 * The rule for this video is stricter than usual because the narration was
 * recorded before the picture existed and cannot be changed: a number may
 * appear on screen only if the voice says it out loud in the same breath. The
 * `said` field is the sentence it comes from, so any future edit can be
 * checked against the transcript without opening it. Nothing here was verified
 * against a vendor page — see `FACT-CHECK.md` in this video's resource folder.
 *
 * Mirrors `public/resources/yt-video-music-ai-breakdown/data/key-numbers.json`.
 * The JSON is not imported: the project has no `resolveJsonModule`.
 */
export type Fact = { display: string; said: string };

export const N = {
  udioCoherenceLimit: {
    display: "4 min",
    said: "struggles with long term structural coherence over a four minute track",
  },
  inpaintSegment: {
    display: "0:30",
    said: "if you generate a thirty-second segment",
  },
  inpaintWindow: {
    display: "2 s",
    said: "the vocal is out of key for two seconds",
  },
  eraTag: {
    display: "1994 boom bap",
    said: "terms like analog warmth, ninety-ninety-four boom bap",
  },
  udioDriftPoint: {
    display: "3 min",
    said: "when extending a song beyond three minutes, Udio sometimes forgets the original tempo",
  },
  drumMachine: {
    display: "TR-808",
    said: "rather than synthesized Roland TR-808 samples",
  },
  miniMaxSampleRate: {
    display: "48 kHz",
    said: "MiniMax outputs files at a true 48 kilohertz sample rate with no high-frequency cutoff",
  },
  sunoShelf: {
    display: "16 kHz",
    said: "Suno often implements a hard frequency shelf at 16 kilohertz",
  },
  batchSize: {
    display: "50",
    said: "a developer can generate fifty variations of a background track simultaneously",
  },
  sunoPrice: {
    display: "$10 / mo",
    said: "for approximately ten dollars a month",
  },
  sunoSongs: {
    display: "~500 songs",
    said: "usually yielding around five hundred songs",
  },
  sunoPerSong: {
    display: "2–3¢",
    said: "bringing the cost per generation down to roughly two or three cents",
  },
  udioBurn: {
    display: "50 credits",
    said: "generating one perfect Udio track might cost you fifty credits in trial and error",
  },
  jingle: {
    display: "10 s jingle",
    said: "if you generate a ten-second jingle, you pay almost nothing",
  },
  symphony: {
    display: "5 min symphony",
    said: "if you generate a five-minute symphony, you pay a few cents",
  },
  repairWindow: {
    display: "5 s",
    said: "surgically repair and master those specific five-second segments",
  },
} satisfies Record<string, Fact>;

/** Languages MiniMax is claimed to pronounce natively, in narration order. */
export const LANGUAGES = [
  "Mandarin",
  "Japanese",
  "Korean",
  "Spanish",
  "French",
] as const;
