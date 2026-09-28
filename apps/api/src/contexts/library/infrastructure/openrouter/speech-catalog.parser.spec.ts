import { describe, expect, it } from "vitest";
import { SpeechCatalogParser } from "./speech-catalog.parser";

const models = {
  data: [
    {
      id: "hexgrad/kokoro-82m",
      name: "Kokoro 82M",
      description: "lightweight",
      created: 1780000000,
      pricing: { prompt: "0.000004", completion: "0" },
      supported_voices: ["af_heart", "am_adam", "af_heart"],
    },
    {
      id: "google/gemini-3.8-flash-tts",
      name: "Gemini 3.8 Flash TTS",
      pricing: { prompt: "0.0000005", completion: "0.000009" },
      supported_voices: ["Kore"],
    },
    { id: "fish-audio/s2.1-pro", pricing: { prompt: "0.000015", completion: "0" }, supported_voices: null },
    { name: "без id — пропускається" },
  ],
};

const endpoints = {
  "hexgrad/kokoro-82m": {
    data: {
      endpoints: [
        { tag: "deepinfra/us", provider_name: "DeepInfra", pricing: { prompt: "0.00000062", completion: "0" } },
        { tag: "together", provider_name: "Together", pricing: { prompt: "0.000004", completion: "0" } },
      ],
    },
  },
  "fish-audio/s2.1-pro": {
    data: {
      endpoints: [
        {
          tag: "fish-audio",
          provider_name: "Fish Audio",
          pricing: { prompt: "0.000015", completion: "0" },
          supports_voice_cloning: true,
        },
      ],
    },
  },
};

describe("SpeechCatalogParser", () => {
  it("постачальники: ключ опцій до скісної, ціна за знак, клонування", () => {
    const [kokoro, gemini, fish] = SpeechCatalogParser.parse(models, endpoints);

    expect(kokoro?.voices).toEqual(["af_heart", "am_adam"]);
    expect(kokoro?.providers).toEqual([
      { slug: "deepinfra", name: "DeepInfra · us", perChar: 0.00000062, perToken: null, cloning: false },
      { slug: "together", name: "Together", perChar: 0.000004, perToken: null, cloning: false },
    ]);
    expect(fish?.providers[0]?.cloning).toBe(true);
    expect(fish?.voices).toEqual([]);
    expect(fish?.name).toBe("fish-audio/s2.1-pro");

    // Постачальники не прийшли — ціна з каталогу; Gemini рахує токенами.
    expect(gemini?.providers).toEqual([
      { slug: "", name: "OpenRouter", perChar: null, perToken: { input: 0.0000005, output: 0.000009 }, cloning: false },
    ]);
  });

  it("зламаний каталог — порожній список, а не виняток", () => {
    expect(SpeechCatalogParser.parse(null)).toEqual([]);
    expect(SpeechCatalogParser.parse({ data: "?" })).toEqual([]);
  });
});
