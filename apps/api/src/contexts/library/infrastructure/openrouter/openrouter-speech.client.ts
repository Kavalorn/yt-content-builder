import { Injectable } from "@nestjs/common";
import { openRouterReason } from "./openrouter-error";
import { POPULARITY_SORT, popularityRanks } from "./openrouter-popularity";
import { SpeechCatalogParser, type CatalogVoiceModel } from "./speech-catalog.parser";

const BASE = "https://openrouter.ai/api/v1";
const CATALOG_TIMEOUT_MS = 15_000;
/** Запис на кілька тисяч знаків у повільної моделі буває й за хвилину — чекаємо з запасом. */
const SPEAK_TIMEOUT_MS = 180_000;
const STATS_TIMEOUT_MS = 10_000;
const ENDPOINT_CONCURRENCY = 8;

export type SpeakRequest = {
  model: string;
  input: string;
  /** `null` — голос, типовий у постачальника (не в кожного він є). */
  voice: string | null;
  speed: number | null;
  /** Еталонний запис для клонування — адреса `data:` — і його текст. */
  reference: { audio: string; text: string } | null;
  /** `provider.options`: постачальник → його власні параметри. */
  options: Record<string, Record<string, unknown>>;
};

export type SpeakResult = {
  bytes: Buffer;
  contentType: string | null;
  generationId: string | null;
  provider: string | null;
  /** MP3 постачальник не віддав — запит пішов по PCM. */
  fellBack: boolean;
};

export type GenerationStats = { cost: number | null; provider: string | null };

/** Відмова `/audio/speech` разом із кодом: від нього залежить, повторювати запит, ділити його чи здаватись. */
export class SpeakError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "SpeakError";
  }

  /**
   * Постачальник не встиг. Fish Audio S2.1 Free обриває запит, що генерується
   * довше хвилини: 499 і 504 приходили рівно на 62–64 с, а частина на 100 с
   * звуку генерується 51–64 с — на самій межі. Той самий запит ще раз — лотерея,
   * коротший — проходить. Тайм-аут самого клієнта — те саме.
   */
  static timedOut(error: unknown): boolean {
    if (error instanceof SpeakError) return [408, 499, 504, 524].includes(error.status);
    return error instanceof Error && error.name === "TimeoutError";
  }

  /** Збій, що минає сам: черга, перевантаження, обрив з'єднання. Решта (400, 401, 402) — ні. */
  static transient(error: unknown): boolean {
    if (error instanceof SpeakError) return error.status === 429 || error.status >= 500;
    return error instanceof TypeError;
  }
}

/**
 * `/audio/speech` OpenRouter: каталог моделей мовлення, сам виклик і його ціна.
 *
 * Каталог публічний. Виклик платний, і з цього клієнта його робить лише людина
 * кнопкою в пісочниці. Відповідь — байти звуку без JSON, тож ціни в ній немає:
 * її дає `/generation?id=` за ідентифікатором із заголовка, і не одразу, а
 * секунд за десять-п'ятнадцять.
 */
@Injectable()
export class OpenRouterSpeechClient {
  /**
   * Постачальники, що не прийшли, лишають модель з ціною з каталогу, а
   * рейтинг популярності, що не прийшов, — без місця в ньому.
   */
  async catalog(): Promise<CatalogVoiceModel[]> {
    const [models, popular] = await Promise.all([
      this.getJson(`${BASE}/models?output_modalities=speech`),
      this.getJson(`${BASE}/models?output_modalities=speech&sort=${POPULARITY_SORT}`).catch(() => null),
    ]);
    const ids = SpeechCatalogParser.parse(models).map((m) => m.id);
    const ranks = popularityRanks(popular);
    return SpeechCatalogParser.parse(models, await this.endpoints(ids)).map((m) => ({
      ...m,
      popularity: ranks.get(m.id) ?? null,
    }));
  }

  /**
   * Просимо MP3: його грає будь-що й він легший. Постачальник, що MP3 не вміє,
   * відповідає 400 про `response_format` ще до генерації — тоді той самий запит
   * іде по PCM, а заголовок WAV допише пісочниця.
   */
  async speak(key: string, request: SpeakRequest, signal: AbortSignal): Promise<SpeakResult> {
    const body: Record<string, unknown> = { model: request.model, input: request.input, response_format: "mp3" };
    if (request.voice) body.voice = request.voice;
    if (request.speed !== null) body.speed = request.speed;
    if (request.reference) {
      body.input_references = [
        { type: "input_audio", input_audio: { data: request.reference.audio } },
        ...(request.reference.text ? [{ type: "text", text: request.reference.text }] : []),
      ];
    }
    if (Object.keys(request.options).length) body.provider = { options: request.options };

    let fellBack = false;
    for (;;) {
      const res = await fetch(`${BASE}/audio/speech`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "X-Title": "yt-content-builder",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.any([signal, AbortSignal.timeout(SPEAK_TIMEOUT_MS)]),
      });
      const contentType = res.headers.get("content-type");

      // Помилка приходить JSON-ом навіть там, де успіх — байти.
      if (!res.ok || contentType?.includes("json")) {
        const reason = openRouterReason(await res.json().catch(() => null));
        if (res.status === 400 && !fellBack && OpenRouterSpeechClient.refusesMp3(reason)) {
          body.response_format = "pcm";
          fellBack = true;
          continue;
        }
        throw new SpeakError(`OpenRouter відповів ${res.status}: ${reason}`, res.status);
      }

      const bytes = Buffer.from(await res.arrayBuffer());
      if (!bytes.length) throw new Error("OpenRouter повернув порожній звук");
      return {
        bytes,
        contentType,
        generationId: res.headers.get("x-generation-id"),
        provider: res.headers.get("x-provider-name"),
        fellBack,
      };
    }
  }

  /** Відмова саме через формат, а не через голос чи текст. */
  static refusesMp3(reason: string): boolean {
    return /response_format|\bmp3\b/i.test(reason);
  }

  /** Ціна генерації; `null` — статистики ще немає (404 перші секунди — це норма). */
  async stats(key: string, id: string): Promise<GenerationStats | null> {
    const res = await fetch(`${BASE}/generation?id=${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(STATS_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = ((await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null)?.data;
    if (!data) return null;
    const cost = Number(data.total_cost);
    return {
      cost: Number.isFinite(cost) ? cost : null,
      provider: typeof data.provider_name === "string" ? data.provider_name : null,
    };
  }

  private async endpoints(ids: string[]): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    let next = 0;
    const worker = async () => {
      while (next < ids.length) {
        const id = ids[next++]!;
        out[id] = await this.getJson(`${BASE}/models/${id}/endpoints`).catch(() => null);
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
}
