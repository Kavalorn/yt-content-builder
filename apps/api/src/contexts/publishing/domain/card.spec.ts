import { describe, expect, it } from "vitest";
import { CardRules, TITLE_MAX, type Card } from "./card";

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
  monetize: false,
  titleTest: [],
};

describe("картка відео", () => {
  it("приймає правку й повертає нову картку, не чіпаючи стару", () => {
    const res = CardRules.sanitize({ title: "Нова назва" }, base, null);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.title).toBe("Нова назва");
    expect(base.title).not.toBe("Нова назва");
  });

  it("не пускає кутові дужки — їх не приймає сам YouTube", () => {
    const res = CardRules.sanitize({ title: "Чому <б> ламає" }, base, null);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("< або >");
  });

  it("не пускає назву, довшу за межу каналу", () => {
    const res = CardRules.sanitize({ title: "я".repeat(TITLE_MAX + 1) }, base, null);
    expect(res.ok).toBe(false);
  });

  it("час публікації в минулому — це помилка, а не «вийде зараз»", () => {
    const res = CardRules.sanitize({ publishAt: new Date(Date.now() - 60_000).toISOString() }, base, null);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("вже минув");
  });

  it("майбутній час зводиться до ISO", () => {
    const at = new Date(Date.now() + 3_600_000);
    const res = CardRules.sanitize({ publishAt: at.toString() }, base, null);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.publishAt).toBe(new Date(at.setMilliseconds(0)).toISOString());
  });

  it("порожній час знімає відкладену публікацію", () => {
    const res = CardRules.sanitize({ publishAt: "" }, { ...base, publishAt: "2030-01-01T10:00:00.000Z" }, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.publishAt).toBeNull();
  });

  it("приватність — лише з відомого списку", () => {
    expect(CardRules.sanitize({ privacy: "unlisted" }, base, null).ok).toBe(true);
    expect(CardRules.sanitize({ privacy: "secret" }, base, null).ok).toBe(false);
  });

  it("категорія — число рядком", () => {
    expect(CardRules.sanitize({ categoryId: "22" }, base, null).ok).toBe(true);
    expect(CardRules.sanitize({ categoryId: "музика" }, base, null).ok).toBe(false);
  });

  it("теги приймаються і списком, і рядком через кому", () => {
    expect(CardRules.splitTags(" ai , gpu ,, ")).toEqual(["ai", "gpu"]);
    const res = CardRules.sanitize({ tags: "ai, gpu" }, base, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.tags).toEqual(["ai", "gpu"]);
  });

  it("перелічує всі проблеми одразу, а не першу-ліпшу", () => {
    const problems = CardRules.problems({ ...base, title: "", categoryId: "" });
    expect(problems).toContain("порожня назва");
    expect(problems).toContain("не обрано категорію");
  });
});

/**
 * Назви B і C через API не їдуть — їх людина вставляє в Studio руками. Тож
 * помилка в них вилізла б аж там, коли вже нема кого питати: ті самі правила,
 * що в головної, перевіряються тут.
 */
describe("назви для A/B-тесту", () => {
  it("порожня назва — «як у A» — тримає місце своєї картинки", () => {
    const res = CardRules.sanitize({ titleTest: ["", "Третя  назва "] }, base, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.titleTest).toEqual(["", "Третя назва"]);
  });

  it("порожні в кінці відкидаються — за ними нічого не стоїть", () => {
    const res = CardRules.sanitize({ titleTest: ["Друга назва", "  "] }, base, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.titleTest).toEqual(["Друга назва"]);
  });

  it("третьої поруч із головною тест не бере", () => {
    const res = CardRules.sanitize({ titleTest: ["B", "C", "D"] }, base, null);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("не більше 2");
  });

  it("кутові дужки й задовгу назву називає за літерою поля", () => {
    const angle = CardRules.sanitize({ titleTest: ["", "Чому <б>"] }, base, null);
    expect(angle.ok).toBe(false);
    if (!angle.ok) expect(angle.error).toContain("у назві C");

    const long = CardRules.sanitize({ titleTest: ["я".repeat(TITLE_MAX + 1)] }, base, null);
    expect(long.ok).toBe(false);
    if (!long.ok) expect(long.error).toContain("назва B");
  });

  it("не список — відмова, а не мовчазна порожнеча", () => {
    expect(CardRules.sanitize({ titleTest: "B, C" }, base, null).ok).toBe(false);
  });

  it("з ідей моделі — ті, що відрізняються від головної", () => {
    const ideas = [base.title, "Інший кут", "Третій кут"];
    expect(CardRules.titleTestFromIdeas(base, ideas, 2)).toEqual(["Інший кут", "Третій кут"]);
  });

  it("лише під картинки, що вже є в тесті", () => {
    expect(CardRules.titleTestFromIdeas(base, ["Інший кут", "Третій кут"], 1)).toEqual(["Інший кут"]);
    expect(CardRules.titleTestFromIdeas(base, ["Інший кут", "Третій кут"], 0)).toEqual([]);
  });

  it("вписане людиною нова пачка ідей не перебиває", () => {
    const card = { ...base, titleTest: ["Моя назва"] };
    expect(CardRules.titleTestFromIdeas(card, ["Інший кут", "Третій кут"], 2)).toEqual(["Моя назва"]);
  });

  it("назва йде слідом за своєю картинкою, а назва прибраної зникає", () => {
    expect(CardRules.titlesFollow(["b.png", "c.png"], ["c.png"], ["Назва B", "Назва C"])).toEqual(["Назва C"]);
    expect(CardRules.titlesFollow(["b.png", "c.png"], ["c.png", "b.png"], ["Назва B", ""])).toEqual(["", "Назва B"]);
    expect(CardRules.titlesFollow(["b.png"], ["b.png", "new.png"], ["Назва B"])).toEqual(["Назва B"]);
  });
});
