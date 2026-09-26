export type TrackUse = { total: number; active: number };

/** Скільки задач посилаються на кожну підкладку — за шляхом у нижньому регістрі. */
export abstract class TrackUsage {
  abstract usage(): Map<string, TrackUse>;
  /** Перейменована підкладка — задачі йдуть слідом. */
  abstract retarget(oldPath: string, newPath: string): void;
}
