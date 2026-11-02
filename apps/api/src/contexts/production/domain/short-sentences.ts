import { SpeechPairs } from "@ycb/contracts";

/** Скорочення, крапка після яких речення не закінчує, — як у сервісі озвучки, без «No.»: у начитці це ціле речення. */
const ABBREV = /\b(Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Fig|vs|approx|e\.g|i\.e|etc|a\.m|p\.m|U\.S)\./g;
/**
 * Межа речення — як у `qwen3tts.text.split_sentences`: знак кінця, можливо лапка
 * чи дужка, і пробіл. Лапка тут лишається при реченні: його показують дослівно.
 */
const SENTENCE_END = /(?<=[.!?]["')\]”’»]?)\s+/;
const WORD = /[\p{L}\p{N}]/u;

export type ShortSentence = {
  /** Номер блоку сценарію, з одиниці. */
  block: number;
  text: string;
  words: number;
};

/**
 * Речення начитки коротші за шість слів — рубані «It failed.» чи «Not anymore.»:
 * людина не хоче їх у згенерованому сценарії.
 *
 * Слово — шматок між пробілами з літерою чи цифрою: тире словом не рахується,
 * «ninety-six» — одне слово, а розписане по літерах «A P I» — три, бо так його й читають.
 */
export class ShortSentences {
  static readonly MIN_WORDS = 6;

  static find(blocks: string[]): ShortSentence[] {
    return blocks.flatMap((block, i) =>
      ShortSentences.sentences(block)
        .map((text) => ({ block: i + 1, text, words: ShortSentences.words(text) }))
        .filter((s) => s.words < ShortSentences.MIN_WORDS),
    );
  }

  /** Речення блоку: абзаци — окремо, межа всередині — як у чанкера озвучки. */
  static sentences(block: string): string[] {
    // Пара на час поділу — мітка без пробілів: крапка в `{U.S.|U S}` речення не закінчує.
    const pairs: string[] = [];
    return block
      .replace(SpeechPairs.pattern(), (pair) => `\u0001${pairs.push(pair) - 1}\u0002`)
      .split(/\n+/)
      .flatMap((paragraph) => paragraph.replace(ABBREV, "$1\0").split(SENTENCE_END))
      .map((s) =>
        s
          .replaceAll("\0", ".")
          .replace(/\u0001(\d+)\u0002/g, (_, i: string) => pairs[Number(i)]!)
          .trim(),
      )
      .filter(Boolean);
  }

  /** Пара `{API|A P I}` рахується за тим, що прочитає голос: три слова. */
  static words(sentence: string): number {
    return SpeechPairs.spoken(sentence)
      .split(/\s+/)
      .filter((w) => WORD.test(w)).length;
  }
}
