export type Track = {
  name: string;
  path: string;
  bytes: number;
  durationSec: number | null;
  sampleRate: number | null;
  channels: number | null;
  caption: string | null;
  bpm: number | null;
  keyscale: string | null;
  instrumental: boolean | null;
  /**
   * Те саме зерно з тим самим описом дає побітово той самий трек лише при тій
   * самій довжині, тож зерно тут про схожість характеру, а не про відтворення.
   */
  seed: number | null;
  /** Абсолютний шлях треку, з рецепту якого зроблено цей; `null` — самостійний. */
  extendedFrom: string | null;
  /** Чи вистачає довжини під озвучку — заповнюється під конкретну задачу. */
  fits?: boolean;
};

const MAX_NAME_CHARS = 80;
const NAME_RULE_MESSAGE = "ім'я має бути з букв, цифр, пробілів, крапок або дефісів";

/** Ім'я треку стає іменем файлу, тож правило про те, щоб не вийти за теку виходів. */
export class TrackName {
  static readonly RULE = NAME_RULE_MESSAGE;

  static validate(name: string): string | null {
    const trimmed = name.trim().replace(/\.wav$/i, "");
    if (!trimmed || trimmed.length > MAX_NAME_CHARS) return null;
    if (!/^[\p{L}\p{N} _.-]+$/u.test(trimmed)) return null;
    if (trimmed.startsWith(".") || trimmed.includes("..")) return null;
    return trimmed;
  }
}

/**
 * Вибір підкладки під озвучку. Порогом іде сама тривалість: `BackgroundMusic`
 * уміє loop, але шов чутно, тож коротший трек — компроміс, а не рівноцінний варіант.
 */
export class TrackSelection {
  static markFitting(tracks: Track[], neededSec: number): Track[] {
    return tracks.map((t) => ({ ...t, fits: TrackSelection.fits(t, neededSec) }));
  }

  static pickRandomFitting(tracks: Track[], neededSec: number): Track | null {
    const fitting = tracks.filter((t) => TrackSelection.fits(t, neededSec));
    return fitting.length ? fitting[Math.floor(Math.random() * fitting.length)]! : null;
  }

  /** Жоден із відібраних не перекриває начитку — `null`: краще спитати людину. */
  static pickFromPool(tracks: Track[], pool: string[], neededSec: number): Track | null {
    if (pool.length === 0) return null;
    const wanted = new Set(pool.map((p) => p.toLowerCase()));
    return TrackSelection.pickRandomFitting(
      tracks.filter((t) => wanted.has(t.path.toLowerCase())),
      neededSec,
    );
  }

  private static fits(track: Track, neededSec: number): boolean {
    return track.durationSec !== null && track.durationSec >= neededSec;
  }
}
