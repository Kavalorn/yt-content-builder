import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenRouterSpeechClient, type SpeakRequest } from "./openrouter-speech.client";

const audio = (type: string) =>
  new Response(Buffer.from("fff364c4", "hex"), {
    headers: { "content-type": type, "x-generation-id": "gen-tts-1" },
  });
const refuse = (message: string) => new Response(JSON.stringify({ error: { message, code: 400 } }), { status: 400 });

const request: SpeakRequest = {
  model: "fish-audio/s2.1-pro",
  input: "Hello",
  voice: null,
  speed: null,
  reference: { audio: "data:audio/wav;base64,AAAA", text: "transcript" },
  options: {},
};

const sent = (fetch: ReturnType<typeof vi.fn>, call = 0) =>
  JSON.parse(fetch.mock.calls[call]![1].body as string) as Record<string, unknown>;

afterEach(() => vi.unstubAllGlobals());

describe("OpenRouterSpeechClient", () => {
  it("еталон іде записом і текстом, порожні голос і швидкість не надсилаються", async () => {
    const fetch = vi.fn().mockResolvedValue(audio("audio/mpeg"));
    vi.stubGlobal("fetch", fetch);

    const result = await new OpenRouterSpeechClient().speak("key", request, new AbortController().signal);

    expect(result).toMatchObject({ contentType: "audio/mpeg", generationId: "gen-tts-1", fellBack: false });
    const body = sent(fetch);
    expect(body.response_format).toBe("mp3");
    expect(body.voice).toBeUndefined();
    expect(body.speed).toBeUndefined();
    expect(body.input_references).toEqual([
      { type: "input_audio", input_audio: { data: "data:audio/wav;base64,AAAA" } },
      { type: "text", text: "transcript" },
    ]);
  });

  it("постачальник без MP3 — той самий запит по PCM", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(refuse("response_format: mp3 is not supported by this provider"))
      .mockResolvedValueOnce(audio("audio/pcm;rate=24000"));
    vi.stubGlobal("fetch", fetch);

    const result = await new OpenRouterSpeechClient().speak(
      "key",
      { ...request, voice: "Kore", reference: null },
      new AbortController().signal,
    );

    expect(result.fellBack).toBe(true);
    expect(sent(fetch, 1)).toMatchObject({ response_format: "pcm", voice: "Kore" });
  });

  it("інша відмова — помилка з поясненням, без повтору", async () => {
    const fetch = vi.fn().mockResolvedValue(refuse("voice: unknown voice"));
    vi.stubGlobal("fetch", fetch);

    await expect(
      new OpenRouterSpeechClient().speak("key", request, new AbortController().signal),
    ).rejects.toThrow(/400: voice: unknown voice/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("ціна — зі статистики генерації; поки її немає — null", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("{}", { status: 404 }))
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: { total_cost: 0.00042, provider_name: "Fish Audio" } })),
        ),
    );
    const client = new OpenRouterSpeechClient();
    expect(await client.stats("key", "gen-tts-1")).toBeNull();
    expect(await client.stats("key", "gen-tts-1")).toEqual({ cost: 0.00042, provider: "Fish Audio" });
  });
});
