import { describe, expect, it } from "vitest";
import { PostTranslation } from "./translation";

describe("PostTranslation", () => {
  const post = { name: "Andrej Karpathy", handle: "karpathy", text: "Vibe coding is here.", quote: null };

  it("без цитати — просимо лише переклад, текст поста в огорожі", () => {
    const prompt = PostTranslation.prompt(post);
    expect(prompt).toContain("@karpathy");
    expect(prompt).toContain("<<<\nVibe coding is here.\n>>>");
    expect(prompt).not.toContain("[ЦИТАТА]");
  });

  it("з цитатою — просимо обидва з позначками", () => {
    const prompt = PostTranslation.prompt({ ...post, quote: { name: "Simon", text: "Agreed." } });
    expect(prompt).toContain("[ПОСТ]");
    expect(prompt).toContain("[ЦИТАТА]");
    expect(prompt).toContain("Процитований пост (Simon):\n<<<\nAgreed.\n>>>");
  });

  it("розбирає відповідь із позначками й без", () => {
    expect(PostTranslation.parse("[ПОСТ]\nВайбкодинг уже тут.\n[ЦИТАТА]\nЗгоден.", true)).toEqual({
      text: "Вайбкодинг уже тут.",
      quote: "Згоден.",
    });
    expect(PostTranslation.parse("  Вайбкодинг уже тут.\n\nДругий абзац. ", false)).toEqual({
      text: "Вайбкодинг уже тут.\n\nДругий абзац.",
      quote: null,
    });
  });

  it("повторену огорожу прибирає; без позначки цитати — лише пост", () => {
    expect(PostTranslation.parse("<<<\nПереклад\n>>>", false)).toEqual({ text: "Переклад", quote: null });
    expect(PostTranslation.parse("Переклад без позначок", true)).toEqual({ text: "Переклад без позначок", quote: null });
  });

  it("порожня відповідь — null", () => {
    expect(PostTranslation.parse("  \n ", false)).toBeNull();
    expect(PostTranslation.parse("[ПОСТ]\n[ЦИТАТА]\nЦитата", true)).toBeNull();
  });
});
