import { describe, expect, it } from "vitest";
import { Description } from "./description";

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
    expect(Description.timecode(0)).toBe("0:00");
    expect(Description.timecode(65)).toBe("1:05");
    expect(Description.timecode(754)).toBe("12:34");
  });

  it("після години хвилини доповнюються нулем", () => {
    expect(Description.timecode(3723)).toBe("1:02:03");
  });

  it("від'ємного часу не буває", () => {
    expect(Description.timecode(-10)).toBe("0:00");
  });
});

describe("розділи", () => {
  const many = (count: number, step = 60) =>
    Array.from({ length: count }, (_, i) => ({ at: 30 + i * step, title: `Розділ ${i + 1}` }));

  it("перший розділ завжди нульовий — інакше YouTube не покаже жодного", () => {
    const out = Description.cleanChapters([
      { at: 42, title: "Вступ" },
      { at: 300, title: "Суть" },
      { at: 600, title: "Висновок" },
    ]);

    expect(out[0]).toEqual({ at: 0, title: "Вступ" });
  });

  it("менше трьох розділів — краще без блоку зовсім", () => {
    expect(Description.cleanChapters([{ at: 0, title: "Вступ" }, { at: 300, title: "Суть" }])).toEqual([]);
  });

  it("розділи ближче десяти секунд зливаються в один", () => {
    const out = Description.cleanChapters([
      { at: 0, title: "Вступ" },
      { at: 5, title: "Ще вступ" },
      { at: 300, title: "Суть" },
      { at: 600, title: "Висновок" },
    ]);

    expect(out.map((c) => c.title)).toEqual(["Вступ", "Суть", "Висновок"]);
  });

  it("хвіст за межами озвучки відкидається", () => {
    const out = Description.cleanChapters(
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
    const out = Description.cleanChapters(many(30));

    expect(out).toHaveLength(20);
    expect(out[0]!.at).toBe(0);
    expect(out[out.length - 1]!.title).toBe("Розділ 30");
  });

  it("таймкод у назві, що прийшла від моделі, не дублюється в рядку", () => {
    const out = Description.cleanChapters([
      { at: 0, title: "0:00 — Вступ" },
      { at: 300, title: "5:00 Суть" },
      { at: 600, title: "Висновок" },
    ]);

    expect(Description.chapterLines(out)).toEqual(["0:00 Вступ", "5:00 Суть", "10:00 Висновок"]);
  });
});

describe("хештеги", () => {
  it("пробіли зникають, слова зростаються", () => {
    // «llm» стає «Llm», а не «LLM»: акронім, написаний малими, нічим не
    // відрізняється від звичайного слова. Для пошуку на YouTube регістр
    // хештега значення не має, тож вгадувати тут нічого й не треба.
    expect(Description.toHashtag("local llm")).toBe("#LocalLlm");
    expect(Description.toHashtag("штучний інтелект")).toBe("#ШтучнийІнтелект");
  });

  it("написане капсом лишається капсом", () => {
    expect(Description.toHashtag("GPU")).toBe("#GPU");
  });

  it("повтори й порожнє не потрапляють у рядок", () => {
    expect(Description.hashtagLine(["ai", "AI", "", "gpu"])).toBe("#Ai #Gpu");
  });

  it("більше восьми не береться — від п'ятнадцяти YouTube ігнорує всі", () => {
    const tags = Array.from({ length: 20 }, (_, i) => `tag${i}`);
    expect(Description.hashtagLine(tags).split(" ")).toHaveLength(8);
  });
});

describe("джерела", () => {
  it("нумерація наскрізна, а не та, що прийшла зі сценарію", () => {
    expect(
      Description.sourceLines([
        { n: 7, title: "Стаття", url: "https://example.com/a" },
        { n: 2, title: "", url: "https://example.com/b" },
      ]),
    ).toEqual(["1. Стаття https://example.com/a", "2. https://example.com/b"]);
  });
});

/*
 * Ділова пошта — своя в кожного каналу.
 *
 * Помилка тут не ламає нічого видимого: відео виходить, опис гарний, а листи
 * йдуть не тій людині. Тому три речі перевіряються окремо: пошта стає в опис,
 * чужа підміняється, а не лишається поруч, і в каналу без пошти її немає зовсім.
 */
describe("ділова пошта", () => {
  const a = "a@example.com";
  const b = "b@example.com";

  it("стає одразу за обіцянкою", () => {
    const text = Description.compose({ hook: "Про що відео", contact: a });
    expect(text).toBe(`Про що відео\n\nBusiness Inquiries:\n📧 ${a}`);
  });

  it("без пошти каналу блоку немає зовсім — порожнього заголовка теж", () => {
    const text = Description.compose({ hook: "Про що відео", contact: null });
    expect(text).toBe("Про що відео");
  });

  it("дописується в опис без неї — перед таймкодами, щоб не розірвати розділи", () => {
    const text = Description.withContact("Обіцянка\n\n⏱️ Timestamps\n0:00 Початок", a);
    expect(text).toBe(`Обіцянка\n\nBusiness Inquiries:\n📧 ${a}\n\n⏱️ Timestamps\n0:00 Початок`);
  });

  it("чужа пошта в блоці підміняється, а не лишається другим блоком", () => {
    const text = Description.withContact(`Обіцянка\n\nBusiness Inquiries:\n📧 ${a}\n\nХвіст`, b);
    expect(text).toBe(`Обіцянка\n\nBusiness Inquiries:\n📧 ${b}\n\nХвіст`);
    expect(text).not.toContain(a);
  });

  it("та сама пошта — текст не змінюється зовсім", () => {
    const text = `Обіцянка\n\nBusiness Inquiries:\n📧 ${a}`;
    expect(Description.withContact(text, a.toUpperCase())).toBe(text);
  });

  it("пошта словами автора — не блок, і її не чіпаємо", () => {
    const text = `Пишіть на ${a}, якщо є питання`;
    expect(Description.withContact(text, a)).toBe(text);
  });

  it("перехід на канал без пошти прибирає блок попереднього", () => {
    const text = Description.swapContact(`Обіцянка\n\nBusiness Inquiries:\n📧 ${a}\n\nХвіст`, null);
    expect(text).toBe("Обіцянка\n\nХвіст");
  });

  it("перехід на канал із поштою ставить його пошту", () => {
    const text = Description.swapContact(`Обіцянка\n\nBusiness Inquiries:\n📧 ${a}`, b);
    expect(text).toBe(`Обіцянка\n\nBusiness Inquiries:\n📧 ${b}`);
  });

  it("опис, що прийшов із Windows, теж упізнається", () => {
    const text = Description.withContact(`Обіцянка\r\n\r\nBusiness Inquiries:\r\n📧 ${a}`, b);
    expect(text).toContain(b);
    expect(text).not.toContain(a);
  });
});

describe("перший рядок", () => {
  it("верхній рядок опису — обіцянка", () => {
    expect(Description.hookOf("  Обіцянка під плеєром\n\nBusiness Inquiries:\n📧 a@b.c")).toBe("Обіцянка під плеєром");
  });

  it("опис, що починається з нашого блоку, обіцянки не має", () => {
    expect(Description.hookOf("Business Inquiries:\n📧 a@b.c")).toBe("");
    expect(Description.hookOf("⏱️ Timestamps\n0:00 Intro")).toBe("");
    expect(Description.hookOf("🔗Sources\n1. x")).toBe("");
    expect(Description.hookOf("#Qwen #Llm")).toBe("");
    expect(Description.hookOf("")).toBe("");
  });
});
