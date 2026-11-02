import { SCRIPT_BLOCK_SPLIT, SpeechPairs } from "@ycb/contracts";

/** Та сама межа блоку, що в чанкера, — лише з дужками: `split` тоді лишає самі межі в масиві. */
const KEEP_SPLIT = new RegExp(`(${SCRIPT_BLOCK_SPLIT.source})`, SCRIPT_BLOCK_SPLIT.flags);

/**
 * Блоки сценарію — так, як їх ріже чанкер озвучки: межа — рядок `<--->`,
 * порожній блок не рахується.
 *
 * Блок до 3150 символів чанкер озвучує одним чанком, і секції він пакує
 * незалежно одна від одної, тож блок k — це чанк k, а правка блоку міняє
 * лише його чанк.
 */
export class ScriptBlocks {
  static of(text: string): string[] {
    return text
      .split(SCRIPT_BLOCK_SPLIT)
      .map((b) => b.trim())
      .filter(Boolean);
  }

  /**
   * Довжина блоку так, як її міряє чанкер: лише те, що прочитає голос. Пара
   * `{1996|nineteen ninety-six}` важить свою праву половину.
   */
  static chars(block: string): number {
    return SpeechPairs.spoken(block).length;
  }

  /** Пари `{як пишеться|як читається}`, що не склались, — по шматку тексту навколо кожної. */
  static pairFaults(text: string): string[] {
    return SpeechPairs.faults(text);
  }

  /**
   * Сценарій, у якому `index`-й непорожній блок замінено на `block`. Межі й
   * порожні рядки навколо блоку лишаються як були — змінюється лише текст.
   */
  static replace(text: string, index: number, block: string): string {
    const parts = text.split(KEEP_SPLIT);
    let seen = -1;
    for (let i = 0; i < parts.length; i += 2) {
      if (!parts[i]!.trim()) continue;
      seen += 1;
      if (seen !== index) continue;
      const part = parts[i]!;
      const lead = /^\s*/.exec(part)![0];
      const trail = /\s*$/.exec(part)![0];
      parts[i] = `${lead}${block.trim()}${trail}`;
      return parts.join("");
    }
    throw new RangeError(`у сценарії немає блоку №${index + 1}`);
  }
}
