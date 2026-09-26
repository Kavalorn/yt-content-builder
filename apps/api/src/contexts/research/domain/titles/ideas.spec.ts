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

1. "Запустив Qwen на ноутбуці без відеокарти"
2) **Qwen проти Llama: хто швидший на CPU** (41 символ)
3. «Я витратив 40 годин на локальний TTS»
- Скільки VRAM насправді треба для 70B [38]`;
    expect(parseTitles(raw)).toEqual([
      "Запустив Qwen на ноутбуці без відеокарти",
      "Qwen проти Llama: хто швидший на CPU",
      "Я витратив 40 годин на локальний TTS",
      "Скільки VRAM насправді треба для 70B",
    ]);
  });

  it("повтори, задовгі й уже запропоновані — геть; не більше десяти", () => {
    const long = "а".repeat(TitleIdeaRules.TITLE_MAX + 1);
    const raw = [
      "1. Робоча назва відео",
      "2. Нова назва",
      "3. нова назва!",
      `4. ${long}`,
      ...Array.from({ length: 12 }, (_, i) => `${i + 5}. Варіант ${i}`),
    ].join("\n");
    const titles = parseTitles(raw, ["Робоча назва відео"]);
    expect(titles[0]).toBe("Нова назва");
    expect(titles).not.toContain(long);
    expect(titles).toHaveLength(TitleIdeaRules.IDEAS);
  });

  it("у коді-блоці — так само", () => {
    expect(parseTitles("```\n1. Перша\n2. Друга\n```")).toEqual(["Перша", "Друга"]);
  });
});

describe("кут до кожної назви", () => {
  it("рядок під назвою — у будь-якому вигляді, яким його пише модель", () => {
    const raw = `1. Запустив Qwen на ноутбуці без відеокарти
ANGLE: Особистий тест: Qwen 7B на ноутбуці без GPU — швидкість і що ламається.
2. Qwen проти Llama на CPU
   **ANGLE:** «Порівняння двох моделей на одному ноутбуці.»
3. Я витратив 40 годин на локальний TTS
- Кут: Розбір помилок, яких можна уникнути.
4. Скільки VRAM треба для 70B — ANGLE: Цифри з трьох відеокарт.
5. Назва без кута`;
    expect(TitleIdeaRules.parse(raw)).toEqual([
      { title: "Запустив Qwen на ноутбуці без відеокарти", angle: "Особистий тест: Qwen 7B на ноутбуці без GPU — швидкість і що ламається." },
      { title: "Qwen проти Llama на CPU", angle: "Порівняння двох моделей на одному ноутбуці." },
      { title: "Я витратив 40 годин на локальний TTS", angle: "Розбір помилок, яких можна уникнути." },
      { title: "Скільки VRAM треба для 70B", angle: "Цифри з трьох відеокарт." },
      { title: "Назва без кута", angle: "" },
    ]);
  });

  it("відкинута назва забирає свій кут із собою — він не чіпляється до попередньої", () => {
    const raw = `1. Своя назва\nANGLE: кут своєї\n2. Нова\nANGLE: кут нової`;
    expect(TitleIdeaRules.parse(raw, ["Своя назва"])).toEqual([{ title: "Нова", angle: "кут нової" }]);

    const twice = `1. Перша\nANGLE: перший кут\nANGLE: зайвий другий`;
    expect(TitleIdeaRules.parse(twice)).toEqual([{ title: "Перша", angle: "перший кут" }]);
  });

  it("задовгий кут — обрізаний по реченню", () => {
    const sentence = "Речення про те, що саме покаже відео і чому це важливо глядачеві. ";
    const [idea] = TitleIdeaRules.parse(`1. Назва\nANGLE: ${sentence.repeat(20)}`);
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

  it("з назви: без референсів, та сама обіцянка — гостріший гачок", () => {
    const prompt = TitleIdeaRules.prompt(brief({}));
    expect(prompt).toContain("Working title: Локальний TTS для оповідань");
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
