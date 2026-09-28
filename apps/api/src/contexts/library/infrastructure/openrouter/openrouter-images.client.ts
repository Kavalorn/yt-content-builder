import { Injectable } from "@nestjs/common";
import { ImageCatalogParser, type CatalogModel } from "./image-catalog.parser";

const BASE = "https://openrouter.ai/api/v1";
const CATALOG_TIMEOUT_MS = 15_000;
/** Картинка у великої моделі буває й за хвилину — чекаємо з запасом. */
const GENERATE_TIMEOUT_MS = 180_000;
/** Постачальників тягнемо на кожну модель окремо: п'ятдесят запитів, але не всі разом. */
const ENDPOINT_CONCURRENCY = 8;

/** Параметри розміру, без яких кадр усе одно можна намалювати й підігнати. */
const DROPPABLE = new Set(["size", "aspect_ratio", "resolution"]);

type Payload = {
  data?: { b64_json?: unknown; media_type?: unknown }[];
  usage?: { cost?: unknown };
  error?: { message?: unknown } | string;
};

export type GeneratedImage = { bytes: Buffer; mediaType: string };
export type GenerateResult = {
  images: GeneratedImage[];
  cost: number | null;
  /** Параметри, яких постачальник не бере, — запит пішов без них. */
  dropped: string[];
};

export type GenerateRequest = {
  model: string;
  prompt: string;
  params: Record<string, string | number | boolean>;
  /** Референси — адреси `data:` чи http(s). */
  references: string[];
  /** `provider.options`: постачальник → його власні параметри. */
  options: Record<string, Record<string, unknown>>;
};

/**
 * Image API OpenRouter: каталог моделей картинок і сам виклик.
 *
 * Каталог публічний і ключа не просить. Виклик — платний, і з цього клієнта
 * його робить лише людина кнопкою в пісочниці.
 */
@Injectable()
export class OpenRouterImagesClient {
  /**
   * Обидва каталоги паралельно, потім постачальники кожної моделі — там
   * справжні ціни кадру. Виняток — лише коли не прийшов жоден каталог;
   * постачальники, що не прийшли, просто лишають модель без цін.
   */
  async catalog(): Promise<CatalogModel[]> {
    const [models, images] = await Promise.allSettled([
      this.getJson(`${BASE}/models?output_modalities=image`),
      this.getJson(`${BASE}/images/models`),
    ]);
    if (models.status === "rejected" && images.status === "rejected") {
      throw models.reason instanceof Error ? models.reason : new Error(String(models.reason));
    }
    const listed = ImageCatalogParser.parse(
      models.status === "fulfilled" ? models.value : null,
      images.status === "fulfilled" ? images.value : null,
    );
    const endpoints = await this.endpoints(listed.map((m) => m.id));
    return ImageCatalogParser.parse(
      models.status === "fulfilled" ? models.value : null,
      images.status === "fulfilled" ? images.value : null,
      endpoints,
    );
  }

  /**
   * Постачальник, що не бере параметр розміру, відповідає 400 «X does not
   * honor `size`» ще до генерації — і за такий запит OpenRouter не рахує. Тоді
   * запит повторюється без цього параметра: розмір потім підганяє пісочниця.
   * Відкидаються лише параметри розміру — референси чи якість мовчки не зникають.
   */
  async generate(key: string, request: GenerateRequest, signal: AbortSignal): Promise<GenerateResult> {
    const body: Record<string, unknown> = { model: request.model, prompt: request.prompt, ...request.params };
    if (request.references.length) {
      body.input_references = request.references.map((url) => ({ type: "image_url", image_url: { url } }));
    }
    if (Object.keys(request.options).length) body.provider = { options: request.options };

    const dropped: string[] = [];
    for (;;) {
      const { res, payload } = await this.post(key, body, signal);
      if (res.ok) return { ...OpenRouterImagesClient.images(payload), dropped };

      const reason = OpenRouterImagesClient.reason(payload);
      const param = res.status === 400 ? OpenRouterImagesClient.unhonored(reason) : null;
      if (param && DROPPABLE.has(param) && param in body) {
        delete body[param];
        dropped.push(param);
        continue;
      }
      throw new Error(`OpenRouter відповів ${res.status}: ${reason}`);
    }
  }

  /** `Meta does not honor \`size\`` → `size`; інша помилка — `null`. */
  static unhonored(reason: string): string | null {
    return /does not honou?r [`'"]?([a-z_]+)/i.exec(reason)?.[1]?.toLowerCase() ?? null;
  }

  private async post(key: string, body: Record<string, unknown>, signal: AbortSignal) {
    const res = await fetch(`${BASE}/images`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Title": "yt-content-builder",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(GENERATE_TIMEOUT_MS)]),
    });
    const payload = (await res.json().catch(() => null)) as Payload | null;
    return { res, payload };
  }

  private static images(payload: Payload | null): Omit<GenerateResult, "dropped"> {
    const images: GeneratedImage[] = [];
    for (const item of payload?.data ?? []) {
      if (typeof item.b64_json !== "string" || !item.b64_json) continue;
      // `media_type` буває відсутнім, коли формат не впізнали, — тоді PNG.
      const mediaType = typeof item.media_type === "string" && item.media_type ? item.media_type : "image/png";
      images.push({ bytes: Buffer.from(item.b64_json, "base64"), mediaType });
    }
    if (!images.length) throw new Error("OpenRouter не повернув жодної картинки");

    const cost = Number(payload?.usage?.cost);
    return { images, cost: Number.isFinite(cost) ? cost : null };
  }

  private async endpoints(ids: string[]): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    let next = 0;
    const worker = async () => {
      while (next < ids.length) {
        const id = ids[next++]!;
        out[id] = await this.getJson(`${BASE}/images/models/${id}/endpoints`).catch(() => null);
      }
    };
    await Promise.all(Array.from({ length: Math.min(ENDPOINT_CONCURRENCY, ids.length) }, worker));
    return out;
  }

  private async getJson(url: string): Promise<unknown> {
    const res = await fetch(url, { signal: AbortSignal.timeout(CATALOG_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`каталог OpenRouter відповів ${res.status}`);
    return res.json();
  }

  /** Помилка перевірки запиту приходить JSON-рядком Zod — з неї досить першого повідомлення. */
  private static reason(payload: { error?: { message?: unknown } | string } | null): string {
    const error = payload?.error;
    const text = typeof error === "string" ? error : typeof error?.message === "string" ? error.message : null;
    if (!text) return "без пояснень";
    try {
      const issues = JSON.parse(text) as { path?: unknown[]; message?: string }[];
      if (Array.isArray(issues) && issues[0]?.message) {
        return issues.map((i) => `${(i.path ?? []).join(".")}: ${i.message}`).join("; ");
      }
    } catch {
      // Звичайний текст — так і лишається.
    }
    return text;
  }
}
