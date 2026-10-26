import { describe, expect, it } from "vitest";
import { ScriptReviewReply } from "./script-review";

/**
 * Оцінку модель віддає JSON-ом у кінці відповіді, а виправлений текст — між
 * мітками. Помилка розбору тут коштує кількахвилинного виклику, тож береться
 * все, що можна взяти, і відкидається лише те, що справді зламане.
 */
describe("відповідь на оцінку сценарію", () => {
  it("бере останній JSON після міркувань", () => {
    const reply = `Подивився текст.\n{"score": 7.5, "verdict": "Сильно", "strengths": ["вступ"], "issues": [{"title": "Цифри", "detail": "Забагато чисел", "quote": "One hundred", "block": 3}]}`;
    expect(ScriptReviewReply.parse(reply)).toEqual({
      score: 7.5,
      verdict: "Сильно",
      strengths: ["вступ"],
      issues: [{ title: "Цифри", detail: "Забагато чисел", quote: "One hundred", block: 3 }],
    });
  });

  it("тримає оцінку в межах від 1 до 10 і приймає її рядком", () => {
    expect(ScriptReviewReply.parse(`{"score": 14, "issues": []}`)?.score).toBe(10);
    expect(ScriptReviewReply.parse(`{"score": "6.25", "issues": []}`)?.score).toBe(6.3);
  });

  it("зауваження без блоку стосується всього тексту", () => {
    const parsed = ScriptReviewReply.parse(`{"issues": [{"title": "Темп", "detail": "Провисає", "block": 0}]}`);
    expect(parsed?.issues[0]).toEqual({ title: "Темп", detail: "Провисає", quote: "", block: null });
    expect(parsed?.score).toBeNull();
  });

  it("порожня відповідь — не оцінка", () => {
    expect(ScriptReviewReply.parse("не вийшло")).toBeNull();
    expect(ScriptReviewReply.parse(`{"verdict": "так собі"}`)).toBeNull();
  });
});

describe("виправлений сценарій", () => {
  it("бере текст між мітками", () => {
    const reply = `Ось:\n<<<SCRIPT\nFirst block.\r\n\n<--->\n\nSecond block.\nSCRIPT>>>\n`;
    expect(ScriptReviewReply.script(reply)).toBe("First block.\n\n<--->\n\nSecond block.");
  });

  it("мітки блоків із промпту в озвучку не пускає", () => {
    const reply = "<<<SCRIPT\n[Block 1]\nFirst block.\n\n<--->\n\n[Block 2]\nSecond [Block 2] stays.\nSCRIPT>>>";
    expect(ScriptReviewReply.script(reply)).toBe("First block.\n\n<--->\n\nSecond [Block 2] stays.");
  });

  it("недописаний текст без закривальної мітки не бере", () => {
    expect(ScriptReviewReply.script("<<<SCRIPT\nFirst block, and then the limit hit")).toBeNull();
  });

  it("вибрані зауваження — лише наявні, без повторів", () => {
    const review = { issues: [{}, {}, {}] as never[] };
    expect(ScriptReviewReply.picked([2, 0, 2, 7, -1, 1.5, "1"], review)).toEqual([0, 2]);
    expect(ScriptReviewReply.picked("all", review)).toEqual([]);
  });
});
