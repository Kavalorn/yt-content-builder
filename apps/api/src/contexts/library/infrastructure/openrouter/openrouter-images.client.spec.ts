import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenRouterImagesClient } from "./openrouter-images.client";

const PNG_B64 = Buffer.from("png").toString("base64");
const ok = () => new Response(JSON.stringify({ data: [{ b64_json: PNG_B64, media_type: "image/png" }], usage: { cost: 0.01 } }));
const refuse = (message: string) => new Response(JSON.stringify({ error: { message, code: 400 } }), { status: 400 });

const request = {
  model: "meta/muse-image",
  prompt: "thumbnail",
  params: { size: "1280x720", quality: "high" },
  references: ["data:image/png;base64,AAAA"],
  options: {},
};

afterEach(() => vi.unstubAllGlobals());

describe("OpenRouterImagesClient", () => {
  it("читає, якого параметра постачальник не бере", () => {
    expect(OpenRouterImagesClient.unhonored("Novita does not honor `aspect_ratio`")).toBe("aspect_ratio");
    expect(OpenRouterImagesClient.unhonored("Meta does not honour 'size'")).toBe("size");
    expect(OpenRouterImagesClient.unhonored("Invalid input: expected number")).toBeNull();
  });

  it("розмір, якого не беруть, відкидає й повторює запит без нього", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(refuse("Meta does not honor `size`")).mockResolvedValueOnce(ok());
    vi.stubGlobal("fetch", fetch);

    const result = await new OpenRouterImagesClient().generate("key", request, new AbortController().signal);

    expect(result.dropped).toEqual(["size"]);
    expect(result.cost).toBe(0.01);
    const second = JSON.parse(fetch.mock.calls[1]![1].body as string) as Record<string, unknown>;
    expect(second.size).toBeUndefined();
    expect(second.quality).toBe("high");
    expect(second.input_references).toHaveLength(1);
  });

  it("референси й решту параметрів мовчки не відкидає — це помилка", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(refuse("Meta does not honor `input_references`")));
    await expect(
      new OpenRouterImagesClient().generate("key", request, new AbortController().signal),
    ).rejects.toThrow(/400: Meta does not honor `input_references`/);
  });
});
