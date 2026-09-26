import { describe, expect, it } from "vitest";
import { ImageCatalogParser } from "./image-catalog.parser";

// Форми — з живих відповідей OpenRouter за 2026-09-26, скорочені.
const models = {
  data: [
    {
      id: "bytedance-seed/seedream-5-0-pro",
      canonical_slug: "bytedance-seed/seedream-5-0-pro-20260801",
      name: "ByteDance Seed: Seedream 5.0 Pro",
      description: "Швидка модель",
      created: 1770000000,
      // `image` тут — ціна вхідної картинки, а не кадру: справжня лежить у постачальника.
      pricing: { prompt: "0", completion: "0", image: "0.003", image_output: "0.0000107784431137725", request: "" },
      architecture: { input_modalities: ["text", "image"], output_modalities: ["image"] },
      supported_parameters: ["temperature", "top_p"],
    },
    { id: "openrouter/auto", name: "Auto Router", pricing: { prompt: "-1", completion: "-1" } },
  ],
};

const images = {
  data: [
    {
      id: "bytedance-seed/seedream-5-0-pro",
      supported_parameters: {
        resolution: { type: "enum", values: ["1K", "2K"] },
        aspect_ratio: { type: "enum", values: ["1:1", "16:9", "auto"] },
        n: { type: "range", min: 1, max: 1 },
        input_references: { type: "range", min: 0, max: 14 },
        seed: { type: "boolean" },
      },
      supports_streaming: false,
      endpoints: "/api/v1/images/models/bytedance-seed/seedream-5-0-pro/endpoints",
    },
    {
      id: "black-forest-labs/flux-3",
      supported_parameters: { transparent: { type: "boolean" }, weird: { type: "matrix" } },
      endpoints: "/api/v1/images/models/black-forest-labs/flux-3/endpoints",
    },
  ],
};

const endpoints = {
  "bytedance-seed/seedream-5-0-pro": {
    id: "bytedance-seed/seedream-5-0-pro",
    endpoints: [
      {
        provider_name: "Seed",
        provider_slug: "seed",
        provider_tag: "seed",
        supported_parameters: { resolution: { type: "enum", values: ["1K", "2K"] } },
        allowed_passthrough_parameters: [],
        pricing: [
          { billable: "output_image", unit: "image", cost_usd: 0.045 },
          { billable: "output_image", unit: "image", cost_usd: 0.09, variant: "high_resolution" },
          { billable: "input_image", unit: "image", cost_usd: "oops" },
        ],
      },
    ],
  },
  "black-forest-labs/flux-3": {
    endpoints: [
      {
        provider_name: "Black Forest Labs",
        provider_slug: "black-forest-labs",
        allowed_passthrough_parameters: ["steps", "guidance", "steps"],
        pricing: [{ billable: "output_image", unit: "megapixel", cost_usd: 0.03 }],
      },
    ],
  },
};

describe("ImageCatalogParser", () => {
  const [seedream, auto, flux] = ImageCatalogParser.parse(models, images, endpoints);

  it("зводить загальний каталог і каталог Image API в одну модель", () => {
    expect(seedream).toMatchObject({
      id: "bytedance-seed/seedream-5-0-pro",
      name: "ByteDance Seed: Seedream 5.0 Pro",
      created: 1770000000,
      inputModalities: ["text", "image"],
      link: "https://openrouter.ai/bytedance-seed/seedream-5-0-pro-20260801",
    });
    expect(seedream!.pricing).toEqual({ prompt: 0, completion: 0, image: 0.003, image_output: 0.0000107784431137725 });
  });

  it("від'ємна «ціна» роутера — не ціна", () => {
    expect(auto!.pricing).toEqual({});
  });

  it("параметри — з Image API, масив імен загального каталогу ігнорує", () => {
    expect(seedream!.params).toEqual({
      resolution: { kind: "enum", values: ["1K", "2K"] },
      aspect_ratio: { kind: "enum", values: ["1:1", "16:9", "auto"] },
      n: { kind: "range", min: 1, max: 1, step: 1 },
      input_references: { kind: "range", min: 0, max: 14, step: 1 },
      // «Підтримується», а значення — ціле: `seed: true` OpenRouter відбиває.
      seed: { kind: "range", min: null, max: null, step: 1 },
    });
  });

  it("справжні ціни кадру й власні параметри — від постачальників", () => {
    expect(seedream!.providers).toEqual([
      {
        slug: "seed",
        name: "Seed",
        passthrough: [],
        prices: [
          { billable: "output_image", unit: "image", usd: 0.045 },
          { billable: "output_image", unit: "image", usd: 0.09, variant: "high_resolution" },
        ],
      },
    ]);
    expect(flux!.providers[0]).toMatchObject({
      slug: "black-forest-labs",
      passthrough: ["steps", "guidance"],
      prices: [{ billable: "output_image", unit: "megapixel", usd: 0.03 }],
    });
  });

  it("модель лише з Image API теж приходить; прапорець без відомого типу — boolean, незнайомий вид — other", () => {
    expect(flux).toMatchObject({ id: "black-forest-labs/flux-3", name: "black-forest-labs/flux-3" });
    expect(flux!.params.transparent).toEqual({ kind: "boolean" });
    expect(flux!.params.weird).toEqual({ kind: "other", raw: '{"type":"matrix"}' });
  });

  it("без відповіді постачальників модель лишається, просто без цін кадру", () => {
    const [bare] = ImageCatalogParser.parse(models, images);
    expect(bare!.providers).toEqual([]);
    expect(bare!.params.resolution).toBeDefined();
  });

  it("сміття замість каталогу — порожній список, а не виняток", () => {
    expect(ImageCatalogParser.parse(null, "oops", { x: 1 })).toEqual([]);
    expect(ImageCatalogParser.providers({ endpoints: [null, { pricing: [] }] })).toEqual([]);
  });
});
