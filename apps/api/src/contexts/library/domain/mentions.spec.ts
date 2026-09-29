import { describe, expect, it } from "vitest";
import { MentionIndex } from "./mentions";

const index = new MentionIndex([
  { key: "openai.svg", aliases: ["OpenAI", "ChatGPT", "GPT"] },
  { key: "anthropic.svg", aliases: ["Anthropic", "Claude"] },
  { key: "meta.svg", aliases: ["Meta"] },
  { key: "nextdotjs.svg", aliases: ["Next.js"] },
  { key: "qwen.png", aliases: ["Qwen"] },
]);

const count = (text: string) => Object.fromEntries(index.count(text));

describe("MentionIndex", () => {
  it("назва, розбита під озвучку, — та сама назва", () => {
    expect(count("Open A I shipped G P T five, and OpenAI's rivals noticed.")).toEqual({ "openai.svg": 3 });
    expect(count("Open AI and Next JS, then NextJS again")).toEqual({ "openai.svg": 1, "nextdotjs.svg": 2 });
  });

  it("слово, у якому назва лише частина, — не згадка", () => {
    expect(count("the metadata of a metaphor")).toEqual({});
    expect(count("Meta released Llama")).toEqual({ "meta.svg": 1 });
  });

  it("номер версії, приклеєний до назви, назві не заважає", () => {
    expect(count("Qwen3.5 beats GPT-4o and Claude-3")).toEqual({ "qwen.png": 1, "openai.svg": 1, "anthropic.svg": 1 });
  });

  it("«Chat GPT» — одна згадка, а не дві: найдовший збіг займає свої слова", () => {
    expect(count("Chat GPT is not the model")).toEqual({ "openai.svg": 1 });
  });

  it("множина назви — теж згадка", () => {
    expect(count("custom GPTs and Claudes")).toEqual({ "openai.svg": 1, "anthropic.svg": 1 });
  });

  it("назва з великої — лише з великої; з малої — будь-як", () => {
    const words = new MentionIndex([
      { key: "react.svg", aliases: ["React"] },
      { key: "vllm.svg", aliases: ["vllm"] },
    ]);
    const found = (text: string) => Object.fromEntries(words.count(text));
    expect(found("how models react to React Server Components")).toEqual({ "react.svg": 1 });
    expect(found("vLLM, VLLM and vllm")).toEqual({ "vllm.svg": 3 });
    // Озвучка пише абревіатури малими й через пробіл — таке випадково не склеїться.
    expect(Object.fromEntries(index.count("the creator of chat g p t technology"))).toEqual({ "openai.svg": 1 });
  });

  it("назви з однієї літери не шукаються зовсім", () => {
    const tiny = new MentionIndex([{ key: "x.svg", aliases: ["X"] }]);
    expect(tiny.empty).toBe(true);
    expect(Object.fromEntries(tiny.count("X marks the spot"))).toEqual({});
  });
});
