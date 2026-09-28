import { describe, expect, it } from "vitest";
import { ThumbPrompts, type ThumbBrief } from "../../application/prompts/thumb";
import { ThumbConcepts } from "./thumb-concepts";

/**
 * Концепти мініатюри для A/B-тесту: що просимо в моделі й що приймаємо назад.
 *
 * Відповідь моделі — вхід, який не контролюєш: просили три концепти, прийшов
 * один, або з обгорткою з тексту. Головне правило — концепт без промпта не
 * малюється, а менший набір не є помилкою: тест просто буде з меншим вибором.
 */

const brief = (patch: Partial<ThumbBrief> = {}): ThumbBrief => ({
  title: "Local TTS",
  description: "",
  excerpt: "",
  width: 1280,
  height: 720,
  concepts: 1,
  ...patch,
});

describe("відповідь із концептами", () => {
  it("один концепт — як було до тестів", () => {
    const text = 'Ось: {"top": "LOCAL TTS", "bottom": "Why it breaks", "prompt": "dark frame"}';
    expect(ThumbConcepts.parse(text)).toEqual([
      { top: "LOCAL TTS", bottom: "Why it breaks", prompt: "dark frame" },
    ]);
  });

  it("кілька — у тому ж порядку, головний перший", () => {
    const text = JSON.stringify({
      concepts: [
        { top: "A", bottom: "a", prompt: "first" },
        { top: "B", bottom: "b", prompt: "second" },
      ],
    });
    expect(ThumbConcepts.parse(text).map((c) => c.prompt)).toEqual(["first", "second"]);
  });

  it("концепт без промпта випадає, решта лишається", () => {
    const text = JSON.stringify({
      concepts: [{ top: "A", prompt: "  " }, "junk", { top: "B", prompt: "second" }],
    });
    expect(ThumbConcepts.parse(text)).toEqual([{ top: "B", bottom: "", prompt: "second" }]);
  });

  it("без JSON — порожньо, а не виняток", () => {
    expect(ThumbConcepts.parse("не вийшло")).toEqual([]);
  });
});

describe("що просимо в моделі", () => {
  it("один концепт — одна форма відповіді, без слова про тест", () => {
    const text = ThumbPrompts.compose(brief());
    expect(text).not.toContain("A/B test");
    expect(text).toContain('{"top": "the top line"');
    expect(text).not.toContain('"concepts"');
  });

  it("картинок-еталонів модель не відкриває: стиль — шаблоном", () => {
    const text = ThumbPrompts.compose(brief());
    expect(text).not.toContain("OPEN these");
    expect(text).not.toContain("style reference");
    expect(text).toContain("THE CHANNEL STYLE");
  });

  it("три концепти — головний перший, решта різниться гачком", () => {
    const text = ThumbPrompts.compose(brief({ concepts: 3 }));
    expect(text).toContain("Write 3 concepts");
    expect(text).toContain("differ from the");
    expect(text).toContain('"concepts"');
  });

  it("промпт людини лишається головним — просимо лише варіанти до нього", () => {
    const text = ThumbPrompts.compose(brief({ concepts: 3, fixed: 'teal GPU, "LOCAL TTS"' }));
    expect(text).toContain('teal GPU, "LOCAL TTS"');
    expect(text).toContain("Write 2 alternative concepts");
  });
});
