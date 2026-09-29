import { C } from "../shared/theme";

/** Where this film's logo files live. Passed to `<Logo dir={LOGO_DIR}>`. */
export const LOGO_DIR = "yt-video-music-ai-breakdown";

export type Platform = {
  name: string;
  accent: string;
  deep: string;
  /** File in `public/resources/<LOGO_DIR>/logos`, or null when no
   * licence-clean mark exists — Udio is not in Simple Icons, so its scenes
   * set the name as type instead of drawing a mark. */
  logo: string | null;
  /** The one-word role assigned in act 1 and never contradicted afterwards. */
  role: string;
};

export const SUNO: Platform = {
  name: "SUNO",
  accent: C.suno,
  deep: C.sunoDeep,
  logo: "suno",
  role: "songwriter",
};

export const UDIO: Platform = {
  name: "UDIO",
  accent: C.udio,
  deep: C.udioDeep,
  logo: null,
  role: "workstation",
};

export const MINIMAX: Platform = {
  name: "MINIMAX",
  accent: C.minimax,
  deep: C.minimaxDeep,
  logo: "minimax",
  role: "processor",
};

export const ALL: Platform[] = [SUNO, UDIO, MINIMAX];

/** Column headers for every `ScoreGrid` in the film, in a fixed order so the
 * viewer never has to re-read the header row. */
export const COLUMNS = ALL.map((p) => ({ label: p.name, accent: p.accent }));
