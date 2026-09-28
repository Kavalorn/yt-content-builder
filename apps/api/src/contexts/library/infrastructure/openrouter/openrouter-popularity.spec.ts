import { describe, expect, it } from "vitest";
import { popularityRanks } from "./openrouter-popularity";

describe("popularityRanks", () => {
  it("місце — порядок у каталозі з одиниці; повтор і рядок без id не зсувають місць", () => {
    const ranks = popularityRanks({
      data: [{ id: "google/gemini-3.1-flash-tts-preview" }, { name: "без id" }, { id: "hexgrad/kokoro-82m" }, { id: "google/gemini-3.1-flash-tts-preview" }],
    });
    expect([...ranks]).toEqual([
      ["google/gemini-3.1-flash-tts-preview", 1],
      ["hexgrad/kokoro-82m", 2],
    ]);
  });

  it("рейтинг не прийшов — порожньо, а не виняток", () => {
    expect(popularityRanks(null).size).toBe(0);
    expect(popularityRanks({ error: "x" }).size).toBe(0);
  });
});
