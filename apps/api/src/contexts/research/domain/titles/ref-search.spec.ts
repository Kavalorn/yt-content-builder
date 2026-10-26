import { describe, expect, it } from "vitest";
import type { ReadRef } from "./ideas";
import { RefSearchRules, type RefSearchBrief } from "./ref-search";

const ref = (over: Partial<ReadRef>): ReadRef => ({
  url: null,
  note: "",
  headline: null,
  text: null,
  video: null,
  failed: null,
  ...over,
});

const brief = (over: Partial<RefSearchBrief>): RefSearchBrief => ({
  basis: "refs",
  title: "Why MiMo v2.6 matters for local AI",
  description: "",
  targetSec: 480,
  refs: [ref({ url: "https://blog.example/mimo", headline: "MiMo v2.6", text: "MiMo v2.6 beats Qwen on 4 of 6 benchmarks." })],
  research: null,
  channel: { title: "DevLogic", niche: "локальні ШІ-моделі" },
  room: 11,
  tools: { search: "WebSearch", fetch: "WebFetch" },
  ...over,
});

describe("промпт пошуку референсів", () => {
  it("від референсів: їхній текст, першоджерела спершу, відкрити кожну сторінку, відповідь — JSON", () => {
    const prompt = RefSearchRules.prompt(brief({}));
    expect(prompt).toContain("MiMo v2.6 beats Qwen on 4 of 6 benchmarks.");
    expect(prompt).toContain("Its topic, in the owner's words: локальні ШІ-моделі");
    expect(prompt).toContain("Find up to 8 pages");
    expect(prompt).toContain("First, primary sources on exactly this story");
    expect(prompt).toContain("Search with WebSearch. Open every page you are going to propose with WebFetch");
    expect(prompt).toContain("Never propose an address you have not opened successfully");
    expect(prompt).toContain('"kind": "announcement|paper|repo|docs|benchmark|news|analysis|other"');
    expect(prompt).toContain("note: in Ukrainian, at most 150 characters");
    expect(prompt).not.toContain("transcript is a retelling");
  });

  it("чуже відео, рядок без посилання, мало місця, немає пошуку", () => {
    const prompt = RefSearchRules.prompt(
      brief({
        refs: [
          ref({
            url: "https://www.youtube.com/watch?v=abcdefghijk",
            headline: "MiMo is insane",
            text: "[0:00] MiMo beats everything.",
            video: { channel: "Rival", outlier: 3, transcript: true },
          }),
          ref({ note: "огляд на Reddit, де всі хвалять Kokoro" }),
        ],
        room: 3,
        tools: { search: null, fetch: "WebFetch" },
      }),
    );
    expect(prompt).toContain("Its transcript, then its description");
    expect(prompt).toContain("a transcript is a retelling: find the primary sources behind the claims it makes");
    expect(prompt).toContain("A reference line without a link is the author describing a page in words");
    expect(prompt).toContain("Find up to 3 pages");
    expect(prompt).toContain("You have no search tool.");
    expect(prompt).not.toContain("Search with");
  });

  it("без референсів — від назви й опису", () => {
    const prompt = RefSearchRules.prompt(brief({ basis: "title", refs: [], description: "Особистий тест на RTX 4070" }));
    expect(prompt).toContain("Brief from the author: Особистий тест на RTX 4070");
    expect(prompt).toContain("the author has no references yet, so start from the working title and the brief");
    expect(prompt).not.toContain("<references>");
  });
});

describe("відповідь пошуку", () => {
  it("масив і після репліки; повтори, наявне й не-посилання — геть; примітка — в один рядок", () => {
    const reply = `Here is what I found [after checking 5 pages]:
[
  {"url": "https://arxiv.org/abs/2610.00001", "title": "MiMo-V2.6 Technical Report", "kind": "paper", "note": "— таблиця 3:\\nMiMo проти Qwen на шести бенчмарках"},
  {"url": "https://github.com/XiaomiMiMo/MiMo/", "title": "  XiaomiMiMo/MiMo ", "kind": "code", "note": ""},
  {"url": "https://www.arxiv.org/abs/2610.00001/#results", "title": "дубль", "kind": "paper", "note": "x"},
  {"url": "https://blog.example/mimo?utm_source=x", "title": "уже є", "kind": "news", "note": "x"},
  {"url": "javascript:alert(1)", "title": "ні", "kind": "other", "note": ""},
  {"title": "без адреси"},
  "рядок"
]`;
    expect(RefSearchRules.parse(reply, ["https://blog.example/mimo"])).toEqual([
      {
        url: "https://arxiv.org/abs/2610.00001",
        title: "MiMo-V2.6 Technical Report",
        kind: "paper",
        note: "таблиця 3: MiMo проти Qwen на шести бенчмарках",
      },
      { url: "https://github.com/XiaomiMiMo/MiMo/", title: "XiaomiMiMo/MiMo", kind: "other", note: "" },
    ]);
  });

  it("порожній список — це відповідь; не список — ні", () => {
    expect(RefSearchRules.parse("[]", [])).toEqual([]);
    expect(RefSearchRules.parse("Нічого вартого не знайшов.", [])).toBeNull();
    expect(RefSearchRules.parse('{"url": "https://a.example"}', [])).toBeNull();
  });

  it("не більше восьми", () => {
    const many = JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ url: `https://a.example/${i}`, title: `${i}` })));
    expect(RefSearchRules.parse(many, [])).toHaveLength(RefSearchRules.FOUND_MAX);
  });

  it("ключ сторінки — без www, косої в кінці, якоря й міток", () => {
    expect(RefSearchRules.key("https://www.Example.com/a/?utm_source=x&id=7#top")).toBe("example.com/a?id=7");
    expect(RefSearchRules.key("https://example.com/a")).toBe(RefSearchRules.key("http://example.com/a/"));
  });
});
