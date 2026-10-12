import { describe, expect, it } from "vitest";
import { TitleIdeaRules, type ReadRef, type TitleBrief } from "./ideas";

/** Лише назви — там, де кут не про що. */
const parseTitles = (raw: string, skip?: string[]) => TitleIdeaRules.parse(raw, skip).map((i) => i.title);

describe("рядки референсів", () => {
  it("посилання з приміткою, маркери списку й дужки — як їх вставляють люди", () => {
    expect(
      TitleIdeaRules.refLines([
        "- https://blog.example/tts — цифри по VRAM",
        "2) <https://github.com/org/repo>",
        "  ",
        "стаття про новий Qwen, яку я читав учора",
      ]),
    ).toEqual([
      { url: "https://blog.example/tts", note: "цифри по VRAM" },
      { url: "https://github.com/org/repo", note: "" },
      { url: null, note: "стаття про новий Qwen, яку я читав учора" },
    ]);
  });

  it("повтори — один раз; не рядки — геть; більше восьми не читаємо", () => {
    const many = Array.from({ length: 12 }, (_, i) => `https://site.example/${i}`);
    expect(TitleIdeaRules.refLines(["https://a.example", "https://a.example — ще раз", 42, null])).toEqual([
      { url: "https://a.example", note: "" },
    ]);
    expect(TitleIdeaRules.refLines(many)).toHaveLength(8);
  });
});

const ref = (over: Partial<ReadRef>): ReadRef => ({
  url: "https://blog.example/x",
  note: "",
  headline: null,
  text: null,
  video: null,
  failed: null,
  ...over,
});

describe("чи дав референс щось", () => {
  it("текст, заголовок або примітка без посилання — так; сама адреса — ні", () => {
    expect(TitleIdeaRules.refUseful(ref({ text: "стаття" }))).toBe(true);
    expect(TitleIdeaRules.refUseful(ref({ headline: "Назва відео" }))).toBe(true);
    expect(TitleIdeaRules.refUseful(ref({ url: null, note: "про новий Qwen" }))).toBe(true);
    expect(TitleIdeaRules.refUseful(ref({ failed: "403", note: "цифри" }))).toBe(false);
  });
});

describe("відповідь моделі — у назви", () => {
  it("лише рядки списку: без вступу, нумерації, лапок, жирного й приміток про довжину", () => {
    const raw = `Ось десять варіантів:

1. "I ran Qwen on a laptop with no GPU"
2) **Qwen vs Llama: which is faster on a CPU** (41 символ)
3. «I spent 40 hours on local TTS»
- How much VRAM 70B really needs [38]`;
    expect(parseTitles(raw)).toEqual([
      "I ran Qwen on a laptop with no GPU",
      "Qwen vs Llama: which is faster on a CPU",
      "I spent 40 hours on local TTS",
      "How much VRAM 70B really needs",
    ]);
  });

  it("повтори, задовгі й уже запропоновані — геть; не більше десяти", () => {
    const long = "a".repeat(TitleIdeaRules.TITLE_MAX + 1);
    const raw = [
      "1. Working title of the video",
      "2. A new title",
      "3. a new title!",
      `4. ${long}`,
      ...Array.from({ length: 12 }, (_, i) => `${i + 5}. Option ${i}`),
    ].join("\n");
    const titles = parseTitles(raw, ["Working title of the video"]);
    expect(titles[0]).toBe("A new title");
    expect(titles).not.toContain(long);
    expect(titles).toHaveLength(TitleIdeaRules.IDEAS);
  });

  it("назва не англійською — геть разом зі своїм кутом; латинка з діакритикою — англійська", () => {
    const raw = "1. Запустив Qwen на ноутбуці\nANGLE: кут української\n2. Kokoro vs XTTS: café-grade TTS\nANGLE: кут англійської";
    expect(TitleIdeaRules.parse(raw)).toEqual([{ title: "Kokoro vs XTTS: café-grade TTS", angle: "кут англійської" }]);
    expect(TitleIdeaRules.english("Qwen 3.5 — 2× faster")).toBe(true);
    expect(TitleIdeaRules.english("Qwen проти Llama")).toBe(false);
  });

  it("у коді-блоці — так само", () => {
    expect(parseTitles("```\n1. First\n2. Second\n```")).toEqual(["First", "Second"]);
  });
});

describe("кут до кожної назви", () => {
  it("рядок під назвою — у будь-якому вигляді, яким його пише модель", () => {
    const raw = `1. I ran Qwen on a laptop with no GPU
ANGLE: Особистий тест: Qwen 7B на ноутбуці без GPU — швидкість і що ламається.
2. Qwen vs Llama on a CPU
   **ANGLE:** «Порівняння двох моделей на одному ноутбуці.»
3. I spent 40 hours on local TTS
- Кут: Розбір помилок, яких можна уникнути.
4. How much VRAM 70B needs — ANGLE: Цифри з трьох відеокарт.
5. A title without an angle`;
    expect(TitleIdeaRules.parse(raw)).toEqual([
      { title: "I ran Qwen on a laptop with no GPU", angle: "Особистий тест: Qwen 7B на ноутбуці без GPU — швидкість і що ламається." },
      { title: "Qwen vs Llama on a CPU", angle: "Порівняння двох моделей на одному ноутбуці." },
      { title: "I spent 40 hours on local TTS", angle: "Розбір помилок, яких можна уникнути." },
      { title: "How much VRAM 70B needs", angle: "Цифри з трьох відеокарт." },
      { title: "A title without an angle", angle: "" },
    ]);
  });

  it("відкинута назва забирає свій кут із собою — він не чіпляється до попередньої", () => {
    const raw = `1. My own title\nANGLE: кут своєї\n2. New one\nANGLE: кут нової`;
    expect(TitleIdeaRules.parse(raw, ["My own title"])).toEqual([{ title: "New one", angle: "кут нової" }]);

    const twice = `1. First\nANGLE: перший кут\nANGLE: зайвий другий`;
    expect(TitleIdeaRules.parse(twice)).toEqual([{ title: "First", angle: "перший кут" }]);
  });

  it("задовгий кут — обрізаний по реченню", () => {
    const sentence = "Речення про те, що саме покаже відео і чому це важливо глядачеві. ";
    const [idea] = TitleIdeaRules.parse(`1. A title\nANGLE: ${sentence.repeat(20)}`);
    expect(idea!.angle.length).toBeLessThanOrEqual(TitleIdeaRules.ANGLE_MAX);
    expect(idea!.angle.endsWith("глядачеві.")).toBe(true);
  });
});

const brief = (over: Partial<TitleBrief>): TitleBrief => ({
  basis: "title",
  title: "Локальний TTS для оповідань",
  description: "",
  refs: [],
  script: "",
  channel: null,
  hits: [],
  avoid: [],
  ...over,
});

describe("промпт назв", () => {
  it("з референсів: текст, примітка автора, відео з тим, як зайшло, і непрочитане — словами", () => {
    const prompt = TitleIdeaRules.prompt(
      brief({
        basis: "refs",
        refs: [
          ref({ url: "https://blog.example/tts", note: "цифри по VRAM", headline: "TTS benchmark", text: "XTTS takes 6 GB" }),
          ref({
            url: "https://www.youtube.com/watch?v=abcdefghijk",
            headline: "I tried every TTS",
            video: { channel: "Rival", outlier: 4.2 },
          }),
          ref({ url: "https://paywall.example/x", failed: "paywall.example не віддає статтю ботам (403)" }),
        ],
      }),
    );
    expect(prompt).toContain("<references>");
    expect(prompt).toContain("The author's note: цифри по VRAM");
    expect(prompt).toContain("XTTS takes 6 GB");
    expect(prompt).toContain("A YouTube video by Rival — 4.2× its channel's usual views");
    expect(prompt).toContain("Its title: I tried every TTS");
    expect(prompt).toMatch(/Could not be read \(paywall\.example.*403\)/);
    expect(prompt).toContain("do not reuse it word for word");
    expect(prompt).not.toContain("<narration>");
  });

  it("з назви: без референсів, та сама обіцянка — гостріший гачок; назви — англійською, хоч робоча й українська", () => {
    const prompt = TitleIdeaRules.prompt(brief({}));
    expect(prompt).toContain("Working title: Локальний TTS для оповідань");
    expect(prompt).toContain("- Language: English, always");
    expect(prompt).toContain("more clickable");
    expect(prompt).not.toContain("<references>");
  });

  it("з тексту озвучки — сам текст, а не джерела", () => {
    const prompt = TitleIdeaRules.prompt(brief({ basis: "script", script: "Сьогодні порівнюємо п'ять моделей озвучки." }));
    expect(prompt).toContain("<narration>\nСьогодні порівнюємо п'ять моделей озвучки.\n</narration>");
  });

  it("канал, що вистрілило в ніші, і вже запропоноване", () => {
    const prompt = TitleIdeaRules.prompt(
      brief({
        channel: { title: "DevLogic", niche: "локальні ШІ-моделі", own: ["Запустив Qwen локально"] },
        hits: [{ title: "I ran Llama on a Raspberry Pi", channel: "Rival", outlier: 12.4 }],
        avoid: ["Стара пропозиція"],
      }),
    );
    expect(prompt).toContain("Its topic, in the owner's words: локальні ШІ-моделі");
    expect(prompt).toContain("- Запустив Qwen локально");
    expect(prompt).toContain("- I ran Llama on a Raspberry Pi — 12× usual views (Rival)");
    expect(prompt).toMatch(/Already proposed[^\n]*\n- Стара пропозиція/);
    expect(prompt).toContain(`exactly ${TitleIdeaRules.IDEAS} numbered items`);
  });

  it("кут: з референсів — лише те, що в них є; мова — брифу, без брифу — українська", () => {
    const refs = TitleIdeaRules.prompt(brief({ basis: "refs", refs: [ref({ text: "XTTS takes 6 GB" })] }));
    expect(refs).toContain('starting with "ANGLE:"');
    expect(refs).toContain("only what the references really contain");
    expect(refs).toContain("in Ukrainian");
    expect(refs).toContain("ANGLE: <its angle>");

    const own = TitleIdeaRules.prompt(brief({ description: "Moderation of long texts: what breaks" }));
    expect(own).toContain("in the language of the author's brief");
    expect(own).toContain("no invented facts");
    expect(own).toContain("keep it and sharpen it toward this title");
  });

  it("з готового тексту кут не просимо — писати вже нічого", () => {
    const prompt = TitleIdeaRules.prompt(brief({ basis: "script", script: "Текст." }));
    expect(prompt).not.toContain("ANGLE");
    expect(prompt).toContain(`exactly ${TitleIdeaRules.IDEAS} lines`);
  });
});
