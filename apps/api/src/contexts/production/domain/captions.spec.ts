import { describe, expect, it } from "vitest";
import { Captions } from "./captions";
import type { Cue } from "./parse/toon";

/** `.toon` так, як його пише озвучка: кожне слово начитки з часом, по 0.4 с. */
function heard(text: string, from = 0): Cue[] {
  return text.split(/\s+/).map((w, i) => ({ start: from + i * 0.4, end: from + i * 0.4 + 0.3, text: w }));
}

/**
 * Субтитри — ліва половина пар `{як пишеться|як читається}` у часі правої.
 * Начитку тут тримаємо такою, якою її бачить `.toon`: права половина пар і
 * словник вимови сервісу озвучки.
 */
describe("субтитри зі сценарію", () => {
  it("текст пари — як пишеться, час — слів, якими її прочитано", () => {
    const cues = Captions.build(
      "It shipped in {1983|nineteen eighty-three}, at {95%|ninety-five percent} uptime.",
      heard("It shipped in nineteen eighty-three, at ninety-five percent uptime."),
    );
    expect(cues).toHaveLength(1);
    expect(cues[0]!.text).toBe("It shipped in 1983, at 95% uptime.");
    expect(cues[0]!.start).toBe(0);
  });

  it("розділовий знак, що прилип до дужки, лишається при слові", () => {
    const cues = Captions.build(
      "We moved to {Apache 2.0|Apache two point zero}. Then {GPU|G P U}s got cheap.",
      heard("We moved to Apache two point zero. Then G P Us got cheap."),
    );
    expect(cues.map((c) => c.text)).toEqual(["We moved to Apache 2.0.", "Then GPUs got cheap."]);
    // Друге речення починається там, де голос сказав «Then», — восьмим словом начитки.
    expect(cues[1]!.start).toBeCloseTo(2.8);
  });

  it("словник вимови озвучки («JSON» → «jason») час не зсуває", () => {
    const cues = Captions.build(
      "The config is plain JSON on disk. Nothing else changed today.",
      heard("The config is plain jason on disk. Nothing else changed today."),
    );
    expect(cues[0]!.text).toBe("The config is plain JSON on disk.");
    expect(cues[1]!.start).toBeCloseTo(2.8);
  });

  it("довге речення ріжеться на субтитри по два рядки до 42 знаків, охочіше після коми", () => {
    const sentence =
      "When the pager goes off at three in the morning, the engineer who has watched the automation " +
      "handle every incident for a year has to find the failure alone, under pressure, with nobody to ask.";
    const cues = Captions.build(sentence, heard(sentence));
    expect(cues.length).toBeGreaterThan(1);
    for (const c of cues) {
      expect(c.text.split("\n").length).toBeLessThanOrEqual(2);
      for (const line of c.text.split("\n")) expect(line.length).toBeLessThanOrEqual(Captions.LINE_MAX);
    }
    expect(cues[0]!.text.replace("\n", " ")).toMatch(/,$/);
    expect(cues.map((c) => c.text.replace("\n", " ")).join(" ")).toBe(sentence);
  });

  it("субтитри не налазять один на одного й не коротші, ніж їх встигнуть прочитати", () => {
    const text = "Yes, it works. It really does work. And it keeps working tomorrow.";
    const cues = Captions.build(text, heard(text));
    for (let i = 1; i < cues.length; i++) expect(cues[i]!.start).toBeGreaterThan(cues[i - 1]!.end);
    expect(cues[0]!.end - cues[0]!.start).toBeGreaterThanOrEqual(0.9);
  });

  it("межа блоку `<--->` у текст не потрапляє й закінчує субтитр", () => {
    const cues = Captions.build("First block ends here\n<--->\nSecond block starts", heard("First block ends here Second block starts"));
    expect(cues.map((c) => c.text)).toEqual(["First block ends here", "Second block starts"]);
  });

  it("озвучено інший текст — відмова, а не субтитри не в такт", () => {
    expect(() => Captions.build("Completely different words in this one.", heard("Nothing here matches the script at all."))).toThrow(
      /розійшовся/,
    );
  });

  it("сценарій без пар, де числа й абревіатури лише для голосу, — старий", () => {
    expect(Captions.legacy("The A P I and the G P U ran in nineteen ninety-six.")).toBe(true);
    expect(Captions.legacy("The {API|A P I} and the {GPU|G P U} ran in {1996|nineteen ninety-six}.")).toBe(false);
    // Без чисел і абревіатур парам нема звідки взятись.
    expect(Captions.legacy("Two people walked into one room and talked.")).toBe(false);
  });

  it("SRT: години, хвилини, секунди й мілісекунди через кому", () => {
    expect(Captions.srt([{ start: 3661.5, end: 3663.04, text: "a\nb" }])).toBe("1\n01:01:01,500 --> 01:01:03,040\na\nb\n");
  });
});
