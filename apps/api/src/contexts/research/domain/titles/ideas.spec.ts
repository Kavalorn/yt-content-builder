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
  targetSec: null,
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

  it("чуже відео з субтитрами: та сама тема — інший кут", () => {
    const video = ref({
      url: "https://www.youtube.com/watch?v=abcdefghijk",
      headline: "I tried every TTS",
      text: "[0:00] Five models on one GPU.",
      video: { channel: "Rival", outlier: 4.2, transcript: true },
    });
    const prompt = TitleIdeaRules.prompt(brief({ basis: "refs", refs: [video] }));
    expect(prompt).toContain("Its transcript, then its description:");
    expect(prompt).toContain("Some references are other channels' YouTube videos on this story.");
    expect(prompt).toContain("No title promises what such a video already promises");
    expect(prompt).toContain("never states as fact anything the references do not contain");

    // Непрочитане відео — лише адреса: кут шукати нема від чого.
    const failed = TitleIdeaRules.prompt(brief({ basis: "refs", refs: [{ ...video, text: null, failed: "приватне" }] }));
    expect(failed).not.toContain("Some references are other channels' YouTube videos");
    // Без відео — без правил про нього.
    const pages = TitleIdeaRules.prompt(brief({ basis: "refs", refs: [ref({ url: "https://blog.example/tts", text: "XTTS" })] }));
    expect(pages).not.toContain("other channels' YouTube videos");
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

describe("тривалість і чи вистачить референсів", () => {
  const article = (chars: number, url = "https://blog.example/x") =>
    ref({ url, headline: "Benchmark", text: `${"XTTS needs 6 GB of VRAM. ".repeat(Math.ceil(chars / 25))}`.slice(0, chars) });

  it("з референсів і з довжиною: довжина у відео, кути під неї, оцінка першим рядком", () => {
    const prompt = TitleIdeaRules.prompt(
      brief({ basis: "refs", targetSec: 600, refs: [article(4000), ref({ url: "https://b.example", text: "short" })] }),
    );
    expect(prompt).toContain("Target length: 10 minutes of narration (about 10500 characters)");
    expect(prompt).toContain("- sized for 10 minutes of narration");
    expect(prompt).toContain("a narrower angle the material covers in depth");
    expect(prompt).toContain("to fill 10 minutes of narration (about 10500 characters) without padding");
    expect(prompt).toContain("Together they hold 4005 characters of text.");
    expect(prompt).toContain("FILL is an integer from 1 to 10");
    expect(prompt).toContain("LENGTH is the honest length for this material");
    expect(prompt).toMatch(
      /the FILL and LENGTH lines first, then exactly 10 numbered items[^]*\nFILL: <1-10> — [^\n]+\nLENGTH: <whole minutes>\n1\. <title>\nANGLE: <its angle>/,
    );
  });

  it("оцінку не просимо: без довжини, зі звіту, з назви, з готового тексту", () => {
    const noTarget = TitleIdeaRules.prompt(brief({ basis: "refs", refs: [article(500)] }));
    expect(noTarget).not.toContain("FILL");
    expect(noTarget).not.toContain("Target length");

    const research = TitleIdeaRules.prompt(
      brief({ basis: "research", targetSec: 600, research: { name: "r.md", text: "Kokoro runs on a CPU." } }),
    );
    expect(research).not.toContain("FILL");
    expect(research).toContain("Target length: 10 minutes");

    const title = TitleIdeaRules.prompt(brief({ targetSec: 300 }));
    expect(title).not.toContain("FILL");
    expect(title).toContain("not one fact stretched thin");

    const script = TitleIdeaRules.prompt(brief({ basis: "script", targetSec: 300, script: "Текст." }));
    expect(script).not.toContain("Target length");
    expect(script).not.toContain("sized for");
  });

  it("текст референсів: короткий — цілком, довгі ділять залишок; обрізане — з повною довжиною", () => {
    const refs = [article(2_000, "https://a.example"), article(30_000, "https://b.example"), article(30_000, "https://c.example")];
    const prompt = TitleIdeaRules.prompt(brief({ basis: "refs", refs }));
    // Без довжини — 18 000 на всіх: 2 000 короткому, по 8 000 двом довгим.
    expect(prompt).not.toContain("2000 characters in full");
    expect(prompt.match(/\(30000 characters in full; the first 8000 shown\)/g)).toHaveLength(2);

    // 20 хвилин — бюджет більший: модель має бачити, чи вистачить матеріалу.
    const long = TitleIdeaRules.prompt(brief({ basis: "refs", targetSec: 1200, refs }));
    expect(long.match(/\(30000 characters in full; the first 21500 shown\)/g)).toHaveLength(2);
  });

  it("знаки — увесь прочитаний текст, без обрізання", () => {
    expect(TitleIdeaRules.refChars([article(30_000), ref({ text: "abc" }), ref({ failed: "403" })])).toBe(30_003);
  });

  it("рядок оцінки — у будь-якому вигляді; не пропозиція; за межами шкали — до країв", () => {
    const raw = "FILL: 7 — Цифр по VRAM досить, замірів швидкості бракує.\nLENGTH: 7\n1. A title\nANGLE: кут";
    expect(TitleIdeaRules.fill(raw)).toEqual({ score: 7, why: "Цифр по VRAM досить, замірів швидкості бракує.", minutes: 7 });
    expect(TitleIdeaRules.parse(raw)).toEqual([{ title: "A title", angle: "кут" }]);

    expect(TitleIdeaRules.fill("**Fill:** 9/10. Матеріалу з запасом.")).toEqual({ score: 9, why: "Матеріалу з запасом.", minutes: null });
    expect(TitleIdeaRules.fill("FILL: 14")).toEqual({ score: 10, why: "", minutes: null });
    expect(TitleIdeaRules.fill("1. A title\nANGLE: кут")).toBeNull();
    // Назва-пункт, що починається словом «Fill», — назва, а не оцінка.
    expect(TitleIdeaRules.fill("- Fill: 5 ways to use VRAM")).toBeNull();
    expect(parseTitles("- Fill: 5 ways to use VRAM")).toEqual(["Fill: 5 ways to use VRAM"]);
  });

  it("рекомендована довжина: «хв», проміжок — серединою, за межами — до країв; без оцінки — не показується", () => {
    const minutes = (line: string) => TitleIdeaRules.fill(`FILL: 6 — ok\n${line}`)?.minutes;
    expect(minutes("**Length:** 8 min")).toBe(8);
    expect(minutes("LENGTH: ~6-9 хв")).toBe(8);
    expect(minutes("LENGTH: 0")).toBe(1);
    expect(minutes("LENGTH: 500")).toBe(120);
    expect(minutes("LENGTH: багато")).toBeNull();
    expect(TitleIdeaRules.fill("LENGTH: 7")).toBeNull();
  });
});

describe("референси цілком", () => {
  const long = (chars: number, url: string) => ref({ url, text: "a".repeat(chars) });

  it("стаття на 100 000 знаків — уся; одна — не більше, ніж отримає сценарист; разом — до стелі", () => {
    const one = TitleIdeaRules.prompt(brief({ basis: "refs", fullRefs: true, refs: [long(100_000, "https://a.example")] }));
    expect(one).not.toContain("characters in full");
    expect(one).toContain("a".repeat(100_000));

    const huge = TitleIdeaRules.prompt(brief({ basis: "refs", fullRefs: true, refs: [long(150_000, "https://a.example")] }));
    expect(huge).toContain("(150000 characters in full; the first 120000 shown)");

    const three = TitleIdeaRules.prompt(
      brief({
        basis: "refs",
        fullRefs: true,
        refs: [long(100_000, "https://a.example"), long(100_000, "https://b.example"), long(100_000, "https://c.example")],
      }),
    );
    // 200 000 на трьох: 66 666 + 66 667 + 66 667.
    expect(three.match(/\(100000 characters in full; the first 6666[67] shown\)/g)).toHaveLength(3);
  });

  it("без галочки та сама стаття — уривком", () => {
    const prompt = TitleIdeaRules.prompt(brief({ basis: "refs", refs: [long(100_000, "https://a.example")] }));
    expect(prompt).toContain("(100000 characters in full; the first 18000 shown)");
  });
});

describe("правки до списку", () => {
  it("показаний список з кутами і всі правки — у промпт; англійська й чесність лишаються", () => {
    const prompt = TitleIdeaRules.prompt(
      brief({
        basis: "refs",
        refs: [ref({ text: "XTTS takes 6 GB" })],
        notes: ["коротші", "третя добра — ще в її дусі"],
        previous: [
          { title: "First title", angle: "перший кут" },
          { title: "Second title", angle: "" },
        ],
      }),
    );
    expect(prompt).toContain("<author_feedback>");
    expect(prompt).toContain("The author reviewed this list:\n1. First title\n   ANGLE: перший кут\n2. Second title\n\n");
    expect(prompt).toContain("all of them still apply:\n- коротші\n- третя добра — ще в її дусі");
    expect(prompt).toContain("titles stay in English, stay honest to the material");
    expect(prompt).toContain("keep it word for word");
  });

  it("без правок блоку немає; правки без списку — без «reviewed»", () => {
    expect(TitleIdeaRules.prompt(brief({}))).not.toContain("<author_feedback>");
    const more = TitleIdeaRules.prompt(brief({ notes: ["коротші"] }));
    expect(more).toContain("<author_feedback>");
    expect(more).not.toContain("reviewed this list");
  });

  it("з запиту: порожнє й не текст — геть, пробіли — в один, задовге — обрізано, лише останні", () => {
    const notes = TitleIdeaRules.notes(["  коротші\n  з цифрою ", "", 42, "x".repeat(900), ...Array.from({ length: 8 }, (_, i) => `n${i}`)]);
    expect(notes).toHaveLength(6);
    expect(notes.at(-1)).toBe("n7");
    expect(TitleIdeaRules.notes(["  коротші\n  з цифрою ", "x".repeat(900)])).toEqual(["коротші з цифрою", "x".repeat(500)]);

    expect(
      TitleIdeaRules.previous([{ title: " A ", angle: "кут" }, { title: "" }, "рядок", null, { title: "B", angle: 5 }]),
    ).toEqual([
      { title: "A", angle: "кут" },
      { title: "B", angle: "" },
    ]);
  });
});
