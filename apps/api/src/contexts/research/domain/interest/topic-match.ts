/**
 * Чи про цю тему назва відео.
 *
 * Тема шукається фразою цілими словами, без урахування регістру: «Bun» не
 * знаходиться в «Bunny», а «Claude Code» — у «Claude-Code» знаходиться. Останнє
 * слово може стояти в множині: «AI agent» — це й «AI agents».
 *
 * Сенсу тут не шукають, як і в `TitleWords`: у межах ніші ту саму річ
 * називають тими самими словами.
 */

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class TopicMatch {
  /** `null` — у фразі немає жодного слова. */
  static pattern(phrase: string): RegExp | null {
    const words = phrase.trim().split(/\s+/).filter(Boolean).map(escape);
    if (words.length === 0) return null;
    const plural = /\p{L}$/u.test(words.at(-1)!) ? "(?:s|es)?" : "";
    return new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[\\s\\-_]+")}${plural}(?![\\p{L}\\p{N}])`, "iu");
  }

  static test(title: string, phrase: string): boolean {
    return TopicMatch.pattern(phrase)?.test(title) ?? false;
  }
}
