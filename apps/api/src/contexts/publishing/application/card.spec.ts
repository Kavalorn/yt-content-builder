import { describe, expect, it } from "vitest";
import { cardProblems, sanitizeCard, splitTags, TITLE_MAX, type Card } from "./card";

/**
 * Картка — останнє, що люди бачать перед каналом, і єдине місце, де помилка
 * стає публічною. Тому перевірки тут не «на всяк випадок»: кутові дужки
 * YouTube відхиляє сам, довгу назву обрізає, а час публікації в минулому
 * означає, що відео вийде негайно замість обіцяного вечора.
 */
const base: Card = {
  title: "Чому локальні моделі просять чергу до відеокарти",
  description: "Опис",
  tags: ["ai", "gpu"],
  privacy: "private",
  publishAt: null,
  categoryId: "28",
  madeForKids: false,
};

describe("картка відео", () => {
  it("приймає правку й повертає нову картку, не чіпаючи стару", () => {
    const res = sanitizeCard({ title: "Нова назва" }, base, null);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.title).toBe("Нова назва");
    expect(base.title).not.toBe("Нова назва");
  });

  it("не пускає кутові дужки — їх не приймає сам YouTube", () => {
    const res = sanitizeCard({ title: "Чому <б> ламає" }, base, null);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("< або >");
  });

  it("не пускає назву, довшу за межу каналу", () => {
    const res = sanitizeCard({ title: "я".repeat(TITLE_MAX + 1) }, base, null);
    expect(res.ok).toBe(false);
  });

  it("час публікації в минулому — це помилка, а не «вийде зараз»", () => {
    const res = sanitizeCard({ publishAt: new Date(Date.now() - 60_000).toISOString() }, base, null);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("вже минув");
  });

  it("майбутній час зводиться до ISO", () => {
    const at = new Date(Date.now() + 3_600_000);
    const res = sanitizeCard({ publishAt: at.toString() }, base, null);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.publishAt).toBe(new Date(at.setMilliseconds(0)).toISOString());
  });

  it("порожній час знімає відкладену публікацію", () => {
    const res = sanitizeCard({ publishAt: "" }, { ...base, publishAt: "2030-01-01T10:00:00.000Z" }, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.publishAt).toBeNull();
  });

  it("приватність — лише з відомого списку", () => {
    expect(sanitizeCard({ privacy: "unlisted" }, base, null).ok).toBe(true);
    expect(sanitizeCard({ privacy: "secret" }, base, null).ok).toBe(false);
  });

  it("категорія — число рядком", () => {
    expect(sanitizeCard({ categoryId: "22" }, base, null).ok).toBe(true);
    expect(sanitizeCard({ categoryId: "музика" }, base, null).ok).toBe(false);
  });

  it("теги приймаються і списком, і рядком через кому", () => {
    expect(splitTags(" ai , gpu ,, ")).toEqual(["ai", "gpu"]);
    const res = sanitizeCard({ tags: "ai, gpu" }, base, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.tags).toEqual(["ai", "gpu"]);
  });

  it("перелічує всі проблеми одразу, а не першу-ліпшу", () => {
    const problems = cardProblems({ ...base, title: "", categoryId: "" });
    expect(problems).toContain("порожня назва");
    expect(problems).toContain("не обрано категорію");
  });
});
