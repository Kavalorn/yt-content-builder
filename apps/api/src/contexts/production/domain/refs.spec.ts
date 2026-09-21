import { describe, expect, it } from "vitest";
import { parseRefs, REFS_MAX } from "./refs";

/**
 * Посилання приносять так, як їх і копіюють: списком, іноді з маркером,
 * іноді з поясненням після тире. Одруківка має спинити створення задачі — а
 * не зникнути тихо, щоб про неї дізнались із готового тексту.
 */
describe("розбір референсів", () => {
  it("бере адресу й примітку після тире", () => {
    const parsed = parseRefs(["https://example.com/post — взяти цифри з таблиці"]);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value[0]).toEqual({
      url: "https://example.com/post",
      note: "взяти цифри з таблиці",
    });
  });

  it("не плутає маркер списку з адресою", () => {
    const parsed = parseRefs(["- https://example.com/a", "2) https://example.com/b"]);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.map((r) => r.url)).toEqual([
      "https://example.com/a",
      "https://example.com/b",
    ]);
  });

  it("відмовляє на тому, що не є веб-адресою", () => {
    expect(parseRefs(["ftp://example.com/file"]).ok).toBe(false);
    expect(parseRefs(["просто текст"]).ok).toBe(false);
  });

  it("не пускає більше за межу — інакше сценарій почнеться за пів години", () => {
    const many = Array.from({ length: REFS_MAX + 1 }, (_, i) => `https://example.com/${i}`);
    expect(parseRefs(many).ok).toBe(false);
  });

  it("порожній список — це порожньо, а не помилка", () => {
    const parsed = parseRefs([]);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value).toEqual([]);
  });
});
