import { describe, expect, it } from "vitest";
import { ShortSentences } from "./short-sentences";

/**
 * Короткі речення в згенерованому тексті — ні. Речення ріжуться так само, як у
 * чанкера озвучки: що там одне речення, те й тут одне.
 */
describe("короткі речення", () => {
  it("слово — з літерою чи цифрою: тире не слово, «ninety-six» одне, «A P I» — три", () => {
    expect(ShortSentences.words("It worked — barely.")).toBe(3);
    expect(ShortSentences.words("Nineteen ninety-six.")).toBe(2);
    expect(ShortSentences.words("The A P I broke.")).toBe(5);
  });

  it("межа — як у чанкера: лапка чи дужка після крапки, три крапки, скорочення — ні", () => {
    expect(ShortSentences.sentences('He said "stop." Then nothing... Dr. Smith left at five p.m. on Friday.')).toEqual([
      'He said "stop."',
      "Then nothing...",
      "Dr. Smith left at five p.m. on Friday.",
    ]);
  });

  it("рядок без крапки — окреме речення: абзац його закінчує", () => {
    expect(ShortSentences.sentences("A heading line\nAnd then a paragraph that goes on.")).toEqual([
      "A heading line",
      "And then a paragraph that goes on.",
    ]);
  });

  it("«No.» — ціле речення, хоч сервіс озвучки й ховає його як скорочення", () => {
    expect(ShortSentences.sentences("No. That is not how any of this works.")).toEqual(["No.", "That is not how any of this works."]);
  });

  it("лише коротші за шість слів, з номером блоку від одиниці", () => {
    const blocks = ["This sentence has exactly six words. It failed.", "Why? Because nobody checked the memory budget first."];
    expect(ShortSentences.find(blocks)).toEqual([
      { block: 1, text: "It failed.", words: 2 },
      { block: 2, text: "Why?", words: 1 },
    ]);
    expect(ShortSentences.find(["Every sentence here has at least six words in it."])).toEqual([]);
  });

  it("пара `{як пишеться|як читається}` — слова її вимови, і крапка в ній речення не ділить", () => {
    expect(ShortSentences.words("The {API|A P I} broke.")).toBe(5);
    expect(ShortSentences.words("It shipped in {1983|nineteen eighty-three}.")).toBe(5);
    expect(ShortSentences.sentences("Made in the {U.S.|U S} in {1983|nineteen eighty-three}. Then it spread.")).toEqual([
      "Made in the {U.S.|U S} in {1983|nineteen eighty-three}.",
      "Then it spread.",
    ]);
  });
});
