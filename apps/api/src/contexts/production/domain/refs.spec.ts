import { describe, expect, it } from "vitest";
import { References } from "./refs";

/**
 * Посилання приносять так, як їх і копіюють: списком, іноді з маркером,
 * іноді з поясненням після тире. Одруківка має спинити створення задачі — а
 * не зникнути тихо, щоб про неї дізнались із готового тексту.
 */
describe("розбір референсів", () => {
  it("бере адресу й примітку після тире", () => {
    const parsed = References.parse(["https://example.com/post — взяти цифри з таблиці"]);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value[0]).toEqual({
      url: "https://example.com/post",
      note: "взяти цифри з таблиці",
    });
  });

  it("не плутає маркер списку з адресою", () => {
    const parsed = References.parse(["- https://example.com/a", "2) https://example.com/b"]);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.map((r) => r.url)).toEqual([
      "https://example.com/a",
      "https://example.com/b",
    ]);
  });

  it("відмовляє на тому, що не є веб-адресою", () => {
    expect(References.parse(["ftp://example.com/file"]).ok).toBe(false);
    expect(References.parse(["просто текст"]).ok).toBe(false);
  });

  it("не пускає більше за межу — інакше сценарій почнеться за пів години", () => {
    const many = Array.from({ length: References.MAX + 1 }, (_, i) => `https://example.com/${i}`);
    expect(References.parse(many).ok).toBe(false);
  });

  it("порожній список — це порожньо, а не помилка", () => {
    const parsed = References.parse([]);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value).toEqual([]);
  });
});

/**
 * Прочитаним джерело рахується за результатом WebFetch, а не за викликом:
 * сторінка MiMo відповідала оболонкою JavaScript, модель написала в звіті
 * «не завантажилось», а крок показував «прочитано».
 */
describe("що сталось із кожним референсом", () => {
  const refs = [
    { url: "https://mimo.xiaomi.com/mimo-v2-6", note: "" },
    { url: "https://blog.example/post", note: "" },
    { url: "https://paywall.example/x", note: "" },
    { url: "https://never.example/y", note: "" },
  ];

  it("прочитано, не прочиталось з причиною, не відкрито", () => {
    const outcome = References.outcome(refs, {
      opened: ["https://mimo.xiaomi.com/mimo-v2-6", "https://blog.example/post/", "https://paywall.example/x"],
      read: ["https://blog.example/post/"],
      failed: new Map([
        ["https://mimo.xiaomi.com/mimo-v2-6", "сторінку не прочитано: її малює JavaScript"],
        ["https://paywall.example/x", "сторінка відповіла 403: https://paywall.example/x"],
      ]),
    });
    expect(outcome).toEqual({
      read: ["https://blog.example/post"],
      failed: [
        { url: "https://mimo.xiaomi.com/mimo-v2-6", why: "сторінку не прочитано: її малює JavaScript" },
        { url: "https://paywall.example/x", why: "сторінка відповіла 403: https://paywall.example/x" },
      ],
      missed: ["https://never.example/y"],
    });
  });

  it("друга спроба вдалась — прочитано; результат невідомий — як раніше, прочитано", () => {
    const outcome = References.outcome(refs.slice(0, 2), {
      opened: ["https://mimo.xiaomi.com/mimo-v2-6", "https://blog.example/post"],
      read: ["https://mimo.xiaomi.com/mimo-v2-6#intro"],
      failed: new Map([["https://mimo.xiaomi.com/mimo-v2-6", "тайм-аут"]]),
    });
    expect(outcome.read).toEqual(["https://mimo.xiaomi.com/mimo-v2-6", "https://blog.example/post"]);
    expect(outcome.failed).toEqual([]);
  });
});
