import { describe, expect, it } from "vitest";
import { ImageCatalogParser } from "./image-catalog.parser";

const models = {
  data: [
    {
      id: "google/gemini-3.1-flash-image",
      canonical_slug: "google/gemini-3.1-flash-image-20260201",
      name: "Nano Banana 2",
      description: "Швидка модель",
      created: 1770000000,
      pricing: { prompt: "0.0000003", completion: "0.0000025", image: "0.039", request: "" },
      architecture: { input_modalities: ["text", "image"], output_modalities: ["image", "text"] },
      supported_parameters: ["temperature"],
    },
  ],
};

const images = {
  data: [
    {
      id: "google/gemini-3.1-flash-image",
      endpoints: [
        { supported_parameters: { aspect_ratio: { type: "enum", values: ["1:1", "16:9"] } } },
        { supported_parameters: { aspect_ratio: { type: "enum", values: ["9:16"] }, seed: { type: "range", min: 0, max: 99 } } },
      ],
      examples: [{ prompt: "a cat", image_url: "https://cdn.example.com/cat.png" }],
    },
    { slug: "black-forest-labs/flux-3", supported_parameters: { transparent: { type: "boolean" }, weird: { type: "matrix" } } },
  ],
};

describe("ImageCatalogParser", () => {
  const [gemini, flux] = ImageCatalogParser.parse(models, images);

  it("зводить два каталоги в одну модель", () => {
    expect(gemini).toMatchObject({
      id: "google/gemini-3.1-flash-image",
      name: "Nano Banana 2",
      created: 1770000000,
      inputModalities: ["text", "image"],
      link: "https://openrouter.ai/google/gemini-3.1-flash-image-20260201",
    });
    expect(gemini!.pricing).toEqual({ prompt: 0.0000003, completion: 0.0000025, image: 0.039 });
  });

  it("параметри кінцевих точок об'єднує, масив імен ігнорує", () => {
    expect(gemini!.params).toEqual({
      aspect_ratio: { kind: "enum", values: ["1:1", "16:9", "9:16"] },
      seed: { kind: "range", min: 0, max: 99 },
    });
  });

  it("підбирає приклади з полів про приклади", () => {
    expect(gemini!.examples).toEqual(["https://cdn.example.com/cat.png"]);
  });

  it("модель лише з Image API теж приходить, незнайомий вид параметра — як other", () => {
    expect(flux).toMatchObject({ id: "black-forest-labs/flux-3", name: "black-forest-labs/flux-3" });
    expect(flux!.params.transparent).toEqual({ kind: "boolean" });
    expect(flux!.params.weird).toEqual({ kind: "other", raw: '{"type":"matrix"}' });
  });

  it("сміття замість каталогу — порожній список, а не виняток", () => {
    expect(ImageCatalogParser.parse(null, "oops")).toEqual([]);
  });
});
