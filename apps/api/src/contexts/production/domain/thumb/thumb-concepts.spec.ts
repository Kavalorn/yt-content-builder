import { describe, expect, it } from "vitest";
import type { Dialect } from "../../../assistant/public-api";
import { ThumbPrompts, type JudgeBrief } from "../../application/prompts/thumb";
import { ThumbConcepts } from "./thumb-concepts";

/**
 * Перевірка напису на кадрах: що просимо в Клода й що приймаємо назад.
 *
 * Відповідь моделі — вхід, який не контролюєш: обгортка з тексту, індекс поза
 * пачкою, порожня причина. Головне правило — непевна відповідь означає «жоден
 * не годиться», а не випадковий кадр.
 */

const CLAUDE = { read: "Read" } as unknown as Dialect;

const brief = (patch: Partial<JudgeBrief> = {}): JudgeBrief => ({
  files: ["/out/a.png", "/out/b.png"],
  top: "LOCAL TTS",
  bottom: "Why it breaks",
  prompt: 'dark frame, "LOCAL TTS", "Why it breaks"',
  round: 1,
  rounds: 3,
  ...patch,
});

describe("відповідь судді", () => {
  it("індекс у межах пачки — кадр; причина — як є", () => {
    expect(ThumbConcepts.verdict('Ось: {"pick": 1, "reason": "чисто"}', 2)).toEqual({ pick: 1, reason: "чисто" });
  });

  it("індекс поза пачкою чи без JSON — жоден кадр", () => {
    expect(ThumbConcepts.verdict('{"pick": 5, "reason": "x"}', 2).pick).toBeNull();
    expect(ThumbConcepts.verdict("не вийшло", 2)).toEqual({ pick: null, reason: "без пояснення" });
  });
});

describe("рядки напису з промпта шаблону", () => {
  it("лише те, що в лапках і з латиницею", () => {
    expect(ThumbConcepts.quotedLines('bold "LOCAL TTS" on top, "Why it breaks" below, "12"')).toEqual([
      "LOCAL TTS",
      "Why it breaks",
    ]);
  });
});

describe("що просимо в судді", () => {
  it("звіряти з рядками, коли вони відомі", () => {
    const text = ThumbPrompts.judge(brief(), CLAUDE);
    expect(text).toContain('- top: "LOCAL TTS"');
    expect(text).toContain("OPEN each of these frames with the Read tool");
    expect(text).not.toContain("promptFix");
  });

  it("без рядків — перевірка правопису за самим промптом", () => {
    const text = ThumbPrompts.judge(brief({ top: null, bottom: null }), CLAUDE);
    expect(text).toContain("the prompt does not quote it");
    expect(text).toContain("real words spelled");
  });
});
