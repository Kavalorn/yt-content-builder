import { Injectable } from "@nestjs/common";
import { ImageCatalogParser, type CatalogModel } from "./image-catalog.parser";

const BASE = "https://openrouter.ai/api/v1";
const CATALOG_TIMEOUT_MS = 15_000;
/** Картинка у великої моделі буває й за хвилину — чекаємо з запасом. */
const GENERATE_TIMEOUT_MS = 180_000;

export type GeneratedImage = { bytes: Buffer; mediaType: string };
export type GenerateResult = { images: GeneratedImage[]; cost: number | null };

export type GenerateRequest = {
  model: string;
  prompt: string;
  params: Record<string, string | number | boolean>;
};

/**
 * Image API OpenRouter: каталог моделей картинок і сам виклик.
 *
 * Каталог публічний і ключа не просить. Виклик — платний, і з цього клієнта
 * його робить лише людина кнопкою в пісочниці.
 */
@Injectable()
export class OpenRouterImagesClient {
  /** Обидва каталоги паралельно. Виняток — лише коли не прийшов жоден. */
  async catalog(): Promise<CatalogModel[]> {
    const [models, images] = await Promise.allSettled([
      this.getJson(`${BASE}/models?output_modalities=image`),
      this.getJson(`${BASE}/images/models`),
    ]);
    if (models.status === "rejected" && images.status === "rejected") {
      throw models.reason instanceof Error ? models.reason : new Error(String(models.reason));
    }
    return ImageCatalogParser.parse(
      models.status === "fulfilled" ? models.value : null,
      images.status === "fulfilled" ? images.value : null,
    );
  }

  async generate(key: string, request: GenerateRequest, signal: AbortSignal): Promise<GenerateResult> {
    const res = await fetch(`${BASE}/images`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Title": "yt-content-builder",
      },
      body: JSON.stringify({ model: request.model, prompt: request.prompt, ...request.params }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(GENERATE_TIMEOUT_MS)]),
    });
    const payload = (await res.json().catch(() => null)) as {
      data?: { b64_json?: unknown; url?: unknown; media_type?: unknown; mime_type?: unknown }[];
      usage?: { cost?: unknown };
      error?: { message?: unknown } | string;
    } | null;

    if (!res.ok) throw new Error(`OpenRouter відповів ${res.status}: ${OpenRouterImagesClient.reason(payload)}`);

    const images: GeneratedImage[] = [];
    for (const item of payload?.data ?? []) {
      const mediaType = String(item.media_type ?? item.mime_type ?? "image/png");
      if (typeof item.b64_json === "string" && item.b64_json) {
        images.push({ bytes: Buffer.from(item.b64_json, "base64"), mediaType });
      } else if (typeof item.url === "string" && item.url) {
        images.push(await this.download(item.url, mediaType, signal));
      }
    }
    if (!images.length) throw new Error("OpenRouter не повернув жодної картинки");

    const cost = Number(payload?.usage?.cost);
    return { images, cost: Number.isFinite(cost) ? cost : null };
  }

  /** Адреса з даними чи посилання на сховище постачальника — обидва бувають. */
  private async download(url: string, fallbackType: string, signal: AbortSignal): Promise<GeneratedImage> {
    const data = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(url);
    if (data) {
      return { bytes: Buffer.from(data[3]!, data[2] ? "base64" : "utf8"), mediaType: data[1] ?? fallbackType };
    }
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`картинку не віддали за посиланням (${res.status})`);
    return {
      bytes: Buffer.from(await res.arrayBuffer()),
      mediaType: res.headers.get("content-type") ?? fallbackType,
    };
  }

  private async getJson(url: string): Promise<unknown> {
    const res = await fetch(url, { signal: AbortSignal.timeout(CATALOG_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`каталог OpenRouter відповів ${res.status}`);
    return res.json();
  }

  private static reason(payload: { error?: { message?: unknown } | string } | null): string {
    const error = payload?.error;
    if (typeof error === "string") return error;
    if (error && typeof error.message === "string") return error.message;
    return "без пояснень";
  }
}
