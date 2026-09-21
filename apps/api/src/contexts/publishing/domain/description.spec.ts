import { describe, expect, it } from "vitest";
import { chapterLines, cleanChapters, hashtagLine, sourceLines, timecode, toHashtag } from "./description";

/**
 * Опис під плеєром — те місце, де помилка не падає, а мовчки з'їдає блок.
 *
 * YouTube нічого не повідомляє: перший таймкод не нульовий — розділів немає
 * взагалі; розділів менше трьох — немає взагалі; хештегів більше п'ятнадцяти —
 * ігноруються всі. Дізнатись про це можна лише на каналі, з готового відео,
 * тому кожне з цих правил перевіряється тут.
 */

describe("таймкод", () => {
  it("до години — без годин, бо саме такий формат читає YouTube", () => {
    expect(timecode(0)).toBe("0:00");
    expect(timecode(65)).toBe("1:05");
    expect(timecode(754)).toBe("12:34");
  });

  it("після години хвилини доповнюються нулем", () => {
    expect(timecode(3723)).toBe("1:02:03");
  });

  it("від'ємного часу не буває", () => {
    expect(timecode(-10)).toBe("0:00");
  });
});

describe("розділи", () => {
  const many = (count: number, step = 60) =>
    Array.from({ length: count }, (_, i) => ({ at: 30 + i * step, title: `Розділ ${i + 1}` }));

  it("перший розділ завжди нульовий — інакше YouTube не покаже жодного", () => {
    const out = cleanChapters([
      { at: 42, title: "Вступ" },
      { at: 300, title: "Суть" },
      { at: 600, title: "Висновок" },
    ]);

    expect(out[0]).toEqual({ at: 0, title: "Вступ" });
  });

  it("менше трьох розділів — краще без блоку зовсім", () => {
    expect(cleanChapters([{ at: 0, title: "Вступ" }, { at: 300, title: "Суть" }])).toEqual([]);
  });

  it("розділи ближче десяти секунд зливаються в один", () => {
    const out = cleanChapters([
      { at: 0, title: "Вступ" },
      { at: 5, title: "Ще вступ" },
      { at: 300, title: "Суть" },
      { at: 600, title: "Висновок" },
    ]);

    expect(out.map((c) => c.title)).toEqual(["Вступ", "Суть", "Висновок"]);
  });

  it("хвіст за межами озвучки відкидається", () => {
    const out = cleanChapters(
      [
        { at: 0, title: "Вступ" },
        { at: 300, title: "Суть" },
        { at: 600, title: "Висновок" },
        { at: 1200, title: "Те, чого у відео немає" },
      ],
      700,
    );

    expect(out.map((c) => c.title)).not.toContain("Те, чого у відео немає");
    expect(out).toHaveLength(3);
  });

  it("зайве проріджується зсередини: початок і кінцівка лишаються", () => {
    const out = cleanChapters(many(30));

    expect(out).toHaveLength(20);
    expect(out[0]!.at).toBe(0);
    expect(out[out.length - 1]!.title).toBe("Розділ 30");
  });

  it("таймкод у назві, що прийшла від моделі, не дублюється в рядку", () => {
    const out = cleanChapters([
      { at: 0, title: "0:00 — Вступ" },
      { at: 300, title: "5:00 Суть" },
      { at: 600, title: "Висновок" },
    ]);

    expect(chapterLines(out)).toEqual(["0:00 Вступ", "5:00 Суть", "10:00 Висновок"]);
  });
});

describe("хештеги", () => {
  it("пробіли зникають, слова зростаються", () => {
    // «llm» стає «Llm», а не «LLM»: акронім, написаний малими, нічим не
    // відрізняється від звичайного слова. Для пошуку на YouTube регістр
    // хештега значення не має, тож вгадувати тут нічого й не треба.
    expect(toHashtag("local llm")).toBe("#LocalLlm");
    expect(toHashtag("штучний інтелект")).toBe("#ШтучнийІнтелект");
  });

  it("написане капсом лишається капсом", () => {
    expect(toHashtag("GPU")).toBe("#GPU");
  });

  it("повтори й порожнє не потрапляють у рядок", () => {
    expect(hashtagLine(["ai", "AI", "", "gpu"])).toBe("#Ai #Gpu");
  });

  it("більше восьми не береться — від п'ятнадцяти YouTube ігнорує всі", () => {
    const tags = Array.from({ length: 20 }, (_, i) => `tag${i}`);
    expect(hashtagLine(tags).split(" ")).toHaveLength(8);
  });
});

describe("джерела", () => {
  it("нумерація наскрізна, а не та, що прийшла зі сценарію", () => {
    expect(
      sourceLines([
        { n: 7, title: "Стаття", url: "https://example.com/a" },
        { n: 2, title: "", url: "https://example.com/b" },
      ]),
    ).toEqual(["1. Стаття https://example.com/a", "2. https://example.com/b"]);
  });
});
