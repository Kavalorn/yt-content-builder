export type VoiceUse = { total: number; active: number };

/** Скільки задач озвучуються кожним голосом — за іменем у нижньому регістрі. */
export abstract class VoiceUsage {
  abstract usage(): Map<string, VoiceUse>;
  /** Перейменований голос — задачі йдуть слідом. */
  abstract retarget(oldName: string, newName: string): void;
}
